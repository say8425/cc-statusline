import { weekdayOf } from "./weekday.ts";

// 작은따옴표로 감싼 글자는 그대로 두고, 나머지에서 토큰만 치환한다 (따옴표 밖의 ''는 따옴표 한 개)
const TOKENS = /'([^']*)'|y{4}|yy|mm|dd|e{2,3}|hh|ss/gi;

const pad = (n: number): string => n.toString().padStart(2, "0");

// 현재 시각을 사용자 포맷으로 변환 (로컬 시간, 24시간제).
//   yyyy·yy 연도 / mm 월 또는 분 / dd 일 / ee 요일 / hh 시 / ss 초
// 대소문자는 구분하지 않는다. mm은 스프레드시트처럼 문맥으로 가른다: 바로 앞 토큰이
// hh이거나 바로 뒤 토큰이 ss면 분, 아니면 월이다.
export const formatClock = (
	date: Date,
	format: string,
	locale: string | null,
): string => {
	const names = [...format.matchAll(TOKENS)]
		.map(([token]) => token.toLowerCase())
		.filter((token) => !token.startsWith("'"));
	let index = -1;
	return format.replace(TOKENS, (token: string, quoted?: string) => {
		if (quoted !== undefined) return quoted || "'";
		index++;
		switch (token.toLowerCase()) {
			case "yyyy":
				return date.getFullYear().toString();
			case "yy":
				return pad(date.getFullYear() % 100);
			case "mm":
				return names[index - 1] === "hh" || names[index + 1] === "ss"
					? pad(date.getMinutes())
					: pad(date.getMonth() + 1);
			case "dd":
				return pad(date.getDate());
			case "hh":
				return pad(date.getHours());
			case "ss":
				return pad(date.getSeconds());
			default:
				return weekdayOf(date, locale);
		}
	});
};
