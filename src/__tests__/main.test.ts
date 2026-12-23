import { afterEach, describe, expect, setSystemTime, test } from "bun:test";
import { C } from "../colors.ts";
import { renderStatusLine } from "../render.ts";
import type { ClaudeStatusInput, RateLimits, RenderContext } from "../types.ts";

// Helper to create Claude input JSON
const createClaudeInput = (
	overrides: Partial<ClaudeStatusInput> = {},
): ClaudeStatusInput => ({
	// 최상위 optional 필드는 명시된 경우에만 실어 보낸다 — 기본 컨텍스트에
	// session_id가 섞이면 "세그먼트 생략" 케이스를 검증할 수 없다
	...(overrides.session_id === undefined
		? {}
		: { session_id: overrides.session_id }),
	cost: {
		total_duration_ms: 3600000, // 1 hour
		total_cost_usd: 0.5,
		...overrides.cost,
	},
	context_window: {
		context_window_size: 200000,
		used_percentage: 34,
		current_usage: {
			input_tokens: 50000,
			output_tokens: 10000,
			cache_creation_input_tokens: 5000,
			cache_read_input_tokens: 2000,
		},
		...overrides.context_window,
	},
	workspace: {
		project_dir: "/Users/test/my-project",
		current_dir: "/Users/test/my-project/src",
		...overrides.workspace,
	},
});

// Helper to create render context
const createRenderContext = (
	// `claudeJson` is widened to a partial because it is fed to
	// `createClaudeInput`, which fills the rest in. Taking it as a full
	// `ClaudeStatusInput` (what `Partial<RenderContext>` would give) forced every
	// call site to cast.
	overrides: Omit<Partial<RenderContext>, "claudeJson"> & {
		claudeJson?: Partial<ClaudeStatusInput>;
		fullClaudeJson?: ClaudeStatusInput;
	} = {},
): RenderContext => ({
	claudeJson:
		overrides.fullClaudeJson ?? createClaudeInput(overrides.claudeJson),
	branch: overrides.branch ?? "main",
	gitChanges: overrides.gitChanges ?? {
		files: 0,
		insertions: 0,
		deletions: 0,
	},
	prInfo: overrides.prInfo ?? null,
	ultracode: overrides.ultracode ?? false,
	// 프로덕션 기본과 동일하게 false — 💰를 보려면 테스트에서 명시적으로 켠다
	showCost: overrides.showCost ?? false,
	// 요일 이름이 개발자 호스트 로케일을 타지 않도록 테스트는 en-US로 고정한다
	locale: overrides.locale ?? "en-US",
	// 기존 테스트는 사용량 줄의 유무를 따지므로 시계는 명시한 테스트에서만 켠다
	clock: overrides.clock ?? null,
	rateLimits: overrides.rateLimits ?? null,
	mainProjectName: overrides.mainProjectName ?? null,
	diffViewerUrl: overrides.diffViewerUrl ?? null,
	baseChanges: overrides.baseChanges ?? null,
	baseDiffViewerUrl: overrides.baseDiffViewerUrl ?? null,
	projectDirUrl: overrides.projectDirUrl ?? null,
	mainProjectUrl: overrides.mainProjectUrl ?? null,
	sessionName: overrides.sessionName ?? null,
});

// 세션 이름 테스트용 고정값 — 5시간/7일 파트가 모두 있는 rate_limits
const SESSION_ID = "a1b2c3d4-e5f6-7890-abcd-ef1234567890";
const SESSION_NAME = "cc업글";

const withRateLimits = (now: number): RateLimits => ({
	five_hour: {
		used_percentage: 56,
		resets_at: Math.floor((now + 3600000) / 1000),
	},
	seven_day: {
		used_percentage: 37,
		resets_at: Math.floor((now + 86400000) / 1000),
	},
});

describe("renderStatusLine", () => {
	afterEach(() => {
		setSystemTime(); // Reset to real time
	});

	describe("basic output format", () => {
		test("outputs folder name on first line", () => {
			const ctx = createRenderContext();
			const lines = renderStatusLine(ctx);

			expect(lines[0]).toContain("my-project");
			expect(lines[0]).toContain("📁");
		});

		test("outputs branch name when available", () => {
			const ctx = createRenderContext({ branch: "feature-branch" });
			const lines = renderStatusLine(ctx);

			expect(lines[0]).toContain("feature-branch");
			expect(lines[0]).toContain("🌿");
		});

		test("omits branch when empty", () => {
			const ctx = createRenderContext({ branch: "" });
			const lines = renderStatusLine(ctx);

			expect(lines[0]).not.toContain("🌿");
		});

		test("outputs session time on second line", () => {
			const ctx = createRenderContext({
				claudeJson: {
					cost: { total_duration_ms: 3600000, total_cost_usd: 0.5 },
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain("⏱️");
			expect(lines[1]).toContain("01:00");
		});

		test("hides cost on second line by default", () => {
			const ctx = createRenderContext({
				claudeJson: {
					cost: { total_duration_ms: 0, total_cost_usd: 1.25 },
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).not.toContain("💰");
			expect(lines[1]).not.toContain("$1.25");
		});

		test("outputs cost on second line when showCost is true", () => {
			const ctx = createRenderContext({
				showCost: true,
				claudeJson: {
					cost: { total_duration_ms: 0, total_cost_usd: 1.25 },
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain("💰");
			expect(lines[1]).toContain("$1.25");
		});

		test("keeps session time as the first segment when cost is hidden", () => {
			const ctx = createRenderContext({
				claudeJson: {
					cost: { total_duration_ms: 3600000, total_cost_usd: 1.25 },
				},
			});
			const lines = renderStatusLine(ctx);

			// 💰가 빠져도 ⏱️ 뒤에 남은 세그먼트가 정상 구분자로 이어져야 한다
			expect(lines[1]).toContain("⏱️ 01:00");
			expect(lines[1]).toContain("🧠");
			expect(lines[1]).not.toContain("|  |");
		});

		test("outputs context usage on second line", () => {
			const ctx = createRenderContext();
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain("🧠");
			// 50000 + 10000 + 5000 + 2000 = 67000
			expect(lines[1]).toContain("67,000");
		});
	});

	describe("worktree display", () => {
		test("shows project name with worktree emoji when mainProjectName is set", () => {
			const ctx = createRenderContext({
				mainProjectName: "cc-statusline",
				claudeJson: {
					workspace: {
						project_dir:
							"/Users/penguin/dev/cc-statusline/.claude/worktrees/rosy-floating-thimble",
						current_dir:
							"/Users/penguin/dev/cc-statusline/.claude/worktrees/rosy-floating-thimble",
					},
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[0]).toContain("📁");
			expect(lines[0]).toContain("cc-statusline");
			expect(lines[0]).toContain("🌲");
			expect(lines[0]).toContain("rosy-floating-thimble");
		});

		test("shows only folder name when mainProjectName is null", () => {
			const ctx = createRenderContext({
				mainProjectName: null,
				claudeJson: {
					workspace: {
						project_dir: "/Users/test/my-project",
						current_dir: "/Users/test/my-project",
					},
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[0]).toContain("my-project");
			expect(lines[0]).not.toContain("(");
		});

		test("wraps 📁 in an OSC 8 link to projectDirUrl when mainProjectName is null", () => {
			const ctx = createRenderContext({
				mainProjectName: null,
				projectDirUrl: "file:///Users/test/my-project",
			});
			const lines = renderStatusLine(ctx);

			expect(lines[0]).toContain("\x1b]8;;file:///Users/test/my-project\x07");
			expect(lines[0]).toContain("\x1b[4m"); // underline applied
		});

		test("renders 📁 as plain text when projectDirUrl is null", () => {
			const ctx = createRenderContext({
				mainProjectName: null,
				projectDirUrl: null,
			});
			const lines = renderStatusLine(ctx);

			expect(lines[0]).not.toContain("\x1b]8;;file://");
		});

		test("wraps 📁 in mainProjectUrl and 🌲 in projectDirUrl separately in worktree mode", () => {
			const ctx = createRenderContext({
				mainProjectName: "cc-statusline",
				mainProjectUrl: "file:///Users/penguin/dev/cc-statusline",
				projectDirUrl:
					"file:///Users/penguin/dev/cc-statusline/.claude/worktrees/rosy-floating-thimble",
				claudeJson: {
					workspace: {
						project_dir:
							"/Users/penguin/dev/cc-statusline/.claude/worktrees/rosy-floating-thimble",
						current_dir:
							"/Users/penguin/dev/cc-statusline/.claude/worktrees/rosy-floating-thimble",
					},
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[0]).toContain(
				"\x1b]8;;file:///Users/penguin/dev/cc-statusline\x07",
			);
			expect(lines[0]).toContain(
				"\x1b]8;;file:///Users/penguin/dev/cc-statusline/.claude/worktrees/rosy-floating-thimble\x07",
			);
		});
	});

	describe("used_percentage from JSON", () => {
		test("shows context segment when used_percentage is provided", () => {
			const ctx = createRenderContext({
				fullClaudeJson: {
					cost: { total_duration_ms: 0, total_cost_usd: 0 },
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
					workspace: { project_dir: "/test", current_dir: "/test" },
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain("🧠");
			expect(lines[1]).toContain("42%");
		});

		test("omits context segment when used_percentage is absent", () => {
			const ctx = createRenderContext({
				fullClaudeJson: {
					cost: { total_duration_ms: 0, total_cost_usd: 0 },
					context_window: {
						context_window_size: 200000,
						current_usage: {
							input_tokens: 50000,
							output_tokens: 10000,
							cache_creation_input_tokens: 5000,
							cache_read_input_tokens: 2000,
						},
					},
					workspace: { project_dir: "/test", current_dir: "/test" },
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).not.toContain("🧠");
			expect(lines[1]).not.toContain("%");
		});

		test("shows context segment when used_percentage is 0", () => {
			// Guard against `!usedPercentage` truthy-check regression
			const ctx = createRenderContext({
				fullClaudeJson: {
					cost: { total_duration_ms: 0, total_cost_usd: 0 },
					context_window: {
						context_window_size: 200000,
						used_percentage: 0,
						current_usage: {
							input_tokens: 0,
							output_tokens: 0,
							cache_creation_input_tokens: 0,
							cache_read_input_tokens: 0,
						},
					},
					workspace: { project_dir: "/test", current_dir: "/test" },
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain("🧠");
			expect(lines[1]).toContain("0 (0%)");
		});

		test("omits context segment when used_percentage is null", () => {
			const ctx = createRenderContext({
				fullClaudeJson: {
					cost: { total_duration_ms: 0, total_cost_usd: 0 },
					context_window: {
						context_window_size: 200000,
						// Deliberately outside the type. `used_percentage` is `?: number`,
						// so `null` is unrepresentable — but stdin is external input and
						// can carry it. The cast states that intent; widening the source
						// type instead would claim Claude Code sends null, which has not
						// been observed.
						//
						// This takes the same branch as the absent case above — render.ts
						// guards with loose `!= null`, which catches both. What it buys is
						// mutation resistance: rewriting that guard as `!== undefined`
						// would still pass the absent test and fail this one.
						used_percentage: null as unknown as number,
						current_usage: {
							input_tokens: 100000,
							output_tokens: 0,
							cache_creation_input_tokens: 0,
							cache_read_input_tokens: 0,
						},
					},
					workspace: { project_dir: "/test", current_dir: "/test" },
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).not.toContain("🧠");
		});
	});

	describe("context usage colors", () => {
		test("uses WHITE for low usage (< 50%)", () => {
			const ctx = createRenderContext({
				claudeJson: {
					context_window: {
						context_window_size: 200000,
						used_percentage: 20,
						current_usage: {
							input_tokens: 40000,
							output_tokens: 0,
							cache_creation_input_tokens: 0,
							cache_read_input_tokens: 0,
						},
					},
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain(C.WHITE);
			expect(lines[1]).toContain("20%");
		});

		test("uses YELLOW for medium usage (50-79%)", () => {
			const ctx = createRenderContext({
				claudeJson: {
					context_window: {
						context_window_size: 200000,
						used_percentage: 60,
						current_usage: {
							input_tokens: 120000,
							output_tokens: 0,
							cache_creation_input_tokens: 0,
							cache_read_input_tokens: 0,
						},
					},
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain(C.YELLOW);
			expect(lines[1]).toContain("60%");
		});

		test("uses RED for high usage (>= 80%)", () => {
			const ctx = createRenderContext({
				claudeJson: {
					context_window: {
						context_window_size: 200000,
						used_percentage: 90,
						current_usage: {
							input_tokens: 180000,
							output_tokens: 0,
							cache_creation_input_tokens: 0,
							cache_read_input_tokens: 0,
						},
					},
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain(C.RED);
			expect(lines[1]).toContain("90%");
		});
	});

	describe("model display", () => {
		test("shows model name and effort to the right of context segment", () => {
			const ctx = createRenderContext({
				fullClaudeJson: {
					...createClaudeInput(),
					model: { id: "claude-fable-5", display_name: "Fable 5" },
					effort: { level: "high" },
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain("🤖 Fable 5 high");
			// 🧠 컨텍스트 세그먼트 오른쪽에 위치
			const brainIdx = lines[1].indexOf("🧠");
			const modelIdx = lines[1].indexOf("🤖");
			expect(brainIdx).toBeGreaterThanOrEqual(0);
			expect(modelIdx).toBeGreaterThan(brainIdx);
		});

		test("shows model name only when effort is absent", () => {
			const ctx = createRenderContext({
				fullClaudeJson: {
					...createClaudeInput(),
					model: { id: "claude-haiku-4-5-20251001", display_name: "Haiku 4.5" },
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain("🤖 Haiku 4.5");
			expect(lines[1]).not.toContain("Haiku 4.5 undefined");
		});

		test("shows model name only when effort level is empty string", () => {
			const ctx = createRenderContext({
				fullClaudeJson: {
					...createClaudeInput(),
					model: { id: "claude-fable-5", display_name: "Fable 5" },
					effort: { level: "" },
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain("🤖 Fable 5");
			expect(lines[1]).not.toContain("Fable 5 ");
		});

		test("omits model segment when display_name is empty", () => {
			const ctx = createRenderContext({
				fullClaudeJson: {
					...createClaudeInput(),
					model: { id: "claude-fable-5", display_name: "" },
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines.join("\n")).not.toContain("🤖");
		});

		test("omits model segment when model is absent", () => {
			const ctx = createRenderContext();
			const lines = renderStatusLine(ctx);

			expect(lines.join("\n")).not.toContain("🤖");
		});

		test("shows model even when context segment is absent", () => {
			const input = createClaudeInput();
			const ctx = createRenderContext({
				fullClaudeJson: {
					...input,
					context_window: {
						...input.context_window,
						used_percentage: undefined,
					},
					model: { id: "claude-fable-5", display_name: "Fable 5" },
					effort: { level: "max" },
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).not.toContain("🧠");
			expect(lines[1]).toContain("🤖 Fable 5 max");
		});
	});

	describe("ultracode display", () => {
		test("appends ultra to model segment when ultracode is on", () => {
			const ctx = createRenderContext({
				ultracode: true,
				fullClaudeJson: {
					...createClaudeInput(),
					model: { id: "claude-fable-5", display_name: "Fable 5" },
					effort: { level: "xhigh" },
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain("🤖 Fable 5 xhigh ultra");
		});

		test("no ultra marker when ultracode is off", () => {
			const ctx = createRenderContext({
				ultracode: false,
				fullClaudeJson: {
					...createClaudeInput(),
					model: { id: "claude-fable-5", display_name: "Fable 5" },
					effort: { level: "xhigh" },
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain("🤖 Fable 5 xhigh");
			expect(lines[1]).not.toContain("ultra");
		});

		// CLI 2.1.284+: ultracode는 effort와 독립이라 xhigh가 아니어도 배지를 붙인다
		test("appends ultra at a non-xhigh effort", () => {
			const ctx = createRenderContext({
				ultracode: true,
				fullClaudeJson: {
					...createClaudeInput(),
					model: { id: "claude-fable-5", display_name: "Fable 5" },
					effort: { level: "high" },
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain("🤖 Fable 5 high ultra");
		});

		test("appends ultra when effort is absent", () => {
			const ctx = createRenderContext({
				ultracode: true,
				fullClaudeJson: {
					...createClaudeInput(),
					model: { id: "claude-fable-5", display_name: "Fable 5" },
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain("🤖 Fable 5 ultra");
		});

		test("no ultra marker when model is absent", () => {
			const ctx = createRenderContext({ ultracode: true });
			const lines = renderStatusLine(ctx);

			expect(lines.join("\n")).not.toContain("ultra");
			expect(lines.join("\n")).not.toContain("🤖");
		});
	});

	describe("rate_limits display", () => {
		test("skips usage line when rateLimits is null", () => {
			const ctx = createRenderContext({
				rateLimits: null,
			});
			const lines = renderStatusLine(ctx);

			const allOutput = lines.join("\n");
			expect(allOutput).not.toContain("⏳");
			expect(allOutput).not.toContain("📊");
		});

		test("shows usage line when rateLimits is provided", () => {
			const now = Date.now();
			setSystemTime(now);

			const ctx = createRenderContext({
				rateLimits: {
					five_hour: {
						used_percentage: 56,
						resets_at: Math.floor((now + 3600000) / 1000),
					},
					seven_day: {
						used_percentage: 37,
						resets_at: Math.floor((now + 86400000) / 1000),
					},
				},
			});
			const lines = renderStatusLine(ctx);

			const allOutput = lines.join("\n");
			expect(allOutput).toContain("⏳");
			expect(allOutput).toContain("📊");
		});
	});

	describe("block usage display", () => {
		test("shows reset time as absolute HH:MM", () => {
			const resetTime = new Date(2024, 1, 15, 14, 30); // 14:30

			const ctx = createRenderContext({
				rateLimits: {
					five_hour: {
						used_percentage: 30,
						resets_at: Math.floor(resetTime.getTime() / 1000),
					},
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[2]).toContain("⏳");
			expect(lines[2]).toContain("14:30");
		});

		test("shows 5-hour utilization as fraction", () => {
			const now = Date.now();
			setSystemTime(now);

			const ctx = createRenderContext({
				rateLimits: {
					five_hour: {
						used_percentage: 56,
						resets_at: Math.floor((now + 3600000) / 1000),
					},
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[2]).toContain("📊");
			expect(lines[2]).toContain("56/100");
		});

		test("shows 7-day utilization when available", () => {
			const now = Date.now();
			setSystemTime(now);

			const ctx = createRenderContext({
				rateLimits: {
					five_hour: {
						used_percentage: 56,
						resets_at: Math.floor((now + 3600000) / 1000),
					},
					seven_day: {
						used_percentage: 37,
						resets_at: Math.floor((now + 86400000) / 1000),
					},
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[2]).toContain("📅");
			expect(lines[2]).toContain("37/100");
		});

		test("omits 7-day utilization when not present", () => {
			const now = Date.now();
			setSystemTime(now);

			const ctx = createRenderContext({
				rateLimits: {
					five_hour: {
						used_percentage: 56,
						resets_at: Math.floor((now + 3600000) / 1000),
					},
				},
			});
			const lines = renderStatusLine(ctx);

			const allOutput = lines.join("\n");
			expect(allOutput).not.toContain("📅");
		});

		test("shows weekly reset time when seven_day resets_at is set", () => {
			const now = Date.now();
			setSystemTime(now);

			const ctx = createRenderContext({
				rateLimits: {
					five_hour: {
						used_percentage: 56,
						resets_at: Math.floor((now + 3600000) / 1000),
					},
					seven_day: {
						used_percentage: 37,
						resets_at: Math.floor(
							new Date("2024-02-15T09:00:00+09:00").getTime() / 1000,
						),
					},
				},
			});
			const lines = renderStatusLine(ctx);

			const allOutput = lines.join("\n");
			expect(allOutput).toContain("⏰");
		});

		test("weekly reset time appears between 📊 and 📅", () => {
			const now = Date.now();
			setSystemTime(now);

			const ctx = createRenderContext({
				rateLimits: {
					five_hour: {
						used_percentage: 56,
						resets_at: Math.floor((now + 3600000) / 1000),
					},
					seven_day: {
						used_percentage: 37,
						resets_at: Math.floor(
							new Date("2024-02-15T09:00:00+09:00").getTime() / 1000,
						),
					},
				},
			});
			const lines = renderStatusLine(ctx);

			const usageLine = lines[2];
			const clockIdx = usageLine.indexOf("⏰");
			const chartIdx = usageLine.indexOf("📊");
			const calendarIdx = usageLine.indexOf("📅");
			expect(clockIdx).toBeGreaterThan(chartIdx);
			expect(clockIdx).toBeLessThan(calendarIdx);
		});

		test("uses correct color for high utilization", () => {
			const now = Date.now();
			setSystemTime(now);

			const ctx = createRenderContext({
				rateLimits: {
					five_hour: {
						used_percentage: 85,
						resets_at: Math.floor((now + 3600000) / 1000),
					},
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[2]).toContain(C.RED);
			expect(lines[2]).toContain("85/100");
		});
	});

	describe("session name display", () => {
		test("shows the session name as a quoted @mention", () => {
			const now = Date.now();
			setSystemTime(now);

			const ctx = createRenderContext({
				rateLimits: withRateLimits(now),
				sessionName: SESSION_NAME,
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain(`@"${SESSION_NAME}"`);
		});

		test("does not show the raw session_id UUID", () => {
			const ctx = createRenderContext({
				claudeJson: { session_id: SESSION_ID },
				sessionName: SESSION_NAME,
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).not.toContain(SESSION_ID);
		});

		test("places the session name to the right of the model segment", () => {
			const now = Date.now();
			setSystemTime(now);

			const ctx = createRenderContext({
				rateLimits: withRateLimits(now),
				fullClaudeJson: {
					...createClaudeInput(),
					model: { id: "claude-fable-5", display_name: "Fable 5" },
					effort: { level: "high" },
				},
				sessionName: SESSION_NAME,
			});
			const lines = renderStatusLine(ctx);

			const line2 = lines[1];
			expect(line2.indexOf(`@"${SESSION_NAME}"`)).toBeGreaterThan(
				line2.indexOf("🤖"),
			);
			// 마지막 세그먼트 — 뒤에 다른 파트가 붙지 않는다
			expect(line2.endsWith(`@"${SESSION_NAME}"${C.RESET}`)).toBe(true);
		});

		test("still appends the session name when model is absent", () => {
			const ctx = createRenderContext({ sessionName: SESSION_NAME });
			const lines = renderStatusLine(ctx);

			expect(lines[1]).not.toContain("🤖");
			expect(lines[1].endsWith(`@"${SESSION_NAME}"${C.RESET}`)).toBe(true);
		});

		test("escapes double quotes inside the session name", () => {
			const ctx = createRenderContext({ sessionName: 'say "hi"' });
			const lines = renderStatusLine(ctx);

			expect(lines[1].endsWith(`@"say \\"hi\\""${C.RESET}`)).toBe(true);
		});

		test("quotes names that contain spaces", () => {
			const ctx = createRenderContext({ sessionName: "optimal 스냅" });
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain('@"optimal 스냅"');
		});

		test("omits the segment when the session name is unknown", () => {
			const ctx = createRenderContext({
				fullClaudeJson: {
					...createClaudeInput(),
					session_id: SESSION_ID,
					model: { id: "claude-fable-5", display_name: "Fable 5" },
				},
				sessionName: null,
			});
			const lines = renderStatusLine(ctx);

			// 🤖 세그먼트가 마지막으로 남고 구분자만 덩그러니 붙지 않아야 한다
			expect(lines[1].endsWith(`Fable 5${C.RESET}`)).toBe(true);
			expect(lines[1]).not.toContain("@");
		});

		test("still shows the session name when rateLimits is null", () => {
			const ctx = createRenderContext({
				rateLimits: null,
				sessionName: SESSION_NAME,
			});
			const lines = renderStatusLine(ctx);

			// rate_limits는 Pro/Max 첫 API 응답 이후에만 오므로 세션 이름을 볼모로 잡지 않는다
			expect(lines[1]).toContain(`@"${SESSION_NAME}"`);
			// rate_limits가 없으므로 사용량 줄(3번째 줄) 자체가 생기지 않는다
			expect(lines.length).toBe(2);
		});
	});

	describe("git changes display", () => {
		test("shows git changes when present", () => {
			const ctx = createRenderContext({
				gitChanges: { files: 3, insertions: 50, deletions: 20 },
			});
			const lines = renderStatusLine(ctx);

			const lastLine = lines[lines.length - 1];
			expect(lastLine).toContain("✏️");
			expect(lastLine).toContain("3 files");
			expect(lastLine).toContain("+50");
			expect(lastLine).toContain("-20");
		});

		test("omits git line when no changes", () => {
			const ctx = createRenderContext({
				gitChanges: { files: 0, insertions: 0, deletions: 0 },
				prInfo: null,
			});
			const lines = renderStatusLine(ctx);

			expect(lines.length).toBe(2); // Only folder and session lines
		});

		test("uses GREEN for insertions and RED for deletions", () => {
			const ctx = createRenderContext({
				gitChanges: { files: 1, insertions: 10, deletions: 5 },
			});
			const lines = renderStatusLine(ctx);

			const lastLine = lines[lines.length - 1];
			expect(lastLine).toContain(C.GREEN);
			expect(lastLine).toContain(C.RED);
		});
	});

	describe("PR display", () => {
		test("shows PR URL with OSC 8 hyperlink", () => {
			const ctx = createRenderContext({
				prInfo: {
					url: "https://github.com/owner/repo/pull/123",
					state: "OPEN",
					isDraft: false,
					ciStatus: null,
				},
			});
			const lines = renderStatusLine(ctx);

			const lastLine = lines[lines.length - 1];
			expect(lastLine).toContain("📎");
			expect(lastLine).toContain("owner/repo#123");
			expect(lastLine).toContain("[Open]");
			expect(lastLine).toContain("\x1b]8;;"); // OSC 8 start
			expect(lastLine).toContain("\x07"); // Bell character
		});

		test("combines git changes and PR display", () => {
			const ctx = createRenderContext({
				gitChanges: { files: 2, insertions: 30, deletions: 10 },
				prInfo: {
					url: "https://github.com/owner/repo/pull/456",
					state: "OPEN",
					isDraft: false,
					ciStatus: null,
				},
			});
			const lines = renderStatusLine(ctx);

			const lastLine = lines[lines.length - 1];
			expect(lastLine).toContain("✏️");
			expect(lastLine).toContain("📎");
			expect(lastLine).toContain(" | ");
		});

		test("shows a muted-green [Open] immediately followed by a muted-green (N passed), no space", () => {
			const ctx = createRenderContext({
				prInfo: {
					url: "https://github.com/owner/repo/pull/1",
					state: "OPEN",
					isDraft: false,
					ciStatus: { conclusion: "success", count: 5 },
				},
			});
			const lastLine = renderStatusLine(ctx).at(-1) as string;

			expect(lastLine).toContain("[Open]");
			expect(lastLine).toContain("(5 passed)");
			expect(lastLine).toContain(C.GREEN_MUTED);
			expect(lastLine).not.toContain(C.GREEN);
		});

		test("shows a muted-yellow (N running) while checks are running", () => {
			const ctx = createRenderContext({
				prInfo: {
					url: "https://github.com/owner/repo/pull/1",
					state: "OPEN",
					isDraft: false,
					ciStatus: { conclusion: "pending", count: 3 },
				},
			});
			const lastLine = renderStatusLine(ctx).at(-1) as string;

			expect(lastLine).toContain("(3 running)");
			expect(lastLine).toContain(C.YELLOW_MUTED);
			expect(lastLine).not.toContain(C.YELLOW);
		});

		test("shows a muted-red (N failed) when checks fail", () => {
			const ctx = createRenderContext({
				prInfo: {
					url: "https://github.com/owner/repo/pull/1",
					state: "OPEN",
					isDraft: false,
					ciStatus: { conclusion: "failure", count: 2 },
				},
			});
			const lastLine = renderStatusLine(ctx).at(-1) as string;

			expect(lastLine).toContain("(2 failed)");
			expect(lastLine).toContain(C.RED_MUTED);
			expect(lastLine).not.toContain(C.RED);
		});

		test("shows white [Draft] with no CI suffix when there are no checks", () => {
			const ctx = createRenderContext({
				prInfo: {
					url: "https://github.com/owner/repo/pull/1",
					state: "OPEN",
					isDraft: true,
					ciStatus: null,
				},
			});
			const lastLine = renderStatusLine(ctx).at(-1) as string;

			expect(lastLine).toContain("[Draft]");
			expect(lastLine).toContain(C.WHITE);
			expect(lastLine).not.toContain("(");
		});

		test("shows muted-magenta [Merged] with the CI summary still shown", () => {
			const ctx = createRenderContext({
				prInfo: {
					url: "https://github.com/owner/repo/pull/1",
					state: "MERGED",
					isDraft: false,
					ciStatus: { conclusion: "success", count: 5 },
				},
			});
			const lastLine = renderStatusLine(ctx).at(-1) as string;

			expect(lastLine).toContain("[Merged]");
			expect(lastLine).toContain("(5 passed)");
			expect(lastLine).toContain(C.MAGENTA_MUTED);
			expect(lastLine).not.toContain(C.MAGENTA);
		});

		test("shows red [Closed] with the last CI summary still shown", () => {
			const ctx = createRenderContext({
				prInfo: {
					url: "https://github.com/owner/repo/pull/1",
					state: "CLOSED",
					isDraft: false,
					ciStatus: { conclusion: "failure", count: 1 },
				},
			});
			const lastLine = renderStatusLine(ctx).at(-1) as string;

			expect(lastLine).toContain("[Closed]");
			expect(lastLine).toContain("(1 failed)");
		});

		test("has no space between the state bracket and the CI parenthetical", () => {
			const ctx = createRenderContext({
				prInfo: {
					url: "https://github.com/owner/repo/pull/1",
					state: "OPEN",
					isDraft: false,
					ciStatus: { conclusion: "pending", count: 2 },
				},
			});
			const lastLine = renderStatusLine(ctx).at(-1) as string;
			// Strip ANSI color escapes (but not the OSC 8 hyperlink codes) so the
			// visible text can be checked for a tight "]("  with no space.
			// oxlint-disable-next-line no-control-regex -- \x1b is the ANSI escape we're intentionally matching
			const visible = lastLine.replace(/\x1b\[[0-9;]*m/g, "");
			expect(visible).toContain("[Open](2 running)");
		});

		test("underline is continuous across the state bracket and CI parenthetical", () => {
			// Regression test: a prior version reset color/underline between
			// `[state]` and `(ci summary)`, leaving an unstyled gap around the
			// space between them. The whole segment after the emoji must now
			// be one continuous underlined span with no C.RESET in the middle.
			const ctx = createRenderContext({
				prInfo: {
					url: "https://github.com/owner/repo/pull/1",
					state: "OPEN",
					isDraft: false,
					ciStatus: { conclusion: "success", count: 5 },
				},
			});
			const lastLine = renderStatusLine(ctx).at(-1) as string;
			const prSegment = lastLine.slice(lastLine.indexOf("📎"));

			// No C.RESET ("\x1b[0m") appears before the final one that closes
			// the segment — i.e. there is exactly one RESET, at the very end.
			const resetCount = prSegment.split("\x1b[0m").length - 1;
			expect(resetCount).toBe(1);
			expect(prSegment.endsWith(`${C.RESET}\x1b]8;;\x07`)).toBe(true);
		});
	});

	describe("time formatting", () => {
		test("formats 0 minutes correctly", () => {
			const ctx = createRenderContext({
				claudeJson: {
					cost: { total_duration_ms: 0, total_cost_usd: 0 },
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain("00:00");
		});

		test("formats hours and minutes with padding", () => {
			const ctx = createRenderContext({
				claudeJson: {
					cost: {
						total_duration_ms: 2 * 3600000 + 5 * 60000, // 2h 5m
						total_cost_usd: 0,
					},
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain("02:05");
		});

		test("handles multi-hour sessions", () => {
			const ctx = createRenderContext({
				claudeJson: {
					cost: {
						total_duration_ms: 12 * 3600000 + 45 * 60000, // 12h 45m
						total_cost_usd: 0,
					},
				},
			});
			const lines = renderStatusLine(ctx);

			expect(lines[1]).toContain("12:45");
		});
	});

	describe("adaptive edit segment", () => {
		test("shows working changes with a link when present", () => {
			const url = "http://127.0.0.1:49573/?repo=%2Fx&token=abc&mode=working";
			const ctx = createRenderContext({
				gitChanges: { files: 3, insertions: 86, deletions: 3 },
				diffViewerUrl: url,
			});
			const line = renderStatusLine(ctx).find((l) => l.includes("3 files"));
			expect(line).toBeDefined();
			expect(line).toContain(`\x1b]8;;${url}\x07`);
			expect(line).not.toContain("vs ");
		});

		test("shows vs-base stat when working tree is clean but branch is ahead", () => {
			const url = "http://127.0.0.1:49573/?repo=%2Fx&token=abc&mode=base";
			const ctx = createRenderContext({
				gitChanges: { files: 0, insertions: 0, deletions: 0 },
				baseChanges: { base: "main", files: 2, insertions: 10, deletions: 1 },
				baseDiffViewerUrl: url,
			});
			const line = renderStatusLine(ctx).find((l) => l.includes("2 files"));
			expect(line).toBeDefined();
			expect(line).toContain("vs main");
			expect(line).toContain(`\x1b]8;;${url}\x07`);
			expect(line).toContain("\x1b[4m");
		});

		test("shows nothing when neither working nor base changes", () => {
			const ctx = createRenderContext({
				gitChanges: { files: 0, insertions: 0, deletions: 0 },
				baseChanges: null,
			});
			const line = renderStatusLine(ctx).find((l) => l.includes("✏️"));
			expect(line).toBeUndefined();
		});
	});

	describe("diff viewer OSC 8 link", () => {
		test("wraps the changes text in a hyperlink when diffViewerUrl is set", () => {
			const url = "http://127.0.0.1:49573/?repo=%2Fx&token=abc";
			const ctx = createRenderContext({
				gitChanges: { files: 3, insertions: 86, deletions: 3 },
				diffViewerUrl: url,
			});
			const lines = renderStatusLine(ctx);
			const line = lines.find((l) => l.includes("3 files"));

			expect(line).toBeDefined();
			expect(line).toContain(`\x1b]8;;${url}\x07`);
			expect(line).toContain("\x1b]8;;\x07");
			expect(line).toContain("3 files");
			expect(line).toContain("\x1b[4m");
		});

		test("renders plain changes text when diffViewerUrl is null", () => {
			const ctx = createRenderContext({
				gitChanges: { files: 3, insertions: 86, deletions: 3 },
				diffViewerUrl: null,
			});
			const lines = renderStatusLine(ctx);
			const line = lines.find((l) => l.includes("3 files"));

			expect(line).toBeDefined();
			expect(line).not.toContain("\x1b]8;;http://");
			expect(line).not.toContain("\x1b[4m");
		});
	});

	describe("edge cases", () => {
		test("handles missing workspace gracefully", () => {
			const ctx = createRenderContext({
				fullClaudeJson: {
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
					workspace: {} as ClaudeStatusInput["workspace"],
				},
			});

			// Should not throw
			expect(() => renderStatusLine(ctx)).not.toThrow();
		});

		test("handles missing current_usage gracefully", () => {
			const ctx = createRenderContext({
				fullClaudeJson: {
					cost: { total_duration_ms: 0, total_cost_usd: 0 },
					context_window: {
						context_window_size: 200000,
					} as ClaudeStatusInput["context_window"],
					workspace: { project_dir: "/test", current_dir: "/test" },
				},
			});

			const lines = renderStatusLine(ctx);
			// used_percentage가 없으므로 context 세그먼트 표시 안 함
			expect(lines[1]).not.toContain("🧠");
		});

		test("handles null rateLimits", () => {
			const ctx = createRenderContext({
				rateLimits: null,
			});

			// Should not throw and should have 2 lines (no usage line)
			const lines = renderStatusLine(ctx);
			expect(lines.length).toBe(2);
		});
	});

	describe("clock", () => {
		const CLOCK = "2026. 03. 04(수) 05:06:07";

		test("sits at the left end of the third line", () => {
			const lines = renderStatusLine(
				createRenderContext({
					rateLimits: withRateLimits(Date.now()),
					clock: CLOCK,
				}),
			);
			expect(lines[2]?.startsWith(`${C.WHITE}🕐 ${CLOCK}${C.RESET} | `)).toBe(
				true,
			);
			expect(lines[2]).toMatch(/🕐.*📊.*📅/u);
		});

		test("keeps the third line even without rate_limits", () => {
			const lines = renderStatusLine(createRenderContext({ clock: CLOCK }));
			expect(lines).toHaveLength(3);
			expect(lines[2]).toBe(`${C.WHITE}🕐 ${CLOCK}${C.RESET}`);
		});
	});
});
