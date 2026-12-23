#!/usr/bin/env bun

import { isCostVisible, resolveClockFormat } from "./config.ts";
import { ensureDiffServer } from "./diff-server/ensure.ts";
import { buildDiffViewerUrl } from "./diff-server/link.ts";
import { formatClock, resolveLocale, toFileUrl } from "./format/index.ts";
import {
	getBaseChangesCached,
	getBranchCached,
	getGitChangesCached,
	getMainProjectCached,
	getPrInfoCached,
	resolveRepoRoot,
} from "./git/index.ts";
import { renderStatusLine } from "./render.ts";
import { readSessionName } from "./sessionName.ts";
import { readStdin } from "./stdin.ts";
import type { ClaudeStatusInput } from "./types.ts";
import { readTranscriptUltracode } from "./transcriptUltracode.ts";
import { getUltracodeCached } from "./ultracode.ts";

// 메인 함수
export const main = async (): Promise<void> => {
	// 1. stdin에서 Claude Code JSON 읽기 (empty stdin 처리)
	const claudeJson: ClaudeStatusInput = JSON.parse((await readStdin()) || "{}");

	const repo =
		claudeJson.workspace?.project_dir ||
		claudeJson.workspace?.current_dir ||
		"";
	// diff 수치와 diff 뷰어 링크는 세션이 지금 있는 디렉터리(current_dir)의 레포를 따른다.
	// project_dir은 세션을 시작한 곳이라 cd 이후엔 레포가 아닐 수 있다(예: ~에서 시작).
	const workDir =
		claudeJson.workspace?.current_dir ||
		claudeJson.workspace?.project_dir ||
		".";

	// PR 조회와 diff 수치가 같은 레포를 보도록 최상위 경로를 함께 쓴다
	const diffRepoPromise = resolveRepoRoot(workDir);

	// 2. Git 정보 및 설정 (캐싱, 병렬 실행)
	const [
		branch,
		gitChanges,
		diffRepo,
		prInfo,
		mainProject,
		ultracodeSetting,
		ultracodeSession,
		sessionName,
	] = await Promise.all([
		getBranchCached(),
		getGitChangesCached(workDir),
		diffRepoPromise,
		diffRepoPromise.then((root) => (root ? getPrInfoCached(root) : null)),
		getMainProjectCached(),
		getUltracodeCached(repo),
		readTranscriptUltracode(claudeJson.transcript_path),
		readSessionName(claudeJson.session_id),
	]);
	// 세션의 실제 토글(/effort ultracode, transcript 표시)이 우선이고, 표시가 아직
	// 없으면(첫 프롬프트 전 등) 세션 시작값인 settings `ultracode`로 폴백한다
	const ultracode = ultracodeSession ?? ultracodeSetting;
	const mainProjectName = mainProject?.name ?? null;
	const projectDirUrl = repo ? toFileUrl(repo) : null;
	const mainProjectUrl = mainProject ? toFileUrl(mainProject.path) : null;

	// 3. diff 뷰어 링크 — working 변경이 있으면 working, 없으면 base 대비(브랜치가
	//    base보다 앞설 때)로 진입점을 유지. 데몬 ensure는 볼 것이 있을 때만.
	const hasChanges =
		gitChanges.files > 0 ||
		gitChanges.insertions > 0 ||
		gitChanges.deletions > 0;
	let diffViewerUrl: string | null = null;
	let baseDiffViewerUrl: string | null = null;
	let baseChanges: Awaited<ReturnType<typeof getBaseChangesCached>> = null;
	if (!hasChanges && diffRepo) {
		baseChanges = await getBaseChangesCached(diffRepo);
	}
	if (diffRepo && (hasChanges || baseChanges)) {
		const ensured = ensureDiffServer(diffRepo);
		if (ensured) {
			if (hasChanges) {
				diffViewerUrl = buildDiffViewerUrl({
					port: ensured.port,
					repo: diffRepo,
					token: ensured.token,
					mode: "working",
				});
			} else if (baseChanges) {
				baseDiffViewerUrl = buildDiffViewerUrl({
					port: ensured.port,
					repo: diffRepo,
					token: ensured.token,
					mode: "base",
				});
			}
		}
	}

	// 4. 렌더링 및 출력
	const locale = resolveLocale();
	const clockFormat = resolveClockFormat();
	const lines = renderStatusLine({
		claudeJson,
		branch,
		gitChanges,
		prInfo,
		ultracode,
		showCost: isCostVisible(),
		locale,
		// 데이터 수집이 끝난 뒤에 읽어야 출력 시점의 시각이 된다
		clock: clockFormat ? formatClock(new Date(), clockFormat, locale) : null,
		rateLimits: claudeJson.rate_limits ?? null,
		mainProjectName,
		diffViewerUrl,
		baseChanges,
		baseDiffViewerUrl,
		projectDirUrl,
		mainProjectUrl,
		sessionName,
	});

	for (const line of lines) {
		console.log(line);
	}
};

if (import.meta.main) {
	main().catch(console.error);
}
