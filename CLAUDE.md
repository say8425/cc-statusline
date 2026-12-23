# cc-statusline

Claude Code용 커스텀 statusline (Bun/TypeScript).

## WHAT

```
cc-statusline/
├── src/
│   ├── index.ts                    # main() 함수 (엔트리포인트)
│   ├── types.ts                    # 모든 shared 인터페이스
│   ├── cache.ts                    # cache, CACHE_TTL, resetCache
│   ├── config.ts                   # isCostVisible (💰 옵트인), resolveClockFormat (🕐 포맷 env)
│   ├── colors.ts                   # C 상수, getUsageColor
│   ├── render.ts                   # renderStatusLine
│   ├── stdin.ts                    # readStdin
│   ├── ultracode.ts                # Claude Code settings의 ultracode 키 (세션 시작값, 폴백)
│   ├── transcriptUltracode.ts      # transcript의 ultra_effort_enter/exit 표시로 세션 ultracode 판정 (증분 스캔)
│   ├── sessionName.ts              # readSessionName (세션 레지스트리에서 @멘션 주소 읽기)
│   ├── format/
│   │   ├── index.ts                # barrel re-export
│   │   ├── formatClock.ts          # formatClock (🕐 사용자 포맷 토큰 치환)
│   │   ├── formatNumber.ts         # formatNumber
│   │   ├── formatResetDate.ts      # formatResetDate
│   │   ├── formatTime.ts           # formatTime
│   │   ├── prStatus.ts             # prStateText/prStateColor/ciSummaryText/ciSummaryColor (📎 상태·CI 배지)
│   │   ├── resolveLocale.ts        # resolveLocale (⏰ 요일 이름에 쓸 로케일을 env에서 해석)
│   │   ├── toFileUrl.ts            # toFileUrl (📁/🌲 클릭용 file:// OSC 8 링크)
│   │   └── weekday.ts              # weekdayOf (⏰·🕐 공용 로케일 요일 이름)
│   ├── git/
│   │   ├── index.ts                # barrel re-export
│   │   ├── branch.ts               # getBranchCached
│   │   ├── changes.ts              # getGitChangesCached
│   │   ├── shortstat.ts            # parseShortstat (git --shortstat 출력 파싱)
│   │   ├── baseChanges.ts          # getBaseChangesCached (✏️ vs base 진입점 유지용)
│   │   ├── baseRef.ts              # resolveBaseRef (PR 타겟/기본 브랜치 결정)
│   │   ├── ciStatus.ts             # aggregateCiStatus (statusCheckRollup 집계)
│   │   ├── ghPr.ts                 # readGhPr (gh pr view 결과의 파일 캐시 + 분리 프로세스 갱신)
│   │   ├── pr.ts                   # getPrInfoCached (PR URL·상태·CI 롤업)
│   │   ├── worktree.ts             # getMainProjectCached ({name, path} 반환)
│   │   └── toplevel.ts             # resolveRepoRoot (✏️ 수치와 diff 뷰어 링크가 함께 쓰는 레포 최상위)
│   ├── diff-server/
│   │   ├── config.ts               # getCacheDir, getDiffdeckCacheDir, resolveDiffPort, isDiffViewerDisabled
│   │   ├── link.ts                 # buildDiffViewerUrl
│   │   ├── token.ts                # readTokenSync (diffdeck가 발급한 토큰을 읽기 전용으로 읽음)
│   │   └── ensure.ts               # ensureDiffServer (diffdeck CLI를 spawn-if-not-running으로 데몬 관리)
│   └── __tests__/                  # 테스트 파일
│       ├── setup.ts                # bunfig preload — XDG_CACHE_HOME을 임시 디렉터리로 돌림
│       ├── clock.test.ts           # formatClock·resolveClockFormat 테스트
│       ├── gh-pr.test.ts           # readGhPr (가짜 gh로 캐시·갱신·강제 종료) 테스트
│       ├── pure.test.ts            # 순수 함수 테스트
│       ├── cached.test.ts          # 캐시 메커니즘 테스트
│       ├── main.test.ts            # renderStatusLine 테스트
│       ├── async.test.ts           # 비동기 함수 통합 테스트
│       ├── integration.test.ts     # main 함수 통합 테스트
│       ├── stdin.test.ts           # readStdin 테스트
│       ├── ultracode.test.ts       # ultracode settings 경로·우선순위·캐시 테스트
│       ├── transcript-ultracode.test.ts # transcript 표시 판정·증분 스캔·상태 파일 테스트
│       ├── session-name.test.ts    # sessionsDir·readSessionName (레지스트리 매칭·degrade) 테스트
│       ├── config.test.ts          # isCostVisible env 판정 테스트
│       ├── shortstat.test.ts       # parseShortstat 테스트
│       ├── worktree.test.ts        # getMainProjectCached (하위 디렉터리·워크트리 판정) 테스트
│       ├── base-changes.test.ts    # getBaseChangesCached 테스트
│       ├── base-ref.test.ts        # resolveBaseRef 테스트
│       ├── ci-status.test.ts       # aggregateCiStatus 테스트
│       ├── locale.test.ts          # resolveLocale (POSIX 로케일 → BCP-47) 테스트
│       ├── diff-config.test.ts     # diff-server/config 테스트
│       ├── diff-token.test.ts      # diff-server/token 테스트
│       ├── diff-ensure.test.ts     # diff-server/ensure 테스트
│       ├── diff-link.test.ts       # diff-server/link 테스트
│       └── diff-contract.test.ts   # 실제 설치된 diffdeck와의 데몬 계약(핑 헤더·토큰 경로) + 버전 3층(설치본↔데몬↔range↔lockfile) 테스트
├── build.ts           # src/index.ts → dist/index.js 번들 스크립트
├── .oxlintrc.json     # oxlint 설정 (rule 구성, type-aware 포함)
├── .oxfmtrc.json      # oxfmt 설정 (탭 인덴트, 더블쿼트 — biome에서 이관)
├── bunfig.toml        # Bun 테스트 설정
├── .npmrc             # registry를 public npm으로 고정 (전역 npmrc가 다른 레지스트리를 가리켜도 무관하게)
├── package.json
├── tsconfig.json
├── bun.lock           # diff-contract.test.ts가 resolved 버전을 읽는 대상
├── .github/
│   ├── dependabot.yml          # diffdeck 범프 PR 자동 생성 (매일 09시 KST, diffdeck만)
│   └── workflows/{pr-check,release}.yml
├── docs/
│   ├── RELEASE_GUIDE.md        # 아래 「릴리스」 절이 참조
│   └── README.{ko,ja,zh,es}.md # 다국어 README (루트 README.md가 영문)
└── CLAUDE.md
```

> 트리는 루트 설정 파일과 `src/`, 그리고 이 문서가 직접 참조하는 경로만 싣는다. `.gitignore`·`CHANGELOG.md`·`LICENSE`·`README.md`·스크린샷 등은 생략.

**기술 스택**: Bun, TypeScript, gh CLI, oxlint/oxfmt (린트·포맷)

**데이터 소스** (stdin JSON을 우선 참조, 공식 스키마: https://code.claude.com/docs/en/statusline):
| 데이터 | 출처 |
|--------|------|
| 프로젝트 폴더 | `workspace.project_dir` |
| 세션 시간 | `cost.total_duration_ms` |
| 세션 비용 | `cost.total_cost_usd` (기본 미표시 — env `CC_STATUSLINE_SHOW_COST=1`일 때만) |
| 세션 이름(`@"멘션"`) | `<CLAUDE_CONFIG_DIR\|~/.claude>/sessions/*.json` 중 `sessionId`가 stdin `session_id`와 같은 항목의 `name` (세션 시간 줄의 🤖 모델 세그먼트 오른쪽 끝, `src/sessionName.ts`) |
| Context 토큰 | `context_window.current_usage.*` |
| Context % | `context_window.used_percentage` (없으면 미표시) |
| 모델명 | `model.display_name` (없으면 미표시) |
| Reasoning effort | `effort.level` (effort 지원 모델만 전달, 없으면 모델명만 표시) |
| Ultracode 여부 | `transcript_path`의 마지막 `ultra_effort_enter`/`ultra_effort_exit` attachment (`src/transcriptUltracode.ts`). 표시가 없으면 settings 파일 `ultracode` 키 (managed → local → project → user 순)로 폴백. stdin엔 미노출 |
| 블록 사용량 | `rate_limits.five_hour.used_percentage` |
| 리셋 타이머 | `rate_limits.five_hour.resets_at` |
| 주간 사용량 | `rate_limits.seven_day.used_percentage` |
| 주간 리셋 시간 | `rate_limits.seven_day.resets_at` |
| 현재 시각 | 로컬 시계 (포맷은 env `CC_STATUSLINE_CLOCK_FORMAT`, 기본 `yyyy. mm. dd(ee) hh:mm:ss`) |
| 리셋 요일 로케일 | env `LC_ALL` → `LC_TIME` → `LANG` (stdin엔 미노출, `src/format/resolveLocale.ts`) |
| Git 브랜치 | `git branch --show-current` |
| Git diff | `git -C <current_dir> diff --shortstat` + `--cached --shortstat` (unstaged·staged 합산, `src/git/changes.ts`) |
| diff 뷰어 `repo=` | `git -C <current_dir> rev-parse --show-toplevel` (`src/git/toplevel.ts`) |
| PR URL/상태/CI | `gh pr view --json url,state,isDraft,statusCheckRollup,baseRefName` (`src/git/ghPr.ts`가 30초 파일 캐시) |
| 메인 프로젝트명 | `git rev-parse --git-common-dir` (워크트리) |

## WHY

Claude Code 기본 statusbar에 다음 정보를 추가로 표시:
- 세션 시간, 그리고 **옵트인**인 세션 비용 (`💰`는 기본 숨김 — `CC_STATUSLINE_SHOW_COST=1`로 켬, `src/config.ts`)
- Context window 토큰 사용량 및 사용률 (%)
- 현재 사용 중인 모델명·reasoning effort (`🤖 Fable 5 high`, 🧠 컨텍스트 세그먼트 오른쪽) — 세션에서 ultracode가 켜져 있으면 effort와 무관하게 `ultra` 표시 추가 (`🤖 Fable 5 high ultra`)
- 세션 이름 (`@"cc업글"` 꼴 — 멘션 문법이 따옴표를 요구해 항상 감싸고, 이름 속 `"`는 `\"`로 이스케이프) — 다른 Claude 세션이 SendMessage·@멘션에 쓰는 이 세션의 주소. 세션 시간 줄(2번째 줄) 오른쪽 끝, `🤖` 모델 세그먼트가 있으면 그 오른쪽에 붙는다. UUID(`session_id`)는 더 이상 표시하지 않고 레지스트리 조회 키로만 쓴다. `rate_limits`와 출처가 달라 **rate_limits 유무와 무관하게 표시된다** — 이 줄은 `⏱️` 세션 시간이 항상 채워 항상 렌더되므로, model·context 유무와도 무관하게 이름만으로도 줄 끝에 붙는다
- Git diff 통계 (파일 수, +insertions, -deletions)
- 클릭 가능한 diff 뷰어: `✏️` 클릭 시 로컬 diff 뷰어를 브라우저로 표시. 뷰어 자체(파일트리, working/vs-base 모드 전환 UI, watch 자동 갱신, 파일 폴딩, 이미지 diff, in-app 검색 등)는 별도 패키지 **[`@say8425/diffdeck`](https://github.com/say8425/diffdeck)**(runtime dependency)가 제공 — cc-statusline은 그 데몬을 spawn-if-not-running으로 띄우고 링크만 구성한다. 뷰어 기능 상세는 diffdeck 저장소 문서 참고
- 클릭 가능한 폴더 링크: `📁`(및 워크트리 세션의 `🌲`)를 클릭하면 OS 기본 파일 관리자(Finder/Explorer/xdg-open 대상)에서 해당 폴더가 열림 — `file://` OSC 8 하이퍼링크, `src/format/toFileUrl.ts`. GUI 없는 headless 리눅스 세션은 열어줄 파일 관리자가 없어 지원 범위 밖.
- PR 상태 배지: `📎` 라벨 옆에 `[Open]`/`[Draft]`/`[Merged]`/`[Closed]` 상태(색상별: 녹색/흰색/보라/빨강)와 CI 체크 집계를 `(N passed)`/`(N running)`/`(N failed)` 텍스트(색상별: 녹색/노랑/빨강)로 표시 — 상태와 CI 요약 사이 공백 없이 붙여 쓰고(`[Open](3 running)`) 색상 전환 시 RESET 없이 밑줄만 연속 유지, PR 상태와 무관하게 체크가 있으면 항상 표시. `gh pr view --json url,state,isDraft,statusCheckRollup`, 집계 로직은 `src/git/ciStatus.ts`
- diff 뷰어 모드: `Working tree`(HEAD 대비) / `vs <base>`(PR 타겟 또는 기본 브랜치 대비) — base는 cc-statusline의 `src/git/baseRef.ts`(resolveBaseRef)가 `gh pr view`→`origin/HEAD`→main/master 순으로 결정해 뷰어에 전달
- `✏️` 진입점 유지: working 변경이 없어도 브랜치가 base보다 앞서면 `✏️ vs <base> N files +X -Y`로 표시되고 클릭 시 뷰어가 base 모드로 열림 — 진입점 트리거는 `diffRepo && (hasChanges || baseChanges)`(`src/index.ts`)
- PR URL (클릭 가능한 OSC 8 하이퍼링크)
- 리셋 시각 (5시간 사용량 리셋 시각, HH:MM)
- 주간 리셋 시간 (7일 사용량 리셋 시각, `MM/DD(요일) HH:MM`) — 요일 이름만 로케일을 타고 나머지 자릿수 표기는 고정이다(`ko_KR.UTF-8`이면 `⏰ 09/11(금) 07:00`, `en_US.UTF-8`이면 `⏰ 09/11(Fri) 07:00`). **폭은 고정이 아니다** — 로케일마다 다를 뿐 아니라(`ko`·`ja` 1자, `zh`·`de`·`ru` 2자, `en`·`es` 3자, `fr`·`pt` 4자) 로케일에 따라선 **요일마다도 달라진다**. 실측(bun 1.3.12, 7요일 전부): `th` 3~7자, `he` 3~6자, `ar` 3~6자, `hi` 3~5자, `vi` 2~5자 — 이 로케일에선 리셋 요일이 바뀔 때마다 ⏰ 뒤의 `📅` 위치가 주마다 흔들린다. `en`·`ko`·`ja`·`zh`·`es`·`fr`·`de`·`ru`·`pt`는 요일별로 일정하다
- 현재 시각 (`🕐 2026. 12. 23(수) 11:05:30`) — 3번째 줄 오른쪽 끝. `CC_STATUSLINE_CLOCK_FORMAT`으로 포맷을 바꾸고 빈 값이면 숨긴다. 요일은 ⏰와 같은 로케일을 탄다
- 블록 사용량 (stdin rate_limits 기반 5시간/7일 사용률 %)
- TrueColor 동적 색상 (임계값 기반 경고)

## HOW

### 설치

`~/.claude/settings.json`에 추가:

```json
{
  "statusLine": {
    "type": "command",
    "command": "bunx @say8425/cc-statusline",
    "padding": 0
  }
}
```

### 의존성

- `bun`: JavaScript 런타임
- `gh`: GitHub CLI (PR URL)

### 수동 테스트

```bash
# 전체 표시 (사용량 줄 + 🧠 컨텍스트 + 🤖 모델 + @세션 이름)
# @세션 이름은 session_id가 실제 세션 레지스트리(~/.claude/sessions)에 있을 때만 뜬다 —
# 아래 더미 UUID로는 안 나오니, 보려면 `claude agents --json`의 sessionId로 바꿔 넣을 것
# 🧠는 used_percentage, 🤖는 model.display_name이 있을 때만 렌더된다 (render.ts) —
# 둘 다 빼면 그 세그먼트가 통째로 사라지므로 스니펫에 넣어 둔다.
# 💰는 기본 숨김이라 이 스니펫엔 안 나온다 — 보려면 앞에 CC_STATUSLINE_SHOW_COST=1을 붙일 것
echo '{
  "session_id":"a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "cost":{"total_duration_ms":3600000,"total_cost_usd":0.50},
  "context_window":{
    "context_window_size":200000,
    "used_percentage":34,
    "current_usage":{"input_tokens":50000,"output_tokens":10000,"cache_creation_input_tokens":5000,"cache_read_input_tokens":2000}
  },
  "model":{"display_name":"Fable 5"},
  "effort":{"level":"high"},
  "workspace":{"project_dir":"/Users/penguin/dev/cc-statusline"},
  "rate_limits":{
    "five_hour":{"used_percentage":56,"resets_at":1704114000},
    "seven_day":{"used_percentage":37,"resets_at":1704585600}
  }
}' | bun src/index.ts

# rate_limits·used_percentage·model 없음 (사용량·🧠·🤖 전부 미표시, 3번째 줄엔 🕐만)
echo '{
  "cost":{"total_duration_ms":3600000,"total_cost_usd":0.50},
  "context_window":{
    "context_window_size":200000,
    "current_usage":{"input_tokens":50000,"output_tokens":10000,"cache_creation_input_tokens":5000,"cache_read_input_tokens":2000}
  },
  "workspace":{"project_dir":"/Users/penguin/dev/cc-statusline"}
}' | bun src/index.ts

# 💰 켜기 (기본은 숨김) — ⏱️ 오른쪽에 `💰 $0.50`이 붙는다
echo '{
  "cost":{"total_duration_ms":3600000,"total_cost_usd":0.50},
  "context_window":{
    "context_window_size":200000,
    "used_percentage":34,
    "current_usage":{"input_tokens":50000,"output_tokens":10000,"cache_creation_input_tokens":5000,"cache_read_input_tokens":2000}
  },
  "workspace":{"project_dir":"/Users/penguin/dev/cc-statusline"}
}' | CC_STATUSLINE_SHOW_COST=1 bun src/index.ts

# rate_limits 없이 session_id만 (3번째 줄에 🕐만 뜨는지 확인 — 실제 sessionId를 넣으면 2번째 줄 끝에 @세션 이름이 붙는다)
echo '{
  "session_id":"a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "cost":{"total_duration_ms":0,"total_cost_usd":0},
  "context_window":{
    "context_window_size":200000,
    "current_usage":{"input_tokens":0,"output_tokens":0,"cache_creation_input_tokens":0,"cache_read_input_tokens":0}
  },
  "workspace":{"project_dir":"/Users/penguin/dev/cc-statusline"}
}' | bun src/index.ts
```

### 단위 테스트

```bash
# 테스트 실행
bun test

# 커버리지 포함
bun test --coverage
```

**테스트 구조**:
- `pure.test.ts`: 순수 함수 (getUsageColor, formatNumber, formatTime, formatResetDate)
- `cached.test.ts`: 캐시 TTL 및 메커니즘
- `main.test.ts`: renderStatusLine 순수 함수 (의존성 주입 방식)
- `async.test.ts`: 비동기 함수 통합 테스트 (실제 git/gh 호출)
- `integration.test.ts`: main 함수 E2E 테스트
- `stdin.test.ts`: stdin 읽기 테스트
- `ultracode.test.ts`: ultracode settings 경로·우선순위·캐시
- `transcript-ultracode.test.ts`: transcript 표시 판정(마지막 표시 우선, 인용문 무시)·증분 스캔·부분 줄·재스캔·상태 파일 degrade
- `session-name.test.ts`: sessionsDir(`CLAUDE_CONFIG_DIR` 존중)·readSessionName(sessionId 매칭, 최신 항목 우선, 깨진 파일 degrade)
- `clock.test.ts`: formatClock 토큰(월/분 구분·따옴표·대소문자)·resolveClockFormat
- `gh-pr.test.ts`: readGhPr — PATH의 가짜 gh로 호출 횟수·백그라운드 갱신·강제 종료 후 완료 확인
- `config.test.ts`: isCostVisible (`CC_STATUSLINE_SHOW_COST` 판정)
- `shortstat.test.ts`: parseShortstat
- `worktree.test.ts`: getMainProjectCached (일반 레포의 하위 디렉터리와 워크트리 구분)
- `base-changes.test.ts` / `base-ref.test.ts`: vs-base 진입점 유지·base 결정
- `ci-status.test.ts`: aggregateCiStatus (PR 체크 집계)
- `locale.test.ts`: resolveLocale (POSIX 로케일 우선순위·BCP-47 변환)
- `diff-config/token/ensure/link.test.ts`: diff-server 모듈별 테스트
- `diff-contract.test.ts`: 실제 설치된 diffdeck 데몬과의 계약(핑 헤더·토큰 경로) + 버전 검증 3층(데몬=설치본 / 설치본∈range / 설치본=lockfile)

**커버리지**: 함수 98%+, 라인 95%+ (diff-server 데몬 spawn/에러 경로 등 일부 브랜치 제외). 실측은 `bun test --coverage`의 `All files` 행으로 확인할 것 — 하한만 적어 두므로 실제 수치는 이보다 높다

**테스트도 typecheck 대상이다** — `tsconfig.json`의 `exclude`는 `node_modules`뿐이라 `bun run typecheck`가 `src/__tests__`까지 검사한다. `bun test`는 타입을 보지 않고 트랜스파일만 하므로, 테스트의 타입 오류는 이 게이트에서만 걸린다. 실질적 영향 둘: 테스트 헬퍼도 소스와 같은 수준으로 타입이 맞아야 하고, `@ts-expect-error`가 **실제로 검증된다**(가리키는 줄에 오류가 없으면 TS2578로 실패). 과거 `exclude`에 `src/__tests__`가 있던 시절엔 이 파일들이 한 번도 검사되지 않아, 붙어 있던 `@ts-expect-error` 16개가 전부 불필요한 것이었는데도 드러나지 않았다

### 릴리스

[릴리스 가이드](docs/RELEASE_GUIDE.md) 참조. release-please + Conventional Commits 기반 자동 릴리스.
- `fix:` → patch, `feat:` → minor, `feat!:` / `BREAKING CHANGE:` → major
- `chore`, `docs`, `test`, `ci` 등은 릴리스를 트리거하지 않음

### 수정 시 주의사항

- 성능 중요 — Claude Code는 이벤트마다(300ms 디바운스) 실행하고 `refreshInterval`이 있으면 그 주기로도 실행하며, **새 갱신이 오면 실행 중인 statusline을 취소한다**. 한 틱이 갱신 주기보다 느리면 화면이 영영 안 바뀐다
- **`src/cache.ts`의 메모리 캐시는 틱을 넘기지 못한다** — 틱마다 새 프로세스라서다. 그래서 과거엔 `CACHE_TTL.prInfo`가 30초인데도 매 틱 `gh`를 1~2번 불러 한 틱이 1.3~2.0초였다(2026-12-23 실측). `refreshInterval: 1`이면 매번 취소되어 🕐가 멈추고 GitHub API 한도(시간당 5,000)도 소진될 값이다. 지금은 `src/git/ghPr.ts`가 결과를 `<XDG_CACHE_HOME|~/.cache>/cc-statusline/gh-pr/<sha256(레포 경로+브랜치) 앞 32자>.json`에 두어 약 0.04초다. 30초까지는 그대로 쓰고, 30~60초면 옛 값을 바로 쓰면서 뒤에서 갱신하고, 더 오래됐거나 없으면 **갱신을 시작한 틱만** 최대 3초 기다린다(모두 기다리면 `gh`가 멈춘 동안 매 틱이 취소되어 🕐도 멈춘다). `gh`는 20초가 지나면 끊는다. `gh`는 statusline과 분리해 띄우므로 statusline이 취소돼도 캐시는 채워진다. PR이 없거나 gh가 실패하면 빈 파일을 남겨 30초간 다시 부르지 않는다 — PR을 방금 만들었는데 📎가 안 보이면 이 30초다
- **🕐 포맷의 `mm`은 문맥으로 월과 분을 가른다** — 기본 포맷이 월과 분을 둘 다 `mm`으로 쓰기 때문이다. 스프레드시트처럼 바로 앞 토큰이 `hh`이거나 바로 뒤 토큰이 `ss`면 분, 아니면 월이다. 대소문자를 가리지 않으므로 `HH:MM`도 분으로 읽는다(`src/format/formatClock.ts`)
- 모든 데이터는 Claude Code가 stdin으로 전달하는 JSON을 우선 참조
- 공식 JSON input structure 참조: https://code.claude.com/docs/en/statusline
- 새로운 필드 추가나 구조 변경 시 공식 문서의 "Available data" 섹션과 "Full JSON schema"를 먼저 확인
- `rate_limits`는 stdin JSON에 포함되어 전달됨 (Claude Code CLI 2.1.80+)
- `rate_limits`는 Claude.ai 구독자(Pro/Max)에게만 첫 API 응답 이후 제공됨
- `rate_limits.resets_at`는 Unix timestamp (초 단위, number)
- `@세션 이름`은 2번째 줄(세션 시간 줄) 오른쪽 끝에 붙는다 — `🤖` 모델 세그먼트가 있으면 그 오른쪽, 없으면 그 줄의 마지막 파트(⏱️/💰/🧠 중 채워진 것) 오른쪽이다. 이 줄은 `⏱️` 세션 시간이 항상 채우므로 `rate_limits` 유무와 무관하게 항상 렌더되고, 세션 이름도 그 위에 얹힐 뿐이라 rate_limits를 볼모로 잡지 않는다(`src/render.ts`). 3번째 줄(사용량 줄)은 `rate_limits` 파생 파트와 🕐를 쌓으므로 `rate_limits`가 없으면 🕐만 남고, 🕐까지 숨기면 그 줄 자체가 사라진다
- **세션 이름은 문서화되지 않은 내부 레지스트리에서 읽는다** — 멘션 주소는 공식 stdin으로 오지 않기 때문이다. stdin의 `session_name`은 `/rename`·`-n`으로 지은 이름이면 주소와 같지만, 이름 없는 세션에선 **AI가 만든 첫 프롬프트 제목**을 담는데 그건 주소가 아니고, 주소로 쓰이는 **기본 표시 이름**(`penguin-01`·`diffdeck-5a` 같은 `<디렉터리>-<2자>`)은 아예 담지 않는다(공식 sessions 문서: "The default display name ... doesn't populate this field"). 기본 이름의 접미사는 session_id에서 유도되지도 않는다(실측: `penguin-01`의 sessionId는 `5d97a8b2-…`). 그래서 `src/sessionName.ts`가 Claude Code가 실행 중인 세션마다 쓰는 `<CLAUDE_CONFIG_DIR|~/.claude>/sessions/<pid>.json`(CLI 2.1.289 실측: `sessionId`·`name`·`nameSource`(`user`/`derived`)·`updatedAt` 등)을 전부 읽어 `sessionId`가 일치하는 항목의 `name`을 쓰고, 여럿이면 `updatedAt`이 큰 쪽을 고른다. **Claude Code가 이 형식을 바꾸면 세그먼트가 조용히 사라진다**(디렉터리·파싱 실패는 전부 null → 숨김, throw 없음) — `@이름`이 안 보인다는 제보는 이 파일 형식부터 볼 것. 공식 stdin에 멘션 주소 필드가 생기면 stdin 우선으로 전환할 것. `main()`을 타는 테스트가 `CLAUDE_CONFIG_DIR`을 지우고 임시 디렉터리로 지정하는 이유도 실제 레지스트리가 새어 들어오지 않게 하기 위해서다(`integration.test.ts`의 `MAIN_ENV_KEYS`)
- **⏰ 요일 이름의 로케일은 env에서 직접 읽는다** — `new Intl.DateTimeFormat()`의 기본 로케일에 맡기면 안 된다. Bun(JSC)의 Intl 기본값은 `LANG`·`LC_ALL`·`LC_TIME`을 보지 않아서, macOS `AppleLocale=ko_KR` + `LANG=ko_KR.UTF-8`인 셸에서도 `resolvedOptions().locale`이 `en-US`로 나온다(bun 1.3.12 실측). 그래서 `src/format/resolveLocale.ts`가 POSIX 우선순위(`LC_ALL` → `LC_TIME` → `LANG`)로 직접 읽어 `ko_KR.UTF-8` → `ko-KR`로 정규화한다(인코딩·`@modifier` 제거, `C`/`POSIX`는 미지정 취급). 셋 다 없거나 못 쓰는 값이면 `null`을 돌려 **런타임 Intl 기본값**에 맡기는데, 그 값은 위 실측대로 (bun 1.3.12/macOS 기준) `en-US`다 — macOS Terminal.app에서 "Set locale environment variables on startup"이 꺼져 있으면 `LANG`이 비어 한국어 사용자에게도 `(Mon)`이 나오므로, 요일이 영어로 보인다는 제보는 버그가 아니라 이 경로부터 의심할 것. 판정은 `src/index.ts`가 하고 `renderStatusLine`은 `locale: string | null`만 주입받는다(💰 `showCost`와 같은 DI) — `main()`을 타는 테스트가 이 세 env를 지워야 하는 이유도 같고, `integration.test.ts`의 `MAIN_ENV_KEYS`가 `LOCALE_ENV_KEYS`를 그대로 펼쳐 쓴다
- **statusline이 통째로 죽었는데 스택 트레이스가 없다면 `LANG` 값을 볼 것** — bun 1.3.12는 어떤 `LANG` 값에서 ICU 초기화 중 세그폴트한다(`panic(main thread): Segmentation fault at address 0x8`, exit 133). 우리 코드와 무관하다: 프로젝트 코드가 전혀 없는 `LANG=... bun -e "new Intl.DateTimeFormat()"`도, `resolveLocale`이 없던 시절의 main도 똑같이 죽는다(main은 `formatNumber`의 `toLocaleString`이 ICU를 깨운다). **JS에서 막을 수 없다** — try/catch가 실행되기 전에 프로세스가 죽으므로 `resolveLocale`의 태그 검증이 덮어주지 못하는 유일한 구멍이다(그 검증은 `1234` 같이 JS까지 도달하는 값을 위한 것이고, 실제로 `1234`·`xx`·`zz_ZZ`는 전부 정상 degrade한다). 트리거는 값에 따라 갈리고 폭이 아주 좁다 — 실측에서 `not a locale`은 8/8 죽는데 구조가 같은 `a b`·`ko KR`·`en US x`·`xx y zzzzz`는 멀쩡했다. 상류 버그라 여기서 할 수 있는 건 오진하지 않는 것뿐이다
- 💰 비용 세그먼트는 **기본 숨김**이고 env `CC_STATUSLINE_SHOW_COST=1`일 때만 렌더된다 (`src/config.ts`의 `isCostVisible`). 판정은 `CC_STATUSLINE_DIFF_DISABLE`과 같은 `"1"` 리터럴 규칙이라 `true`/`yes`는 안 먹는다. env 읽기는 `src/index.ts`가 하고 `renderStatusLine`은 `showCost: boolean`만 주입받는다(기존 DI 유지) — 따라서 **`main()`을 타는 테스트는 `process.env.CC_STATUSLINE_SHOW_COST`를 직접 지우고 복원해야** 개발자 셸 상태에 흔들리지 않는다 (`integration.test.ts`의 beforeEach/afterEach가 그렇게 한다)
- **ultracode 여부는 transcript에서 읽는다** — stdin JSON·env엔 세션 단위로 노출되지 않고, settings도 믿을 수 없다. CLI 2.1.284부터 두 가정이 깨졌다: ① `/effort ultracode`는 "this session only"라 settings에 쓰지 않는다(공식 문서: "Claude Code reads this key but never writes it"), ② ultracode는 effort와 독립이라 `xhigh`가 아닌 `high`·`medium`·`max`에서도 켜진다(실측 stdout: `Ultracode on (this session only): ... Effort stays medium.`). 예전 구현은 settings `ultracode` 키 + `effort.level === "xhigh"` 교차검증이었는데, ①로 settings는 `false`인 채 남고 ②로 교차검증이 배지를 지워 2.1.284 이후 배지가 사실상 안 떴다. 지금은 Claude Code가 토글마다 transcript JSONL에 남기는 attachment 줄(`{"type":"attachment","attachment":{"type":"ultra_effort_enter","reminderType":"full"|"sparse"}}` / `{"type":"ultra_effort_exit"}`, 2.1.170~2.1.327 실측)의 **마지막 표시**를 현재 상태로 본다 — enter는 켜져 있는 동안 sparse로 주기적으로 다시 붙고 exit는 꺼질 때 한 번 붙는다. 두 표시는 다음 API 요청 때 기록되므로 **토글 직후 첫 프롬프트 전까지는 배지가 한 박자 늦다**. 같은 이유로 `claude --resume`으로 이어 연 세션은 첫 요청 전까지 이전 실행의 마지막 표시(예: enter)를 보여 주고, `/clear`로 새로 시작한 transcript는 표시가 없어 첫 요청 전까지 settings 값을 보여 준다. 바늘은 이스케이프되지 않은 원문 `"attachment":{"type":"ultra_effort_`라 도구 출력에 인용된 같은 텍스트(`\"`로 이스케이프됨)엔 걸리지 않는다(전 transcript 실측: 원문 바늘 678건 전부 실제 attachment). transcript는 수백 MB까지 커지고(실측 최대 812MB) enter 표시 간격도 최대 96MB까지 벌어진다. 그래서 끝에서부터 4MB 청크로 거꾸로 훑는다(청크 경계에 걸친 바늘을 위해 바늘 길이만큼 겹쳐 읽는다). 하한은 저장한 오프셋과 `끝 - 256MB` 중 큰 쪽이다(`DEFAULT_SCAN_LIMITS`). 상태는 `<XDG_CACHE_HOME|~/.cache>/cc-statusline/ultracode/<sha256(path) 앞 32자>.json`에 `{offset, marker}`로 저장하므로, 깊이 훑는 비용은 transcript당 처음 한 번만 들고 이후 틱은 새로 붙은 바이트만 읽는다. statusline이 안 도는 동안 transcript가 256MB 넘게 자라도 한도까지만 읽고, 표시가 없으면 저장된 상태를 이어 쓴다. 완결된 줄까지만 소비하고, 파일이 오프셋보다 작아지면 재스캔하며, 상태는 tmp→rename으로 원자적으로 쓴다. 첫 스캔 비용은 실측으로 표시가 가까우면 약 10ms, 표시 없이 256MB를 끝까지 훑으면 약 170ms(775MB 파일)이고, 이후 틱은 1ms 미만이다. 상태 파일 저장이 계속 실패하면 매 틱 첫 스캔을 반복하지만 틀린 값은 내지 않는다. 상태 파일은 transcript당 약 150B이고 지우지 않는다. 모든 실패는 `null`로 degrade한다. 표시가 없으면(첫 프롬프트 전, 256MB 한도 밖) `src/ultracode.ts`의 settings 값으로 폴백한다 — settings는 세션 시작값이라 첫 프롬프트 전엔 맞는 값이다(5초 TTL 캐시, 읽기는 병렬·판정은 우선순위 순, 프로젝트 settings가 `false`를 고정하면 user 설정이 가려지는 건 Claude Code 해석 순서 그대로). **attachment 이름이 바뀌거나 attachment 객체의 키 순서(`type`이 첫 키)가 바뀌면 세션 토글이 조용히 안 보이게 된다** — 배지가 안 뜬다는 제보는 transcript에서 `ultra_effort_`부터 grep할 것. 공식 stdin에 ultracode 필드가 생기면 stdin 우선으로 전환할 것. 테스트가 `XDG_CACHE_HOME`을 임시 디렉터리로 돌리는 이유도 이 상태 파일이 개발자 캐시에 새지 않게 하기 위해서다(`bunfig.toml`이 preload하는 `src/__tests__/setup.ts`)
- TypeScript는 7.x(네이티브 Go 구현)를 쓴다. 6.x와 패키징이 다르다: **`tsserver`가 없고**(`bin`은 `tsc` 하나 — 6.x엔 `tsserver.js`·`tsserverlibrary.js`가 있었다), 패키지 `"."` export는 `lib/version.cjs`로 **버전 상수 두 개(`version`·`versionMajorMinor`)뿐**이며 **컴파일러 API는 `typescript/unstable/*`로 옮겨졌다**(`./unstable/sync`·`./unstable/ast` 등). 지금은 소스 어디서도 `typescript`를 import하지 않아 무해하지만, codemod나 AST 스크립트를 붙일 땐 이 경로를 봐야 한다. **번들링은 Bun이 한다**(`build.ts` = `Bun.build`)—`typescript`가 쓰이는 곳은 `typecheck` 게이트(`tsc --noEmit`)뿐이라 배포 산출물은 영향받지 않는다(6.0.3→7.0.2 범프 전후 `dist/index.js` 바이트 동일, sha256 `f9449ba3…`). 저장소엔 에디터 설정 파일이 없어 기본값(에디터 번들 TS)이면 무관하고, 개인 설정에서 "workspace TypeScript"를 쓰고 있다면 가리킬 `tsserver`가 없으니 그때 조정할 것. 린터도 무관하다 — `oxlint-tsgolint`는 `typescript` 패키지에 의존하지 않는 자체 네이티브 바이너리다(`dependencies` 자체가 없고 `@oxlint-tsgolint/<platform>`만 optional)
- diff 뷰어 데몬은 statusline이 spawn-if-not-running으로 관리 (env `CC_STATUSLINE_DIFF_PORT` 기본 49573, `CC_STATUSLINE_DIFF_DISABLE=1`로 비활성 — 계약은 이전과 동일). 다만 이제 뜨는 건 cc-statusline 자체 서버가 아니라 **`@say8425/diffdeck`**(dependency) CLI다: `src/diff-server/ensure.ts`가 `import.meta.resolve("@say8425/diffdeck/package.json")`로 diffdeck의 `bin.diffdeck` 경로를 찾아 `bun <cli> --no-open --port <PORT>`를 `DIFFDECK_PORT` env와 함께 detached로 spawn. 이미 떠 있는지는 `/api/ping` 응답의 `x-diffdeck` 헤더로 판별(과거 자체 서버 시절엔 `x-cc-statusline`)
- diff 뷰어 데몬은 statusline 종속: statusline이 `diffRepo && (hasChanges || baseChanges)`일 때만 spawn-if-not-running. **유휴 종료 없음** → 한번 뜨면 재부팅/수동 종료 전까지 상주해 작업 중 안 죽음. 부팅 자동시작은 없어 재부팅 시엔 죽고 다음 statusline tick(~5초, `ENSURE_TTL_MS`)에 respawn. 따라서 뷰어는 북마크 URL 대신 statusline의 `✏️` 링크로 여는 것을 권장(✏️는 클릭 직전 데몬 ensure + 현재 토큰 포함). 토큰은 이제 diffdeck이 자신의 캐시 디렉터리(`<XDG_CACHE_HOME|~/.cache>/diffdeck/diff-server.token`)에 발급·영속하며, cc-statusline은 `readTokenSync`(`src/diff-server/token.ts`)로 **읽기만** 한다 — 자체 토큰 발급(`ensureToken`)은 제거됨. resolve/spawn 경로의 실패(diffdeck 모듈 미설치, EMFILE 등)는 fire-and-forget try/catch로 조용히 무시되어 300ms 핫 패스가 절대 throw하지 않는다 (`src/diff-server/ensure.ts`의 `maybeSpawn`)
- **✏️ 수치와 diff 뷰어 링크는 `current_dir` 기준이고, 같은 레포 최상위(`diffRepo`)를 공유한다** — `project_dir`은 세션을 시작한 디렉터리라 `cd` 뒤엔 레포가 아닐 수 있다. 과거엔 수치는 프로세스 cwd(=`current_dir`)에서, 링크의 `repo=`는 `project_dir || current_dir`에서 정해져 둘이 어긋났다: `~`에서 시작해 다른 레포로 옮긴 세션이 `✏️ vs main 126 files`를 보여 주면서 링크는 `repo=/Users/penguin`을 열어 diffdeck이 "Not a git repository"를 띄웠다. 그래서 `src/index.ts`가 `workDir = current_dir || project_dir`을 정하고, 수치(`getGitChangesCached`·`getBaseChangesCached`)는 `git -C workDir`로, 링크·`ensureDiffServer`는 `resolveRepoRoot(workDir)`로 같은 레포를 가리킨다. 📁 링크와 ultracode 설정 조회는 여전히 `project_dir` 기준이다. 회귀 테스트는 `integration.test.ts`의 "… stats and the viewer link both follow current_dir" 두 개(working·vs-base)
- **데몬을 수동으로 죽일 땐 반드시 LISTEN 소켓만 걸러낼 것** — `lsof -ti tcp:49573`은 리스너뿐 아니라 **그 포트에 연결된 소켓을 가진 프로세스까지** 반환한다. 뷰어를 열어 둔 브라우저가 여기 걸린다: 2026-08-01 실측에서 diffdeck 데몬과 함께 WebKit Networking XPC 서비스가 나왔다(뷰어로의 ESTABLISHED 연결을 쥐고 있어서다). **셸이 막아주지 않는다** — zsh·bash 모두 따옴표 없는 명령 치환을 IFS로 단어 분할하므로(실측: `f $(printf "111\n222\n")` → `argc=2`), `kill $(lsof -ti tcp:49573)`은 두 PID를 각각 인자로 넘겨 브라우저 네트워킹 프로세스에 그대로 시그널을 보낸다. 그때 아무것도 안 죽은 건 명령을 `PIDS=$(...); kill $PIDS` 꼴로 **변수에 담아** 실행했기 때문이다 — zsh는 *파라미터* 확장은 분할하지 않아 `argc=1`이 되고 `illegal pid`로 실패한다(*명령 치환*은 분할한다. 둘을 혼동하지 말 것). 우연이지 안전장치가 아니다. 올바른 형태: `lsof -ti tcp:49573 -sTCP:LISTEN | xargs -r kill` (`-r`은 macOS에선 no-op이고 GNU 호환용). 죽인 뒤엔 spawn 조건(`diffRepo && (hasChanges || baseChanges)`)이 참일 때만 respawn하므로, 워킹트리가 깨끗하고 base보다 앞서지도 않으면 데몬이 안 뜨는 게 정상이다
- 배포된 statusline을 갱신하려면 **bunx 캐시를 지운다** (`rm -rf "$TMPDIR"bunx-*@say8425/cc-statusline*`) — 릴리스가 자동으로 밀어주지 않는다(bunx는 캐시가 살아 있으면 재확인하지 않는다). 반대로 **데몬만 죽이는 건 무의미하다**: 캐시에 남은 옛 cc-statusline이 옛 diffdeck을 도로 띄운다. 다만 캐시를 지우면 diffdeck 버전이 바뀐 경우 **데몬도 알아서 교체된다** — `maybeSpawn`(`src/diff-server/ensure.ts`)은 probe한 버전이 `currentVersion()`과 다르면 그냥 두지 않고 포트 소유자를 SIGTERM → 포트가 비길 대기 → 재spawn 한다(버전 헤더가 없는 구버전 데몬도 `version !== current`라 같이 retire된다). 따라서 수동 kill이 필요한 건 diffdeck 버전이 그대로일 때나 즉시 반영하고 싶을 때뿐이다. 이 교체 역시 spawn 조건이 참인 tick에서만 일어난다
- Pierre 컴포넌트(`@pierre/diffs`, `@pierre/trees`)와 뷰어 프리번들(`dist/viewer/`)은 diffdeck 저장소로 이관되어 이 저장소엔 없음. `build.ts`는 이제 `src/index.ts` → `dist/index.js`만 번들
- diffdeck 버전 검증은 `src/__tests__/diff-contract.test.ts`가 3층으로 고정한다: ① 실제 설치본을 ephemeral port + 격리 `XDG_CACHE_HOME`에 spawn해 pid+version 대조 → *실행 중인 데몬 = 설치본*, ② `Bun.semver.satisfies` range 단언 → *설치본 ∈ 매니페스트 range*, ③ `await import("../../bun.lock")`의 `packages` 항목 대조 → *설치본 = lockfile resolved*. ①②는 이미 서로 비순환이고(①은 설치본에, ②는 package.json에 앵커), ③은 **세 번째 독립 기준점(lockfile)**을 더한다 — ①②는 어느 쪽이든 설치 트리를 읽으므로 lockfile 드리프트를 못 본다. **정확 핀 이후 ③이 단독으로 잡는 건** lockfile이 매니페스트와 어긋났는데 설치본은 매니페스트와 일치하는 경우 — 재설치 없이 lockfile만 손댄 상태다. 다른 버전이 설치돼 있으면 이제 ②도 함께 걸린다(허용 집합이 핀된 한 버전뿐이라). 캐럿이던 시절엔 ③의 니치가 더 넓었고 이 테스트도 그 모양을 겨냥해 쓰였다 — main이 `^1.2.0`인 채 트리엔 다른 브랜치에서 설치한 1.3.0이 있으면 `satisfies("1.3.0", "^1.2.0")`가 true라 ②는 통과하고 ③만 걸렸다. 핀이 그 니치를 좁혔을 뿐 **node_modules가 브랜치 전환으로 어긋나는 것 자체는 그대로다**(git이 node_modules를 관리하지 않으므로). (#62는 그런 드리프트가 실제로 일어난다는 방증이지 ③의 사례는 아니다 — #62는 range를 `^1.2.0`으로 올렸고 1.0.0은 이를 만족하지 못하므로 ②가 잡는다. 그리고 **머지된 코드가 미검증이었던 것도 아니다**: #62의 CI는 `--frozen-lockfile`로 설치해 통과했으니 1.2.0 계약은 제대로 검증됐고, 어긋난 건 로컬 실행을 근거로 PR 본문에 쓴 문장이다.) 파싱 관련 실측 메모: `bun.lock`은 trailing comma JSONC라 `JSON.parse`·`Bun.file().json()`이 **둘 다 실패**하지만 bun 모듈 로더는 파싱하므로 수제 파서가 필요 없다(형식이 바뀌면 시끄럽게 깨지는데, 그게 원하는 실패 방식이다). `bun list`는 node_modules가 아니라 lockfile을 읽으므로 이 대조엔 쓸모없고, `bun install --frozen-lockfile --dry-run`은 이 드리프트를 감지하지 못한다(exit 0) — `--frozen-lockfile`은 lockfile↔package.json만 본다
- **diffdeck은 캐럿 없이 정확 핀한다** — 핀된 값은 `package.json`의 `dependencies`에서 읽을 것. **이 문서에 버전 번호를 적지 않는 건 의도적이다**: 하드코딩하면 범프마다 같이 고쳐야 하는데, Dependabot이 여는 `fix(deps):` PR은 `package.json`·`bun.lock`만 건드리므로 문서는 남겨진 채 조용히 틀려진다. 실제로 그렇게 됐다 — 이 문단이 `1.3.0`을 적고 있는 동안 매니페스트는 [#78](https://github.com/say8425/cc-statusline/pull/78)로 1.3.1, [#84](https://github.com/say8425/cc-statusline/pull/84)로 1.4.0까지 갔고 아무도 눈치채지 못했다. 문서가 틀려도 CI는 초록인데, `diff-contract.test.ts`는 매니페스트·lockfile·설치본만 대조할 뿐 산문은 읽지 않기 때문이다. 이 문서의 다른 곳에 남은 버전 번호들은 이미 일어난 일에 대한 과거형 기록이라 낡지 않지만, *현재* 핀이 무엇인지는 어디에도 적지 말 것 — 썩는 건 현재형 주장뿐이다. 배포 tarball은 `files: ["dist/index.js"]`라 lockfile을 담지 않으므로, 배포된 `dependencies`가 곧 사용자 `bunx`의 resolve 기준이다 — 핀은 사용자에게 그대로 전파되고, 그래서 **CI가 계약을 검증한 바로 그 버전이 사용자 머신에서 돈다** — 단 bunx 캐시가 새로 채워지는 시점부터다(위의 캐시 항목 참고: 릴리스가 살아 있는 캐시를 자동으로 갱신하지 않는다). 캐럿이던 시절엔 이 둘이 구조적으로 어긋났다(배포된 5.0.0의 `^1.2.0` → 사용자는 1.3.0을 받았다). 핀하는 이유는 이 wire contract가 diffdeck 입장에선 내부 구현이라 **semver가 보호해주지 않기** 때문이다: `ensure.ts`의 `probeServer` 주석이 기록하듯 pre-0.2.2 diffdeck은 버전 헤더를 아예 보내지 않았는데, 0.2.2는 **패치** 릴리스였다(0.x라 semver가 원래 약속하지 않는 구간이긴 하다 — 다만 근거의 핵심은 버전 번호가 아니라 이 wire contract가 diffdeck 입장에선 내부 구현이라는 점이므로 1.x에서도 보호받지 못한다). 게다가 `maybeSpawn`이 fire-and-forget이라 깨져도 조용하다. (`probeServer`가 아직 인식하는 `x-cc-statusline` 마커는 diffdeck의 변경이 아니라 이 저장소가 뷰어를 분리하며 남긴 자기 흔적이니, 상류 드리프트의 근거로 쓰지 말 것.)
- **핀의 대가와 범프 절차**: diffdeck 버그픽스가 자동으로 흘러오지 않으므로 **cc-statusline 릴리스를 거쳐야 사용자에게 닿는다**. 범프를 시작시키는 건 **Dependabot**이다(`.github/dependabot.yml`, cron으로 매일 09시 KST, diffdeck만 감시 — `daily`는 평일만 돌아 주말 릴리스를 놓치므로 일부러 cron이다). **`cooldown: default-days: 0`이 필수다**: 명시하지 않으면 updater가 기본 3일 cooldown을 걸어 갓 나온 버전을 **3일간 미룬다**(영구 제외가 아니라 지연이다 — 그대로 뒀어도 3일 뒤엔 열렸을 것). 실제로 겪었다 — 1.3.1 배포 10시간 뒤 job이 돌았는데 `Filtered out 2 versions due to cooldown` / `Latest version is 1.2.0`으로 끝나 PR이 안 열렸고, **job은 success라 실패 흔적이 어디에도 없었다**. 릴리스가 났는데 PR이 안 보이면 Actions의 `Dependabot Updates` 워크플로 로그부터 볼 것(`gh run view <id> --log`) — 그 사례가 [run 30773993483](https://github.com/say8425/cc-statusline/actions/runs/30773993483)이고, 옵션 전체는 [Dependabot options reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference)에 있다 — 핀 때문에 저절로 올라오지 않는 걸 대신 발견해 `fix(deps):` PR을 연다(그 prefix라야 release-please가 patch를 낸다). 그 PR에서 사람이 할 일은 ① diffdeck 릴리스 노트를 읽고 뷰어 외 변경(CLI 플래그·핑 헤더·토큰 경로·`bin` 경로)이 있는지 보고, ② 있으면 계약을 손으로 확인하는 것이다. `package.json`·`bun.lock` 갱신은 Dependabot이 이미 해 둔다. **기계가 대신 해 주는 부분**: PR CI가 `--frozen-lockfile`로 새 버전을 설치한 뒤 `diff-contract.test.ts`를 돌리므로, 계약이 깨졌으면 초록이 아니라 빨강으로 드러난다(정확 핀이라 ②층 range 단언은 설치본과 핀이 같은 한 값을 비교하는 꼴이 되어 통과하고, 다른 버전이 설치돼 있으면 걸린다). 다만 **뷰어 UX 변경은 테스트가 못 보므로** ①은 여전히 사람 몫이다. **range-max를 CI에서 설치하는 테스트는 만들지 않는다** — 네트워크 의존적·비결정적이라 이 저장소와 무관한 diffdeck 릴리스가 PR을 막는다. 핀 이후로는 range-max라는 개념 자체가 없어져 이 논거가 더 분명해졌다
- **`dependabot.yml`이 조용히 죽는 두 가지 방식** (둘 다 2026-08-22에 실측, [#83](https://github.com/say8425/cc-statusline/pull/83)). 위 cooldown 사례와 달리 **Actions 로그에 아무것도 안 남으므로** 증상만 보면 구분이 안 된다 — "릴리스가 났는데 PR이 없다"가 셋 다 같은 모양이다. 먼저 `Dependabot Updates` **실행 기록 자체가 있는지**부터 보고 갈래를 타라: 실행은 있는데 PR이 없으면 cooldown/버전 해석 문제(로그를 읽는다), **실행이 통째로 없으면** 아래 둘 중 하나다. 할 일 없는 틱도 `No update needed`를 남기며 실행 기록이 남으므로, 실행 부재는 유휴가 아니라 **미dispatch**라는 뜻이다.
  - **① 잘못된 키 하나가 파일 전체를 무효화한다.** 스키마의 `/definitions/update`가 `additionalProperties: false`라 모르는 키가 하나라도 있으면 그 키만 무시되는 게 아니라 **config 전체가 파싱 거부**되어 cron·cooldown·allow·commit-message가 전부 죽는다. [#82](https://github.com/say8425/cc-statusline/pull/82)가 `update-types`를 `updates` 항목 직속에 넣어 이 상태를 만들었다(`The property '#/updates/0/' contains additional properties ["update-types"] outside of the schema when none are allowed`). 이 신호는 **커밋의 `dependabot` 체크 런에만** 뜨고, 그것도 **기본 브랜치에서 파일이 바뀐 커밋에만** 붙는다 — PR 브랜치엔 아예 생성되지 않으므로(실측: #82의 헤드 `49e008f`엔 0개, main의 `7f19f50`·`169b734`엔 1개씩) **CI 게이트로 쓸 수 없다**. 방어는 둘뿐이다: 푸시 전 로컬에서 SchemaStore 스키마의 허용 키 집합과 대조하고, 머지 직후 main에서 확인한다 — `gh api repos/say8425/cc-statusline/commits/main/check-runs --jq '.check_runs[]|select(.app.slug=="dependabot")'`. 참고로 `update-types`는 `allow`/`ignore`/`groups` **하위** 키이고(문서 앵커부터 `#update-types-allow`다), `allow` 밑에서도 넣을 이유가 없다 — 생략이 곧 전 타입 허용이라 이 옵션은 오직 *좁히기*만 한다("최신 추종"을 위해 추가하는 건 무의미). 값도 `allow`/`ignore`에선 `version-update:semver-major` 형태이고 bare `major`는 `groups` 전용 어휘라, 위치만 고쳐 들여써도 여전히 거부된다.
  - **② 열린 PR이 슬롯을 물면 스케줄 실행이 dispatch되지 않는다.** `open-pull-requests-limit`이 찬 상태의 틱은 `limit reached` 로그조차 없이 통째로 사라진다. 실측 2/2, 예외 0건 — 08-04 틱 없음(#78이 08-03T02:57~08-04T02:19 열림), 08-13~08-22 틱 전부 없음(#80이 08-12T00:07~ 열림). 이 탓에 diffdeck 1.4.0 배포(08-21T12:37Z) 직후의 08-22T00:00Z 틱이 날아갔고, "PR이 1.3.2에 멈춰 있다"로 보였다. **그래서 상한을 3으로 뒀다** — 감시 대상이 diffdeck 하나뿐이라 PR 폭증 위험은 없고, 스테일 PR 하나가 다음 버전을 영구히 막는 구조를 없애는 안전밸브다. 1로 되돌리지 말 것. 크론을 기다리지 않고 즉시 재해석시키려면 해당 PR에 `@dependabot recreate` 코멘트를 단다(단 ①이 살아 있으면 이 트리거도 무력하다 — 트리거된 job도 `dependabot.yml`을 읽기 때문이다).
