# Korean Dessert Tetris MVP — 개발 진행 현황

**기준 시각**: 2026-04-30
**플랜 출처**: `.omc/plans/korean-dessert-tetris-mvp.md` (Iteration 2.1, consensus reached)
**Ralph 세션 ID**: `8c8ae0b6-abcd-42c9-9c00-0c334ccd53a9`
**상태**: 사용량 한도 재설정 대기 중 — 재개 가능

---


## 누적 진척도

- **구현 스토리**: 9 / 16 완료 (~56%)
- **검증 단계**: 0 / 3 완료
- **누적 테스트**: 166 passing (11 test files, 0 failed)
- **3주 1인 일정 환산**: 코어 게임 로직 부분 거의 완성, 렌더링/입력/엔트리/CI 미완

---

## ✅ 완료된 스토리 (9개)

| ID | 제목 | 테스트 수 | 매핑 AC / M |
|---|---|---|---|
| US-001 | Vite + TS strict + Vitest 스캐폴드 | — | — |
| US-002 | Tetromino 타입 + 7-bag randomizer | 71 | AC-2, M2 |
| US-003 | SRS 회전 시스템 + wall kicks | 14 | AC-1, M1 |
| US-004 | 점수 + 꿀약과 콤보 1.5배 보너스 | 15 | AC-4, M4, M8 |
| US-005 | 게임 상태 코어 (playfield, gravity, lock delay 500ms) | 16 | AC-3, M3 |
| US-006 | Hold(보관) + Ghost(착지선) + Hard drop | 11 | M5 |
| US-007 | 게임 루프 + 레벨 + 게임오버/재시작/일시정지 | 25 | M6 |
| US-010 | AudioManager + LICENSE.md 스캐폴드 | 6 | M9 |
| US-011 | localStorage 영속성 (HighScore + Settings) | 8 | — |

### 작성된 소스 트리

```
C:\개발\test2\
├─ package.json, tsconfig.json, vite.config.ts, vitest.config.ts
├─ .gitignore
├─ src\
│  ├─ main.ts                       (placeholder, US-012에서 완성 예정)
│  ├─ game\
│  │  ├─ tetromino.ts               (US-002)
│  │  ├─ randomizer.ts              (US-002)
│  │  ├─ rotation.ts                (US-003)
│  │  ├─ score.ts                   (US-004)
│  │  ├─ constants.ts               (US-005)
│  │  ├─ playfield.ts               (US-005)
│  │  ├─ gameState.ts               (US-005, 확장 US-006/US-007)
│  │  ├─ hold.ts                    (US-006)
│  │  └─ ghost.ts                   (US-006)
│  ├─ audio\
│  │  └─ audio.ts                   (US-010)
│  └─ persistence\
│     └─ storage.ts                 (US-011)
├─ tests\
│  ├─ tetromino.test.ts             (64)
│  ├─ randomizer.test.ts            (7)
│  ├─ rotation.test.ts              (14)
│  ├─ score.test.ts                 (15)
│  ├─ playfield.test.ts             (10)
│  ├─ gameState.test.ts             (6)
│  ├─ gameState-extras.test.ts      (25)
│  ├─ hold.test.ts                  (5)
│  ├─ ghost.test.ts                 (6)
│  ├─ audio.test.ts                 (6)
│  └─ storage.test.ts               (8)
├─ assets\audio\
│  └─ LICENSE.md                    (US-010, placeholder index)
├─ scripts\
│  └─ check-audio-licenses.mjs      (US-010 / US-015 finalize 예정)
└─ .omc\
   ├─ plans\korean-dessert-tetris-mvp.md   (확정 기획서)
   └─ state\sessions\<sessionId>\
      ├─ prd.json                   (16 스토리, passes 추적)
      ├─ progress.txt               (학습 메모)
      ├─ ralph-state.json
      └─ ultrawork-state.json
```

---

## ⏳ 남은 구현 스토리 (7개) — 재개 시 우선순위 순서

| ID | 제목 | 매핑 AC / M | 의존성 | 병렬 가능? |
|---|---|---|---|---|
| US-008 | Canvas 렌더러 + 7 캐릭터 비주얼 (격자 + 꿀빛 팔레트) | M7 | tetromino, rotation | ✅ US-009/US-014와 |
| US-009 | 키보드 입력 핸들러 + DAS | — | — | ✅ |
| US-014 | IP-safe 워딩 grep CI 스크립트 | AC-8 | — | ✅ |
| US-012 | index.html + main.ts 엔트리 + 영문 부제 | M10, S5 | US-008, US-009, audio, storage 모두 | ❌ 종속 |
| US-013 | Vite 프로덕션 빌드 + 사이즈 검증 (<20MB, 로드<5s) | AC-7, M10 | US-012 | ❌ 종속 |
| US-015 | 사운드 라이선스 grep 마무리 + CI 통합 | AC-9 | US-010 (스캐폴드 완료) | ✅ |
| US-016 | README + active_character 각주 + 합의 메모 | — | 모든 구현 | ❌ 마지막 |

### 권장 재개 순서

**Batch A (병렬)**: US-008 + US-009 + US-014 + US-015
**Batch B**: US-012 (entry — 위 모두 완료 후)
**Batch C**: US-013 (build + size check)
**Batch D**: US-016 (README)

---

## ⏳ 검증/정리 단계 (3개)

| Step | 항목 | 비고 |
|---|---|---|
| Step 7 | Architect 리뷰어 검증 | architect-medium (Sonnet) 또는 architect (Opus) — 16+ files면 Opus 권장 |
| Step 7.5/7.6 | ai-slop-cleaner 스킬 + 회귀 재검증 | `Skill("ai-slop-cleaner")` (subagent 아님) |
| Step 8 | `/oh-my-claudecode:cancel` 호출 | Ralph 상태 정리 |

---

## 📋 코드 측면 ACs 통과 현황

| AC | 내용 | 통과 여부 | 검증 위치 |
|---|---|---|---|
| **AC-1** | SRS 회전 표준 케이스 100% | ✅ | tests/rotation.test.ts (14) |
| **AC-2** | 7-bag 1000 시퀀스 분포 142~143±1 | ✅ | tests/randomizer.test.ts |
| **AC-3** | Lock delay 500ms ± 10ms | ✅ | tests/gameState.test.ts |
| **AC-4** | 점수 공식 + 꿀약과 1.5배 (8 케이스) | ✅ | tests/score.test.ts (15) |
| AC-5 | 5명 식별률 75% Must | 🔶 (운영 검증, 코드 외) | 출시 전 플레이테스트 |
| AC-6 | 첫 5분 라인클리어 80% | 🔶 (운영 검증, 코드 외) | 출시 전 플레이테스트 |
| **AC-7** | 빌드 < 20MB, 로드 < 5s | ⏳ | US-013 예정 |
| **AC-8** | IP-safe 워딩 grep 0건 | ⏳ | US-014 예정 |
| **AC-9** | 사운드 라이선스 grep 0건 | ⏳ | US-015 예정 |

코드 검증 ACs 7개 중 4개 완료. 나머지 3개는 잔여 스토리에서 처리.

---

## 🔧 환경 메모 (재개 시 유용)

- **Node**: v24.15.0 (`C:\Users\DMATE\AppData\Local\Microsoft\WinGet\Packages\OpenJS.NodeJS.LTS_*\node-v24.15.0-win-x64`)
- **npm prefix**: `%APPDATA%\npm` (사용자 PATH 영구 등록 완료)
- **PowerShell ExecutionPolicy** 차단으로 `npm.ps1` 직접 실행 불가 → `npm.cmd` 또는 `npx` 사용
- **테스트 실행** (Bash):
  ```bash
  PATH="/c/Users/DMATE/AppData/Local/Microsoft/WinGet/Packages/OpenJS.NodeJS.LTS_Microsoft.Winget.Source_8wekyb3d8bbwe/node-v24.15.0-win-x64:/c/Users/DMATE/AppData/Roaming/npm:$PATH" npx vitest run --reporter=basic
  ```

---

## 🔄 재개 방법

사용량 한도 재설정 후 아래 중 하나로 입력:

1. `이어서 개발해줘` — Ralph hook이 미완료 상태 감지 → 자동 재개
2. `/ralph` — 명시적으로 Ralph 워크플로 재실행
3. `tetris.md 봐서 남은 거 진행해줘` — 본 문서 참조

PRD `prd.json`에 16개 스토리가 `passes: true/false`로 추적되고 있어 재개 시 정확히 끊긴 지점 (US-008부터)에서 이어집니다.

---

## 📌 합의 시 결정된 핵심 제약 (재개 시 반드시 지킬 것)

- **IP 무관용**: 코드/UI/메타데이터에 `Tetris`, `Tetrimino`, `T-spin`, `SRS`(마케팅), `Hold piece`, `Ghost piece`, `Oreo`, `Mondelez` 워드 0건. 단 내부 식별자(`SRS` 변수명 등 기술 용어)는 허용.
- **컬러 팔레트**: 표준 7-tetromino 컬러 (cyan/yellow/purple/green/red/blue/orange) 사용 금지. 약과 7형제 자체 팔레트만.
- **자체 워딩**: Hold→"보관", Ghost→"착지선", Tetris→"falling block puzzle".
- **꿀약과 M8 보호선**: 콤보 4+ 1.5배 보너스는 Must Have. 자산 슬립해도 능력 0종 출시 금지.
- **외부 자산**: CC0 또는 CC-BY only. `assets/audio/LICENSE.md` 인덱스 + grep 검증 필수.
- **타이틀에 "Tetris" 사용 금지**. 영문 부제는 'Korean Honey Cookie Puzzle'.
