# cc-statusline

[English](../README.md) | 한국어 | [日本語](README.ja.md) | [中文](README.zh.md) | [Español](README.es.md)

Claude Code를 위한 커스텀 상태표시줄.

[![Claude Code](https://img.shields.io/badge/Claude_Code-D97757?style=flat&logo=claude&logoColor=white)](https://code.claude.com/docs/en/statusline)
[![npm](https://img.shields.io/npm/v/%40say8425%2Fcc-statusline?logo=npm&logoColor=%23CC3534&color=%23CC3534)](https://www.npmjs.com/package/@say8425/cc-statusline)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Bun](https://img.shields.io/badge/Bun-black?style=flat&logo=bun)](https://bun.sh)

## 설치

`~/.claude/settings.json`에 다음을 추가하세요:

```json
{
  "statusLine": {
    "type": "command",
    "command": "bunx @say8425/cc-statusline",
    "padding": 0
  }
}
```

## 스크린샷

### Git diff만 표시

![scenario1_diff_only](scenario1_diff_only.png)

### PR만 표시

![scenario2_pr_only](scenario2_pr_only.png)

### Git diff + PR

![scenario3_diff_pr](scenario3_diff_pr.png)

### 워크트리

![worktree_diff](worktree_diff.png)

### 워크트리 + 사용량 지표

![worktree_usage](worktree_usage.png)

### 사용량 지표

![사용량 지표가 포함된 상태표시줄 스크린샷](usage_metrics.png)

## 기능

- **세션 시간**: 현재 세션 경과 시간
- **비용**: 세션 비용 (USD) — 기본은 숨김, `CC_STATUSLINE_SHOW_COST=1`로 표시 ([설정](#설정) 참조)
- **컨텍스트**: 토큰 사용량 및 백분율 (색상 표시)
- **모델**: 현재 사용 중인 모델명과 reasoning effort (예: `Fable 5 high`), ultracode 세션에서는 뒤에 `ultra` 표시
- **Git Diff**: 파일 수, 추가, 삭제
- **클릭 가능한 Diff 뷰어**: `✏️`를 클릭하면 로컬 diff 뷰어가 브라우저에 열립니다 ([Diff 뷰어](#diff-뷰어) 참조)
- **PR URL**: 클릭 가능한 OSC 8 하이퍼링크
- **워크트리 지원**: `cc --worktree` 세션에서 실제 프로젝트 이름 표시
- **TrueColor**: 임계값에 따른 동적 색상
- **리셋 시각**: 5시간 사용량 리셋 시각 (HH:MM)
- **블록 사용량**: 5시간 사용률
- **주간 리셋 타이머**: 7일 사용량 리셋 시각 (MM/DD(금) HH:MM — 요일 이름은 로케일을 따름)
- **주간 사용량**: 7일 사용률
- **시계**: 세 번째 줄 오른쪽 끝에 현재 날짜와 시각 표시 — 포맷 변경 가능 ([시계](#시계) 참조)
- **세션 이름**: 이 세션의 멘션 주소를 `@"이름"` 형태로 표시 — 다른 Claude 세션에 붙여 넣어 이 세션에 메시지를 보낼 수 있습니다

## Emoji 가이드

| Emoji | 설명                   |
| ----- | ---------------------- |
| 📁    | 프로젝트 폴더명 (클릭하면 파일 관리자에서 열림) |
| 🌲    | 워크트리 이름 (클릭하면 워크트리 폴더 열림) |
| 🌿    | 현재 Git 브랜치        |
| ⏱️    | 세션 경과 시간         |
| 💰    | 세션 비용 (USD) — 기본은 숨김 ([설정](#설정) 참조) |
| 🧠    | 컨텍스트 창 사용량     |
| 🤖    | 현재 모델 및 effort    |
| `@`   | 세션 이름 — 멘션 주소 |
| ⏳    | 리셋 시각              |
| 📊    | 5시간 사용률 %         |
| ⏰    | 주간 제한 리셋 시간    |
| 📅    | 7일 사용률 %           |
| 🕐    | 현재 날짜와 시각 ([시계](#시계) 참조) |
| ✏️    | 커밋되지 않은 변경사항 (클릭하면 diff 뷰어 열림) |
| 📎    | Pull Request 링크, 대괄호로 표시되는 PR 상태(`[Open]`/`[Draft]`/`[Merged]`/`[Closed]`)와 체크가 있을 때 괄호로 표시되는 CI 요약(`(N passed)`/`(N running)`/`(N failed)`) |

## 설정

기본 동작은 Claude Code가 stdin으로 넘겨주는 JSON만으로 돌아가므로 별도 설정이 필요 없습니다. 아래 환경변수로 렌더링 내용을 조정할 수 있습니다:

| 환경변수 | 효과 |
| -------- | ---- |
| `CC_STATUSLINE_SHOW_COST=1` | `💰` 세션 비용 세그먼트 표시 (기본값: 숨김) |
| `CC_STATUSLINE_CLOCK_FORMAT` | `🕐` 시계 포맷 변경, 빈 값이면 시계 숨김 (기본값: `yyyy. mm. dd(ee) hh:mm:ss`) |
| `CC_STATUSLINE_DIFF_PORT` | diff 뷰어 포트 변경 (기본값: `49573`) |
| `CC_STATUSLINE_DIFF_DISABLE=1` | diff 뷰어 완전 비활성화 |

statusline 명령이 실행되는 곳에 지정하면 됩니다 — 예를 들어 `~/.claude/settings.json`에서:

```json
{
  "statusLine": {
    "type": "command",
    "command": "CC_STATUSLINE_SHOW_COST=1 bunx @say8425/cc-statusline",
    "padding": 0
  }
}
```

### 시계

Claude Code는 이벤트가 있을 때만 statusline을 다시 실행하므로, 세션이 쉬는 동안에는 시계가 멈춥니다. 초가 계속 흐르게 하려면 `refreshInterval`을 `1`로 지정하세요:

```json
{
  "statusLine": {
    "type": "command",
    "command": "CC_STATUSLINE_CLOCK_FORMAT='mm/dd(ee) hh:mm:ss' bunx @say8425/cc-statusline",
    "padding": 0,
    "refreshInterval": 1
  }
}
```

| 토큰 | 의미 | 예 |
| ---- | ---- | -- |
| `yyyy`, `yy` | 연도 | `2026`, `26` |
| `mm` | `hh` 바로 뒤나 `ss` 바로 앞이면 분, 아니면 월 | `03` |
| `dd` | 일 | `04` |
| `ee` | 로케일에 맞춘 요일 이름 | `수` |
| `hh` | 시 (24시간제) | `05` |
| `ss` | 초 | `07` |

토큰은 대소문자를 구분하지 않습니다. 토큰으로 읽히면 안 되는 글자는 작은따옴표로 감싸세요. 감싸지 않은 영문은 토큰으로 읽힐 수 있습니다 (`Week`에는 `ee`가 들어 있음). 포맷에 작은따옴표가 있으면 JSON에서 값 전체를 이스케이프한 큰따옴표로 감싸세요: `CC_STATUSLINE_CLOCK_FORMAT=\"hh'h' mm'm'\"`

## Diff 뷰어

statusline의 `✏️`를 클릭하면 로컬 diff 뷰어가 브라우저에 열립니다. 뷰어 자체는 [diffdeck](https://github.com/say8425/diffdeck)(npm의 [`@say8425/diffdeck`](https://www.npmjs.com/package/@say8425/diffdeck))가 제공하며, cc-statusline의 런타임 의존성으로 자동 설치됩니다 — statusline이 이를 백그라운드 데몬으로 띄우고 `✏️` 진입점에서 링크합니다.

![diff_viewer](diff_viewer.png)

- **두 가지 diff 모드**: `Working tree`(HEAD 대비)와 `vs <base>`(PR 타겟 또는 기본 브랜치와의 merge-base 대비). 커밋 후에도 진입점이 `✏️ vs <base>`로 유지되어 클릭하면 뷰어가 base 모드로 열립니다 — 리뷰 도중 diff가 사라지지 않습니다.

![diff_vs_base](diff_vs_base.png)

- **이미지 diff**: 변경된 바이너리 이미지(png/jpg/gif/webp/avif/bmp/ico)가 파일트리와 같은 순서로 diff 흐름에 인라인 표시 — 체커보드 배경의 Old/New 패널, 다른 파일처럼 접기 가능

![image_diff](image_diff.png)
- **Unified / Split** 뷰 전환
- **Watch 모드**: 스크롤 위치를 유지한 채 변경을 감지해 자동 갱신 (~2초 폴링)
- **파일 트리**: 좌/우 배치, 드래그로 폭 조절, flatten(빈 디렉터리 접기), 사이드바 숨기기 토글
- **파일 폴딩**: 파일 헤더를 클릭해 접기/펼치기; 락파일과 변경 줄 수 1,500 초과 파일은 처음부터 접힌 상태
- **인앱 검색**(`Cmd/Ctrl+F`): 삭제된 줄을 포함한 전체 diff 검색, 매치 이동과 하이라이트
- **경로 복사**: 파일 헤더에 마우스를 올리면 상대 경로 복사 버튼 표시
- **diff-grab**: diff에서 코드를 선택하고(텍스트 드래그는 문자 단위, 거터의 `+` 버튼은 줄 단위) 프롬프트를 입력한 뒤 Enter — 파일 경로·라인 범위·코드 스니펫과 프롬프트가 클립보드에 복사되어, Claude Code 같은 에이전트에 바로 붙여넣을 수 있습니다
- **Untracked 파일 포함** 토글

## 동작 방식

상태표시줄에 나오는 정보는 대부분 Claude Code가 stdin으로 넘겨주는 JSON에서 옵니다 — 전체 스키마는 [공식 statusline 문서](https://code.claude.com/docs/en/statusline)를 참조하세요. stdin에 없는 몇 가지 값은 아래처럼 로컬에서 직접 읽습니다.

### 사용량 지표

Claude Code가 stdin JSON으로 `rate_limits`를 전달합니다 (CLI 2.1.80+). 이 값이 있으면 사용량 줄이 자동으로 표시되며, 추가 플래그나 설정이 필요 없습니다:

1. **5시간 사용률** - 현재 빌링 블록의 사용 백분율 (`rate_limits.five_hour.used_percentage`)
2. **7일 사용률** - 주간 사용 백분율 (`rate_limits.seven_day.used_percentage`)
3. **리셋 타이머** - 정확한 리셋 시각 (`rate_limits.five_hour.resets_at`), `HH:MM` 포맷
4. **주간 리셋 타이머** - 주간 제한 리셋 시각 (`rate_limits.seven_day.resets_at`), `MM/DD(요일) HH:MM` 포맷. 요일 이름은 `LC_ALL` / `LC_TIME` / `LANG`가 정하는 로케일 기준 (예: `ko_KR.UTF-8` → `02/15(목) 17:00`, `en_US.UTF-8` → `02/15(Thu) 17:00`). 셋 다 쓸 수 있는 값이 아니면(미설정·빈 값, 또는 "지역화하지 말라"는 뜻의 `C`/`POSIX`) 런타임 기본 로케일(현재 Bun에서는 `en-US`)로 폴백 — macOS 터미널은 "Set locale environment variables on startup"이 꺼져 있으면 `LANG`이 빈 채로 남음

> [!NOTE]
> `rate_limits`는 Claude.ai 구독자(Pro/Max)에게만 첫 API 응답 이후 제공됩니다.

### 모델과 ultracode

모델명과 effort는 `model.display_name`과 `effort.level`에서 옵니다 (effort는 지원 모델에서만 전달). ultracode 여부는 stdin에 없어서, Claude Code가 세션 transcript(`transcript_path`)에 남기는 마지막 ultracode 켜짐/꺼짐 표시를 읽고 effort와 무관하게 `ultra`를 표시합니다. 이 표시는 다음 요청 때 기록되므로 `/effort ultracode` 뒤에는 프롬프트를 한 번 보내야 나타납니다. 표시가 아직 없으면 Claude Code 설정 파일(managed → 프로젝트 local → 프로젝트 → 사용자 순)의 `ultracode` 키를 세션 시작값으로 씁니다.

### 세션 이름

세션 이름은 다른 Claude 세션이 이 세션에 메시지를 보낼 때 쓰는 주소입니다 — `/rename`·`claude -n`으로 지은 이름, 없으면 `my-app-3f` 같은 기본 표시 이름. stdin의 `session_name`으로는 대신할 수 없습니다: 이름 없는 세션에선 AI가 만든 제목(멘션 주소가 아님)을 담고, 기본 표시 이름은 아예 담지 않기 때문입니다. 그래서 Claude Code의 로컬 세션 레지스트리(`<CLAUDE_CONFIG_DIR 또는 ~/.claude>/sessions`)에서 `session_id`가 일치하는 항목을 읽습니다. 공백·한글이 섞인 이름도 그대로 멘션에 붙여 넣을 수 있도록 항상 따옴표로 감싸고, 레지스트리에 해당 세션이 없으면 숨깁니다. `rate_limits`와는 무관하게 표시됩니다.

### Diff 뷰어

레포에 보여줄 변경이 있으면 statusline이 diffdeck을 `127.0.0.1:49573`에 백그라운드 데몬으로 필요 시 띄웁니다. 요청은 토큰으로 보호되며 localhost에만 바인딩됩니다.

이를 제어하는 `CC_STATUSLINE_DIFF_*` 환경변수 두 개는 [설정](#설정)의 표에 정리돼 있습니다.

> [!TIP]
> 북마크 대신 `✏️` 링크로 뷰어를 여세요 — 링크에는 항상 최신 토큰이 포함되며 서버 실행도 보장됩니다.

## 의존성

- [Bun](https://bun.sh) - JavaScript 런타임
- [gh](https://cli.github.com) - GitHub CLI (선택사항, PR URL용)

## 색상 임계값

| 지표          | 정상 (흰색) | 경고 (노란색) | 위험 (빨간색) |
| ------------- | ----------- | ------------- | ------------- |
| 컨텍스트 %    | < 50%       | 50-80%        | > 80%         |
| 블록 사용량 % | < 50%       | 50-80%        | > 80%         |

## 라이선스

MIT
