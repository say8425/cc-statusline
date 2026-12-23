import { createHash } from "node:crypto";
import { mkdirSync, rmSync, statSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { $ } from "bun";
import { getCacheDir } from "../diff-server/config.ts";
import type { PrState } from "../types.ts";

type Env = Record<string, string | undefined>;

export interface GhPrView {
	url: string;
	state: PrState;
	isDraft: boolean;
	baseRefName?: string;
	statusCheckRollup?: Array<{
		status?: string;
		conclusion?: string | null;
		state?: string;
	}>;
}

const FIELDS = "url,state,isDraft,statusCheckRollup,baseRefName";
// 이보다 어리면 gh를 부르지 않는다
const FRESH_MS = 30_000;
// FRESH~USABLE 사이면 저장된 값을 바로 쓰고 뒤에서 갱신한다. 더 오래됐으면
// (한참 쉬었다 돌아온 세션) 낡은 상태를 보여 주지 않도록 새 값을 기다린다
const USABLE_MS = 60_000;
const LOCK_STALE_MS = 30_000;
// 락이 낡았다고 판정되기 전에 끝나야 갱신이 겹치지 않는다
const GH_TIMEOUT_SEC = 20;
const WAIT_MS = 3_000;
const POLL_MS = 25;

interface Cached {
	value: GhPrView | null;
	mtimeMs: number;
}

const parse = (text: string): GhPrView | null => {
	try {
		return JSON.parse(text) as GhPrView;
	} catch {
		return null; // 빈 출력 = PR 없음(또는 gh 실패)
	}
};

const load = async (file: string): Promise<Cached | null> => {
	try {
		const [text, { mtimeMs }] = await Promise.all([
			readFile(file, "utf8"),
			stat(file),
		]);
		return { value: parse(text), mtimeMs };
	} catch {
		return null;
	}
};

// 다른 프로세스가 갱신 중이면 false. 캐시 디렉터리에 쓸 수 없으면 throw해
// 호출부가 캐시 없는 경로로 가게 한다.
const tryLock = (lock: string): boolean => {
	try {
		mkdirSync(lock);
		return true;
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "EEXIST") return false;
		throw error;
	}
};

const isStale = (lock: string): boolean => {
	try {
		return Date.now() - statSync(lock).mtimeMs > LOCK_STALE_MS;
	} catch {
		return false; // 그새 풀렸다 — 다음 틱이 다시 판단한다
	}
};

const acquireLock = (lock: string): boolean => {
	if (tryLock(lock)) return true;
	if (!isStale(lock)) return false;
	rmSync(lock, { recursive: true, force: true });
	return tryLock(lock);
};

// $1 임시 파일, $2 캐시 파일, $3 락, $4 gh 제한 시간(초). macOS엔 timeout이 없어 직접
// 감시한다. touch는 느리게 실패한 gh의 빈 파일이 시작 시각으로 남지 않게 한다.
const REFRESH_SCRIPT = `(
	gh pr view --json ${FIELDS} >"$1" & gh=$!
	(trap 'kill $nap' TERM; sleep "$4" & nap=$!; wait $nap && kill $gh) & guard=$!
	wait $gh
	kill $guard
	touch "$1"; mv -f "$1" "$2"; rmdir "$3"
) >/dev/null 2>&1 &`;

// gh를 statusline과 분리해 실행하고 결과를 tmp → mv로 원자적으로 쓴다. Claude Code는
// 새 갱신이 오면 실행 중인 statusline을 취소하므로, 분리하지 않으면 gh가 갱신 주기보다
// 느릴 때 캐시가 영영 채워지지 않는다. gh가 실패해도 빈 파일을 남겨 매 틱 재시도를 막는다.
// 갱신을 직접 시작했으면 true, 이미 다른 프로세스가 하고 있으면 false.
const spawnRefresh = (
	dir: string,
	file: string,
	env: Env,
	timeoutSec: number,
): boolean => {
	const lock = `${file}.lock`;
	if (!acquireLock(lock)) return false;
	Bun.spawn(
		[
			"sh",
			"-c",
			REFRESH_SCRIPT,
			"sh",
			`${file}.${process.pid}.tmp`,
			file,
			lock,
			String(timeoutSec),
		],
		{
			cwd: dir,
			env: { ...process.env, ...env },
			detached: true,
			stdin: "ignore",
			stdout: "ignore",
			stderr: "ignore",
		},
	).unref();
	return true;
};

const waitNewer = async (
	file: string,
	than: number,
): Promise<Cached | null> => {
	const deadline = Date.now() + WAIT_MS;
	while (Date.now() < deadline) {
		// oxlint-disable-next-line no-await-in-loop -- 파일이 갱신될 때까지 순차로 확인한다
		await Bun.sleep(POLL_MS);
		// oxlint-disable-next-line no-await-in-loop -- 위와 같음
		const cached = await load(file);
		if (cached && cached.mtimeMs > than) return cached;
	}
	return null;
};

// 현재 브랜치의 PR을 gh로 조회한다. statusline은 틱마다 새 프로세스라 메모리 캐시
// (src/cache.ts)로는 gh 호출을 줄일 수 없어 결과를 파일에 둔다. 절대 throw하지 않는다.
export const readGhPr = async (
	dir: string,
	env: Env = process.env,
	timeoutSec: number = GH_TIMEOUT_SEC,
): Promise<GhPrView | null> => {
	const cwd = resolve(dir);
	try {
		// PR은 브랜치에 딸린 값이라 키에 넣는다 — 브랜치를 바꾸면 바로 다시 조회한다
		const branch = await $`git -C ${cwd} branch --show-current`
			.nothrow()
			.quiet()
			.text();
		const key = createHash("sha256")
			.update(`${cwd}\0${branch.trim()}`)
			.digest("hex");
		const cacheDir = join(getCacheDir(env), "gh-pr");
		mkdirSync(cacheDir, { recursive: true, mode: 0o700 });
		const file = join(cacheDir, `${key.slice(0, 32)}.json`);

		const cached = await load(file);
		const ageMs = cached ? Date.now() - cached.mtimeMs : Infinity;
		if (cached && ageMs < FRESH_MS) return cached.value;
		const started = spawnRefresh(cwd, file, env, timeoutSec);
		if (cached && ageMs < USABLE_MS) return cached.value;
		// 갱신을 시작한 틱만 기다린다. 모두 기다리면 gh가 느린 동안 매 틱이 취소되어
		// 🕐까지 멈춘다
		if (!started) return cached?.value ?? null;
		const fresh = await waitNewer(file, cached?.mtimeMs ?? 0);
		return (fresh ?? cached)?.value ?? null;
	} catch {
		// 캐시 디렉터리를 못 쓰는 환경 — 캐시 없이 직접 조회한다
		try {
			return parse(
				await $`gh pr view --json ${FIELDS}`
					.cwd(cwd)
					.env({ ...process.env, ...env })
					.nothrow()
					.quiet()
					.text(),
			);
		} catch {
			return null;
		}
	}
};
