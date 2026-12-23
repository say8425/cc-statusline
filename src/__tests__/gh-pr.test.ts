import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
	chmodSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	utimesSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { $ } from "bun";
import { readGhPr } from "../git/ghPr.ts";

const until = async (done: () => boolean): Promise<void> => {
	for (let i = 0; i < 100 && !done(); i++) await Bun.sleep(20);
	expect(done()).toBe(true);
};

// 가짜 gh를 PATH 앞에 두고 호출 횟수를 센다. 실제 프로세스·파일 경로는 그대로 탄다.
describe("readGhPr", () => {
	let root: string;
	let repo: string;
	let calls: string;
	let env: Record<string, string>;

	const fakeGh = (body: string): void => {
		const bin = join(root, "bin");
		mkdirSync(bin, { recursive: true });
		writeFileSync(
			join(bin, "gh"),
			`#!/bin/sh\necho x >> "${calls}"\n${body}\n`,
		);
		chmodSync(join(bin, "gh"), 0o755);
	};
	const callCount = (): number =>
		existsSync(calls)
			? readFileSync(calls, "utf8").trim().split("\n").length
			: 0;
	const cacheDir = (): string => join(root, "cache", "cc-statusline", "gh-pr");
	const cacheFile = (): string => {
		const name = readdirSync(cacheDir()).find((f) => f.endsWith(".json"));
		return join(cacheDir(), name as string);
	};
	const age = (seconds: number): void => {
		const at = Date.now() / 1000 - seconds;
		utimesSync(cacheFile(), at, at);
	};

	beforeEach(async () => {
		root = mkdtempSync(join(tmpdir(), "cc-ghpr-"));
		repo = join(root, "repo");
		calls = join(root, "calls");
		mkdirSync(repo);
		await $`git -C ${repo} init -q -b main`.quiet();
		env = {
			PATH: `${join(root, "bin")}${delimiter}${process.env.PATH}`,
			XDG_CACHE_HOME: join(root, "cache"),
		};
		fakeGh(`echo '{"url":"u1"}'`);
	});

	afterEach(() => {
		rmSync(root, { recursive: true, force: true });
	});

	test("waits for gh on the first call, then serves the cached file", async () => {
		expect(await readGhPr(repo, env)).toMatchObject({ url: "u1" });
		expect(await readGhPr(repo, env)).toMatchObject({ url: "u1" });
		expect(callCount()).toBe(1);
	});

	test("caches the absence of a PR too", async () => {
		fakeGh("exit 1");
		expect(await readGhPr(repo, env)).toBeNull();
		expect(await readGhPr(repo, env)).toBeNull();
		expect(callCount()).toBe(1);
	});

	test("serves a slightly stale value at once and refreshes in the background", async () => {
		await readGhPr(repo, env);
		fakeGh(`sleep 0.3; echo '{"url":"u2"}'`);
		age(40);
		expect(await readGhPr(repo, env)).toMatchObject({ url: "u1" });
		await until(() => readFileSync(cacheFile(), "utf8").includes("u2"));
		expect(await readGhPr(repo, env)).toMatchObject({ url: "u2" });
		expect(callCount()).toBe(2);
	});

	test("waits for a fresh value when the cached one is too old", async () => {
		await readGhPr(repo, env);
		fakeGh(`echo '{"url":"u2"}'`);
		age(600);
		expect(await readGhPr(repo, env)).toMatchObject({ url: "u2" });
	});

	test("keys the cache by branch", async () => {
		await readGhPr(repo, env);
		fakeGh(`echo '{"url":"u2"}'`);
		await $`git -C ${repo} checkout -q -b other`.quiet();
		expect(await readGhPr(repo, env)).toMatchObject({ url: "u2" });
	});

	test("runs gh once for overlapping calls", async () => {
		fakeGh(`sleep 0.2; echo '{"url":"u1"}'`);
		const results = await Promise.all([
			readGhPr(repo, env),
			readGhPr(repo, env),
			readGhPr(repo, env),
		]);
		expect(results.map((r) => r?.url)).toEqual(["u1", "u1", "u1"]);
		expect(callCount()).toBe(1);
	});

	test("finishes the refresh even if the statusline process is killed", async () => {
		// Claude Code는 새 갱신이 오면 실행 중인 statusline을 취소한다
		fakeGh(`sleep 0.5; echo '{"url":"u1"}'`);
		const script = `import { readGhPr } from ${JSON.stringify(join(import.meta.dir, "../git/ghPr.ts"))}; await readGhPr(${JSON.stringify(repo)});`;
		const child = Bun.spawn([process.execPath, "-e", script], {
			env: { ...process.env, ...env },
			detached: true,
			stdout: "ignore",
			stderr: "ignore",
		});
		await until(() => callCount() === 1);
		process.kill(-child.pid, "SIGKILL");
		await child.exited;
		await until(
			() =>
				readdirSync(cacheDir()).some((f) => f.endsWith(".json")) &&
				readFileSync(cacheFile(), "utf8").includes("u1"),
		);
	});

	test("still answers when the cache directory cannot be created", async () => {
		writeFileSync(join(root, "blocked"), "");
		expect(
			await readGhPr(repo, { ...env, XDG_CACHE_HOME: join(root, "blocked") }),
		).toMatchObject({ url: "u1" });
	});

	test("returns null when gh is not installed", async () => {
		const git = Bun.which("git") as string;
		const bin = join(root, "nogh");
		mkdirSync(bin);
		await $`ln -s ${git} ${join(bin, "git")}`.quiet();
		expect(
			await readGhPr(repo, { ...env, PATH: `${bin}${delimiter}/bin` }),
		).toBeNull();
	});
});
