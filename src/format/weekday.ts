// 요일 이름을 locale에 맞춰 뽑는다 — ko-KR이면 "금", en-US면 "Fri".
// locale이 null이면 Intl 기본값(호스트 로케일)에 맡긴다.
export const weekdayOf = (date: Date, locale: string | null): string =>
	new Intl.DateTimeFormat(locale ?? undefined, { weekday: "short" }).format(
		date,
	);
