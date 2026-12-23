import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import {
	mkdirSync,
	mkdtempSync,
	realpathSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { $ } from "bun";
import { resetCache } from "../cache.ts";
import * as ensureModule from "../diff-server/ensure.ts";
import { LOCALE_ENV_KEYS } from "../format/index.ts";
import { main } from "../index.ts";

// main()이 실제 process.env에서 읽는 키 전부 — 테스트가 개발자 셸에 흔들리지 않도록
// beforeEach에서 지우고 afterEach에서 되돌린다
const MAIN_ENV_KEYS = [
	"CC_STATUSLINE_SHOW_COST",
	"CC_STATUSLINE_CLOCK_FORMAT",
	"CC_STATUSLINE_DIFF_DISABLE",
	"CC_STATUSLINE_DIFF_PORT",
	// 세션 이름은 <CLAUDE_CONFIG_DIR|~/.claude>/sessions에서 읽는다 — 실제 세션 레지스트리가
	// 새어 들어오지 않도록 지우고, 필요한 테스트만 임시 디렉터리로 지정한다
	"CLAUDE_CONFIG_DIR",
	// ultracode 스캔 상태와 gh 조회 캐시를 여기에 쓴다 — 지우면 개발자 캐시로 새므로
	// setup.ts가 지정한 임시 디렉터리를 그대로 두고, 바꾼 테스트의 복원만 맡긴다
	"XDG_CACHE_HOME",
	// ⏰ 요일 이름이 개발자 셸의 로케일을 타지 않도록 함께 지운다
	...LOCALE_ENV_KEYS,
] as const;

const withStdin = async (
	input: string,
	fn: () => Promise<void>,
): Promise<void> => {
	const originalStream = Bun.stdin.stream;
	Bun.stdin.stream = () => new Blob([input]).stream();
	try {
		await fn();
	} finally {
		Bun.stdin.stream = originalStream;
	}
};

describe("main function (integration)", () => {
	let consoleLogSpy: ReturnType<typeof spyOn>;
	let logs: string[];
	let savedEnv: Record<string, string | undefined>;

	beforeEach(() => {
		resetCache();
		// main()이 process.env를 직접 읽는 변수 전부를 지우고 뒤에서 복원한다.
		// isCostVisible이 SHOW_COST를, ensureDiffServer가 DIFF_* 둘을 읽으므로
		// 이걸 안 하면 개발자 셸 상태가 그대로 테스트 결과에 새어 들어온다.
		savedEnv = {};
		for (const key of MAIN_ENV_KEYS) {
			savedEnv[key] = process.env[key];
			if (key !== "XDG_CACHE_HOME") delete process.env[key];
		}
		logs = [];
		consoleLogSpy = spyOn(console, "log").mockImplementation(
			(...args: unknown[]) => {
				logs.push(args.map(String).join(" "));
			},
		);
	});

	afterEach(() => {
		consoleLogSpy.mockRestore();
		for (const key of MAIN_ENV_KEYS) {
			const saved = savedEnv[key];
			if (saved === undefined) {
				delete process.env[key];
			} else {
				process.env[key] = saved;
			}
		}
	});

	test("main function outputs status lines with valid input (no rate_limits)", async () => {
		const testInput = JSON.stringify({
			cost: { total_duration_ms: 3600000, total_cost_usd: 0.5 },
			context_window: {
				context_window_size: 200000,
				current_usage: {
					input_tokens: 50000,
					output_tokens: 10000,
					cache_creation_input_tokens: 5000,
					cache_read_input_tokens: 2000,
				},
			},
			workspace: {
				project_dir: "/test/project",
				current_dir: "/test/project/src",
			},
		});

		// Mock stdin by creating a custom readable stream
		const encoder = new TextEncoder();
		const stream = new ReadableStream({
			start(controller) {
				controller.enqueue(encoder.encode(testInput));
				controller.close();
			},
		});

		// Override Bun.stdin.stream temporarily
		const originalStream = Bun.stdin.stream;
		Bun.stdin.stream = () => stream;

		try {
			await main();

			// Should have at least 2 lines of output (no usage line without rate_limits)
			expect(logs.length).toBeGreaterThanOrEqual(2);

			// First line should contain project name
			expect(logs[0]).toContain("project");

			// Second line should contain session info — 비용은 기본 숨김
			expect(logs[1]).toContain("01:00");
			expect(logs[1]).not.toContain("$0.50");
			expect(logs[1]).not.toContain("💰");
		} finally {
			Bun.stdin.stream = originalStream;
		}
	});

	test("main function prints the clock in the configured format", async () => {
		process.env.LC_ALL = "ko_KR.UTF-8";
		await withStdin("{}", main);
		expect(logs.join("\n")).toMatch(
			/🕐 \d{4}\. \d{2}\. \d{2}\([일월화수목금토]\) \d{2}:\d{2}:\d{2}/u,
		);

		process.env.CC_STATUSLINE_CLOCK_FORMAT = "hh:mm";
		logs = [];
		await withStdin("{}", main);
		expect(logs.join("\n")).toMatch(/🕐 \d{2}:\d{2}(?!:)/u);

		process.env.CC_STATUSLINE_CLOCK_FORMAT = "";
		logs = [];
		await withStdin("{}", main);
		expect(logs.join("\n")).not.toContain("🕐");
	});

	test("main function shows cost when CC_STATUSLINE_SHOW_COST=1", async () => {
		process.env.CC_STATUSLINE_SHOW_COST = "1";

		const testInput = JSON.stringify({
			cost: { total_duration_ms: 3600000, total_cost_usd: 0.5 },
			context_window: {
				context_window_size: 200000,
				current_usage: {
					input_tokens: 50000,
					output_tokens: 10000,
					cache_creation_input_tokens: 5000,
					cache_read_input_tokens: 2000,
				},
			},
			workspace: {
				project_dir: "/test/project",
				current_dir: "/test/project/src",
			},
		});

		const encoder = new TextEncoder();
		const stream = new ReadableStream({
			start(controller) {
				controller.enqueue(encoder.encode(testInput));
				controller.close();
			},
		});

		const originalStream = Bun.stdin.stream;
		Bun.stdin.stream = () => stream;

		try {
			await main();

			expect(logs[1]).toContain("💰");
			expect(logs[1]).toContain("$0.50");
		} finally {
			Bun.stdin.stream = originalStream;
		}
	});

	test("main function renders the session name matching stdin session_id as an @mention", async () => {
		const sessionId = "a1b2c3d4-e5f6-7890-abcd-ef1234567890";
		const configDir = mkdtempSync(join(tmpdir(), "cc-statusline-config-"));
		mkdirSync(join(configDir, "sessions"));
		writeFileSync(
			join(configDir, "sessions", "12345.json"),
			JSON.stringify({ sessionId, name: "cc업글" }),
		);
		process.env.CLAUDE_CONFIG_DIR = configDir;
		const testInput = JSON.stringify({
			session_id: sessionId,
			cost: { total_duration_ms: 0, total_cost_usd: 0 },
			context_window: {
				context_window_size: 200000,
				current_usage: {
					input_tokens: 0,
					output_tokens: 0,
					cache_creation_input_tokens: 0,
					cache_read_input_tokens: 0,
				},
			},
			workspace: {
				project_dir: "/test/project",
				current_dir: "/test/project",
			},
			rate_limits: {
				five_hour: { used_percentage: 56, resets_at: 1704114000 },
				seven_day: { used_percentage: 37, resets_at: 1704585600 },
			},
		});

		const encoder = new TextEncoder();
		const stream = new ReadableStream({
			start(controller) {
				controller.enqueue(encoder.encode(testInput));
				controller.close();
			},
		});

		const originalStream = Bun.stdin.stream;
		Bun.stdin.stream = () => stream;

		try {
			await main();

			// 세션 시간 줄(2번째 줄) 오른쪽 끝 — UUID 대신 멘션 가능한 이름이 붙는다
			expect(logs[1]).toContain("⏱️");
			expect(logs[1]).toContain('@"cc업글"');
			expect(logs[1]).not.toContain(sessionId);
			expect(logs[1].indexOf('@"cc업글"')).toBeGreaterThan(
				logs[1].indexOf("⏱️"),
			);
		} finally {
			Bun.stdin.stream = originalStream;
			rmSync(configDir, { recursive: true, force: true });
		}
	});

	// /effort ultracode는 settings에 쓰지 않고(CLI 2.1.284+ "this session only")
	// effort도 바꾸지 않는다 — transcript의 attachment 표시만이 세션 상태를 알려준다
	test("main function shows ultra from the transcript marker at a non-xhigh effort", async () => {
		const workDir = mkdtempSync(join(tmpdir(), "cc-statusline-ultra-"));
		process.env.XDG_CACHE_HOME = join(workDir, "cache");
		const transcript = join(workDir, "session.jsonl");
		writeFileSync(
			transcript,
			`${JSON.stringify({
				isSidechain: false,
				attachment: { type: "ultra_effort_enter", reminderType: "full" },
				type: "attachment",
			})}\n`,
		);
		const testInput = JSON.stringify({
			transcript_path: transcript,
			cost: { total_duration_ms: 0, total_cost_usd: 0 },
			context_window: {
				context_window_size: 200000,
				current_usage: {
					input_tokens: 0,
					output_tokens: 0,
					cache_creation_input_tokens: 0,
					cache_read_input_tokens: 0,
				},
			},
			model: { id: "claude-opus-5-5", display_name: "Opus 5.5" },
			effort: { level: "medium" },
			// settings 폴백이 섞이지 않게 .claude가 없는 디렉터리를 쓴다
			workspace: { project_dir: workDir, current_dir: workDir },
		});

		const encoder = new TextEncoder();
		const stream = new ReadableStream({
			start(controller) {
				controller.enqueue(encoder.encode(testInput));
				controller.close();
			},
		});

		const originalStream = Bun.stdin.stream;
		Bun.stdin.stream = () => stream;

		try {
			await main();
			expect(logs[1]).toContain("🤖 Opus 5.5 medium ultra");
		} finally {
			Bun.stdin.stream = originalStream;
			rmSync(workDir, { recursive: true, force: true });
		}
	});

	// 세션에서 끈 ultracode(exit)는 settings의 `ultracode: true`(세션 시작값)를 이긴다.
	// 표시가 없을 때만 settings로 폴백한다 (`??` 우선순위)
	const runUltracodeCase = async (
		transcriptLine: string | null,
	): Promise<string | undefined> => {
		const workDir = mkdtempSync(join(tmpdir(), "cc-statusline-ultra-"));
		process.env.XDG_CACHE_HOME = join(workDir, "cache");
		mkdirSync(join(workDir, ".claude"));
		writeFileSync(
			join(workDir, ".claude", "settings.json"),
			JSON.stringify({ ultracode: true }),
		);
		const transcript = join(workDir, "session.jsonl");
		writeFileSync(transcript, transcriptLine ?? "");
		const testInput = JSON.stringify({
			transcript_path: transcript,
			cost: { total_duration_ms: 0, total_cost_usd: 0 },
			context_window: {
				context_window_size: 200000,
				current_usage: {
					input_tokens: 0,
					output_tokens: 0,
					cache_creation_input_tokens: 0,
					cache_read_input_tokens: 0,
				},
			},
			model: { id: "claude-opus-5-5", display_name: "Opus 5.5" },
			effort: { level: "high" },
			workspace: { project_dir: workDir, current_dir: workDir },
		});
		const encoder = new TextEncoder();
		const stream = new ReadableStream({
			start(controller) {
				controller.enqueue(encoder.encode(testInput));
				controller.close();
			},
		});
		const originalStream = Bun.stdin.stream;
		Bun.stdin.stream = () => stream;
		try {
			await main();
			return logs[1];
		} finally {
			Bun.stdin.stream = originalStream;
			rmSync(workDir, { recursive: true, force: true });
		}
	};

	test("a transcript exit hides ultra even when settings enable it", async () => {
		const exit = `${JSON.stringify({
			attachment: { type: "ultra_effort_exit" },
			type: "attachment",
		})}\n`;
		const line = await runUltracodeCase(exit);
		expect(line).toContain("🤖 Opus 5.5 high");
		expect(line).not.toContain("ultra");
	});

	test("falls back to settings when the transcript has no marker", async () => {
		expect(await runUltracodeCase(null)).toContain("🤖 Opus 5.5 high ultra");
	});

	test("main function does not crash on unknown workspace fields like git_worktree", async () => {
		// workspace.git_worktree is a forward-compat field (Claude Code 2.1.98+)
		// currently declared in the type schema but not consumed by any logic
		const testInput = JSON.stringify({
			cost: { total_duration_ms: 0, total_cost_usd: 0 },
			context_window: {
				context_window_size: 200000,
				current_usage: {
					input_tokens: 0,
					output_tokens: 0,
					cache_creation_input_tokens: 0,
					cache_read_input_tokens: 0,
				},
			},
			workspace: {
				project_dir: "/test/project",
				current_dir: "/test/project",
				git_worktree: "rosy-thimble",
			},
		});

		const encoder = new TextEncoder();
		const stream = new ReadableStream({
			start(controller) {
				controller.enqueue(encoder.encode(testInput));
				controller.close();
			},
		});

		const originalStream = Bun.stdin.stream;
		Bun.stdin.stream = () => stream;

		try {
			await main();

			// Should not throw; output still produced
			expect(logs.length).toBeGreaterThanOrEqual(2);
		} finally {
			Bun.stdin.stream = originalStream;
		}
	});

	test("main function uses used_percentage from context_window", async () => {
		const testInput = JSON.stringify({
			cost: { total_duration_ms: 3600000, total_cost_usd: 0.5 },
			context_window: {
				context_window_size: 200000,
				used_percentage: 42,
				current_usage: {
					input_tokens: 50000,
					output_tokens: 10000,
					cache_creation_input_tokens: 5000,
					cache_read_input_tokens: 2000,
				},
			},
			workspace: {
				project_dir: "/test/project",
				current_dir: "/test/project",
			},
		});

		const encoder = new TextEncoder();
		const stream = new ReadableStream({
			start(controller) {
				controller.enqueue(encoder.encode(testInput));
				controller.close();
			},
		});

		const originalStream = Bun.stdin.stream;
		Bun.stdin.stream = () => stream;

		try {
			await main();

			// Should use pre-calculated 42% instead of manual calculation (34%)
			expect(logs[1]).toContain("42%");
		} finally {
			Bun.stdin.stream = originalStream;
		}
	});

	test("main function shows usage when rate_limits is provided in stdin", async () => {
		const testInput = JSON.stringify({
			cost: { total_duration_ms: 0, total_cost_usd: 0 },
			context_window: {
				context_window_size: 200000,
				current_usage: {
					input_tokens: 0,
					output_tokens: 0,
					cache_creation_input_tokens: 0,
					cache_read_input_tokens: 0,
				},
			},
			workspace: {
				project_dir: "/test",
				current_dir: "/test",
			},
			rate_limits: {
				five_hour: {
					used_percentage: 56,
					resets_at: 1704114000,
				},
				seven_day: {
					used_percentage: 37,
					resets_at: 1704585600,
				},
			},
		});

		const encoder = new TextEncoder();
		const stream = new ReadableStream({
			start(controller) {
				controller.enqueue(encoder.encode(testInput));
				controller.close();
			},
		});

		const originalStream = Bun.stdin.stream;
		Bun.stdin.stream = () => stream;

		try {
			await main();

			// Should have at least 3 lines (folder, session, usage)
			expect(logs.length).toBeGreaterThanOrEqual(3);

			// Usage line should contain rate limit info
			const allOutput = logs.join("\n");
			expect(allOutput).toContain("📊");
			expect(allOutput).toContain("56/100");
		} finally {
			Bun.stdin.stream = originalStream;
		}
	});

	test("main function emits a file:// hyperlink for the project folder", async () => {
		const testInput = JSON.stringify({
			cost: { total_duration_ms: 0, total_cost_usd: 0 },
			context_window: {
				context_window_size: 200000,
				current_usage: {
					input_tokens: 0,
					output_tokens: 0,
					cache_creation_input_tokens: 0,
					cache_read_input_tokens: 0,
				},
			},
			workspace: {
				project_dir: "/Users/test/my-project",
				current_dir: "/Users/test/my-project",
			},
		});

		const encoder = new TextEncoder();
		const stream = new ReadableStream({
			start(controller) {
				controller.enqueue(encoder.encode(testInput));
				controller.close();
			},
		});

		const originalStream = Bun.stdin.stream;
		Bun.stdin.stream = () => stream;

		try {
			await main();

			expect(logs[0]).toContain("\x1b]8;;file:///Users/test/my-project\x07");
		} finally {
			Bun.stdin.stream = originalStream;
		}
	});

	// 세션을 ~에서 열고 레포지토리 하위 디렉터리로 이동한 상황: project_dir은 git 레포가
	// 아니고 current_dir은 레포 안이다. 수치와 링크가 같은 레포 최상위를 가리켜야 한다.
	// 프로세스 cwd는 project_dir(레포 아님)로 둔다 — 수치 쪽이 cwd가 아니라 current_dir에서
	// git을 돌리는지까지 확인하기 위해서다.
	const runInMovedSession = async (
		setup: (repoDir: string, sub: string) => void | Promise<void>,
	): Promise<{
		output: string;
		repoDir: string;
		home: string;
		ensureArgs: unknown[];
	}> => {
		const root = realpathSync(mkdtempSync(join(tmpdir(), "cc-cwd-")));
		const home = join(root, "home");
		const repoDir = join(root, "repo");
		const sub = join(repoDir, "sub");
		mkdirSync(home);
		mkdirSync(sub, { recursive: true });
		await $`git -C ${repoDir} init -q`;
		await $`git -C ${repoDir} config user.email t@t.co`;
		await $`git -C ${repoDir} config user.name test`;
		writeFileSync(join(sub, "a.txt"), "one\n");
		await $`git -C ${repoDir} add -A`;
		await $`git -C ${repoDir} commit -qm init`;
		await $`git -C ${repoDir} branch -M main`;
		await setup(repoDir, sub);

		const ensureSpy = spyOn(ensureModule, "ensureDiffServer").mockReturnValue({
			port: 49573,
			token: "tok",
		});
		const origCwd = process.cwd();
		process.chdir(home);

		const testInput = JSON.stringify({
			cost: { total_duration_ms: 0, total_cost_usd: 0 },
			context_window: {
				context_window_size: 200000,
				current_usage: {
					input_tokens: 0,
					output_tokens: 0,
					cache_creation_input_tokens: 0,
					cache_read_input_tokens: 0,
				},
			},
			workspace: { project_dir: home, current_dir: sub },
		});
		const encoder = new TextEncoder();
		const stream = new ReadableStream({
			start(controller) {
				controller.enqueue(encoder.encode(testInput));
				controller.close();
			},
		});
		const originalStream = Bun.stdin.stream;
		Bun.stdin.stream = () => stream;

		try {
			await main();
			return {
				output: logs.join("\n"),
				repoDir,
				home,
				ensureArgs: ensureSpy.mock.calls.map((c) => c[0]),
			};
		} finally {
			Bun.stdin.stream = originalStream;
			process.chdir(origCwd);
			ensureSpy.mockRestore();
			rmSync(root, { recursive: true, force: true });
		}
	};

	test("working-tree stats and the viewer link both follow current_dir, not project_dir", async () => {
		const { output, repoDir, home, ensureArgs } = await runInMovedSession(
			(_repoDir, sub) => {
				writeFileSync(join(sub, "a.txt"), "one\ntwo\n");
			},
		);

		expect(output).toContain("✏️");
		expect(output).toContain("+1");
		expect(ensureArgs).toEqual([repoDir]);
		expect(output).toContain(
			`repo=${encodeURIComponent(repoDir)}&token=tok&mode=working`,
		);
		expect(output).not.toContain(`repo=${encodeURIComponent(home)}&`);
	});

	test("vs-base stats and the viewer link both follow current_dir, not project_dir", async () => {
		// 신고된 증상(`✏️ vs main N files`)은 working tree가 깨끗한 base 모드였다
		const { output, repoDir, home, ensureArgs } = await runInMovedSession(
			async (dir, sub) => {
				await $`git -C ${dir} checkout -qb feature`;
				writeFileSync(join(sub, "a.txt"), "one\ntwo\n");
				await $`git -C ${dir} commit -qam work`;
			},
		);

		expect(output).toContain("vs main");
		expect(ensureArgs).toEqual([repoDir]);
		expect(output).toContain(
			`repo=${encodeURIComponent(repoDir)}&token=tok&mode=base`,
		);
		expect(output).not.toContain(`repo=${encodeURIComponent(home)}&`);
	});
});
