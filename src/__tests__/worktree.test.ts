import {
	afterAll,
	beforeAll,
	beforeEach,
	describe,
	expect,
	test,
} from "bun:test";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { $ } from "bun";
import { resetCache } from "../cache.ts";
import { getMainProjectCached } from "../git/index.ts";

describe("getMainProjectCached", () => {
	let root: string;
	let repo: string;
	let worktree: string;

	beforeAll(async () => {
		root = realpathSync(mkdtempSync(join(tmpdir(), "cc-worktree-")));
		repo = join(root, "main-repo");
		worktree = join(root, "linked");
		mkdirSync(join(repo, "sub", "dir"), { recursive: true });
		await $`git -C ${repo} init -q`.quiet();
		await $`git -C ${repo} -c user.name=t -c user.email=t@t -c commit.gpgsign=false commit -q --allow-empty -m init`.quiet();
		await $`git -C ${repo} worktree add -q ${worktree}`.quiet();
		mkdirSync(join(worktree, "sub"));
	});

	afterAll(() => {
		rmSync(root, { recursive: true, force: true });
	});

	beforeEach(() => {
		resetCache();
	});

	test("returns null at the root of a normal repo", async () => {
		expect(await getMainProjectCached(repo)).toBeNull();
	});

	test("returns null in a subdirectory of a normal repo", async () => {
		// --git-common-dir은 하위 디렉터리에서 "../../.git"을 준다
		expect(await getMainProjectCached(join(repo, "sub", "dir"))).toBeNull();
	});

	test("returns the main project in a linked worktree and its subdirectory", async () => {
		const expected = { name: basename(repo), path: repo };
		expect(await getMainProjectCached(worktree)).toEqual(expected);
		resetCache();
		expect(await getMainProjectCached(join(worktree, "sub"))).toEqual(expected);
	});

	test("names the bare repo itself for a worktree of a bare repo", async () => {
		const bare = join(root, "proj.git");
		const linked = join(root, "bare-linked");
		await $`git clone -q --bare ${repo} ${bare}`.quiet();
		await $`git -C ${bare} worktree add -q -b wt ${linked}`.quiet();
		expect(await getMainProjectCached(linked)).toEqual({
			name: "proj.git",
			path: bare,
		});
	});

	test("returns null outside a git repo", async () => {
		expect(await getMainProjectCached(root)).toBeNull();
	});
});
