import { describe, expect, test } from "bun:test";
import { DEFAULT_CLOCK_FORMAT, resolveClockFormat } from "../config.ts";
import { formatClock } from "../format/index.ts";

// 2026-03-04(수) 05:06:07 — 월·일·시·분·초가 모두 달라 토큰이 뒤바뀌면 드러난다
const DATE = new Date(2026, 2, 4, 5, 6, 7);
const ko = (format: string): string => formatClock(DATE, format, "ko-KR");

describe("formatClock", () => {
	test("renders the default format", () => {
		expect(ko(DEFAULT_CLOCK_FORMAT)).toBe("2026. 03. 04(수) 05:06:07");
	});

	test("localizes only the weekday", () => {
		expect(formatClock(DATE, DEFAULT_CLOCK_FORMAT, "en-US")).toBe(
			"2026. 03. 04(Wed) 05:06:07",
		);
	});

	test("reads mm as minutes only next to hours or seconds", () => {
		expect(ko("mm/dd hh:mm")).toBe("03/04 05:06");
		expect(ko("hh:mm mm/dd")).toBe("05:06 03/04");
		expect(ko("mm:ss")).toBe("06:07");
		expect(ko("yyyy-mm")).toBe("2026-03");
		expect(ko("hhmm")).toBe("0506");
	});

	test("accepts any letter case", () => {
		expect(ko("YYYY-MM-DD HH:mm:ss")).toBe("2026-03-04 05:06:07");
		expect(ko("yy.MM.dd EEE HH:MM")).toBe("26.03.04 수 05:06");
	});

	test("keeps quoted text and unknown characters as they are", () => {
		expect(ko("hh'시' mm'분'")).toBe("05시 06분");
		expect(ko("'mm ss' hh시 mm분")).toBe("mm ss 05시 06분");
		expect(ko("hh ''mm")).toBe("05 '06");
	});

	test("uses a 24-hour clock with zero padding", () => {
		const midnight = new Date(2026, 11, 31, 0, 0, 0);
		const evening = new Date(2026, 11, 31, 23, 59, 9);
		expect(formatClock(midnight, "hh:mm:ss", null)).toBe("00:00:00");
		expect(formatClock(evening, "hh:mm:ss", null)).toBe("23:59:09");
	});
});

describe("resolveClockFormat", () => {
	test("defaults when the env var is unset", () => {
		expect(resolveClockFormat({})).toBe(DEFAULT_CLOCK_FORMAT);
	});

	test("uses the configured format", () => {
		expect(resolveClockFormat({ CC_STATUSLINE_CLOCK_FORMAT: "hh:mm" })).toBe(
			"hh:mm",
		);
	});

	test("hides the clock when the value is empty or blank", () => {
		expect(resolveClockFormat({ CC_STATUSLINE_CLOCK_FORMAT: "" })).toBeNull();
		expect(resolveClockFormat({ CC_STATUSLINE_CLOCK_FORMAT: "  " })).toBeNull();
	});
});
