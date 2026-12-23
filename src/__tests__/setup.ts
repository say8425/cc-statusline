// bunfig.toml의 preload — 모든 테스트 파일보다 먼저 실행된다.
// gh 조회 캐시(src/git/ghPr.ts)와 ultracode 스캔 상태가 개발자의 실제 캐시
// 디렉터리를 읽거나 쓰지 않도록 임시 디렉터리로 돌린다.
import { afterAll } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const cacheHome = mkdtempSync(join(tmpdir(), "cc-statusline-test-cache-"));
process.env.XDG_CACHE_HOME = cacheHome;

afterAll(() => {
	rmSync(cacheHome, { recursive: true, force: true });
});
