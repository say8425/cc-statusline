type Env = Record<string, string | undefined>;

// 💰 비용 세그먼트는 기본 숨김 — 보고 싶을 때만 CC_STATUSLINE_SHOW_COST=1로 켠다.
// 판정 규칙("1" 리터럴만 참)은 기존 diff 뷰어 토글(CC_STATUSLINE_DIFF_DISABLE)과 동일.
export const isCostVisible = (env: Env = process.env): boolean =>
	env.CC_STATUSLINE_SHOW_COST === "1";

export const DEFAULT_CLOCK_FORMAT = "yyyy. mm. dd(ee) hh:mm:ss";

// 🕐 현재 시각 포맷. 미설정이면 기본 포맷, 빈 값이면 null(시계 숨김).
// 토큰 규칙은 src/format/formatClock.ts.
export const resolveClockFormat = (env: Env = process.env): string | null => {
	const format = env.CC_STATUSLINE_CLOCK_FORMAT;
	if (format === undefined) return DEFAULT_CLOCK_FORMAT;
	return format.trim() ? format : null;
};
