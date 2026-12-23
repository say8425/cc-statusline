import { CACHE_TTL, cache } from "../cache.ts";
import type { PrInfo } from "../types.ts";
import { aggregateCiStatus } from "./ciStatus.ts";
import { readGhPr } from "./ghPr.ts";

// PR 정보 가져오기 (URL + 상태 + CI 롤업, 캐싱). dir은 gh를 실행할 레포 디렉터리
export const getPrInfoCached = async (dir = "."): Promise<PrInfo | null> => {
	if (Date.now() - cache.prInfo.timestamp < CACHE_TTL.prInfo) {
		return cache.prInfo.value;
	}
	const pr = await readGhPr(dir);
	const value: PrInfo | null = pr && {
		url: pr.url,
		state: pr.state,
		isDraft: pr.isDraft,
		ciStatus: aggregateCiStatus(pr.statusCheckRollup ?? []),
	};
	cache.prInfo = { value, timestamp: Date.now() };
	return value;
};
