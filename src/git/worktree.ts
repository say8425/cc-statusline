import { basename, dirname } from "node:path";
import { $ } from "bun";
import { CACHE_TTL, cache } from "../cache.ts";

// 워크트리 세션이면 메인 프로젝트의 {name, path}, 일반 레포나 레포 밖이면 null.
// 워크트리에서만 --git-dir(.git/worktrees/<이름>)과 --git-common-dir(.git)이 다르다.
// 절대 경로로 받아야 한다 — 기본 출력은 하위 디렉터리에서 "../../.git" 같은 상대
// 경로라 일반 레포를 워크트리로 오판한다. dir은 git을 실행할 디렉터리.
export const getMainProjectCached = async (
	dir = ".",
): Promise<{
	name: string;
	path: string;
} | null> => {
	if (Date.now() - cache.mainProject.timestamp < CACHE_TTL.mainProject) {
		return cache.mainProject.value;
	}
	try {
		const result =
			await $`git -C ${dir} rev-parse --path-format=absolute --git-dir --git-common-dir 2>/dev/null`.text();
		const [gitDir = "", commonDir = ""] = result.trim().split("\n");
		const path = dirname(commonDir);
		const value =
			commonDir && gitDir !== commonDir ? { name: basename(path), path } : null;
		cache.mainProject = { value, timestamp: Date.now() };
		return value;
	} catch {
		return cache.mainProject.value;
	}
};
