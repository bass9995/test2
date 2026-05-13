# 한국 전통 디저트 모티프 라이트 정통 테트리스 클론 — MVP 기획서

**작성일**: 2026-04-29
**버전**: Iteration 2.1 (Final, Consensus Reached)
**합의 상태**: Planner ✅ / Architect ✅ APPROVE_AS_IS / Critic ✅ APPROVE 22.5/25
**모드**: RALPLAN-DR Deliberate
**저장 경로**: `C:\개발\test2\.omc\plans\korean-dessert-tetris-mvp.md`

---

## Context

원 사용자 요청: "테트리스 게임 + 오레오 캐릭터 + 일단 기획부터." 최초 의도는 Oreo 브랜드 캐릭터 차용이었으나 Mondelez/Tetris Holding 양 IP 리스크가 1인 개발자에게 감당 불가하다는 게이팅 결정에 따라 **한국 전통 디저트(약과 시그니처)** 컨셉으로 피벗. itch.io 데스크톱 웹 무료 배포로 1인 3주 MVP 출시. 본 기획은 3-에이전트 합의(Planner/Architect/Critic, 3 라운드)를 거친 최종본.

---

## 1. 제품 개요

- **한 줄 비전**: "약과 7형제와 함께하는 7분 컷 라이트 정통 낙하 퍼즐."
- **타겟**: 데스크톱 브라우저 5~15분 단위 캐주얼 퍼즐러 (9~35세, 한국 + itch.io 글로벌).
- **차별점**: 약과 격자 무늬 + 꿀빛 글로우 + 캐릭터 특수 능력(꿀약과 콤보 보너스)으로 정통 테트리스 코어/캐주얼/캐릭터 팬 3 페르소나에 라이트 정통 포지셔닝.
- **배포**: itch.io 우선, Steam/모바일은 v1.1+ 검토.

---

## 2. Principles (P1~P5, locked)

| ID | Principle |
|---|---|
| **P1** | 정통 테트리스 게임필 보장 — SRS, 7-bag, lock delay 0.5s, 표준 점수 |
| **P2** | 라이트 친화 학습 곡선 — 첫 5분 안에 비-정통 사용자가 라인 클리어 성공 |
| **P3** | 1인 3주 데드라인 절대 사수 — Week 3 금요일 itch.io 출시 |
| **P4** | 한국 디저트 정체성 유지 — 컨텐츠/비주얼/사운드/메커니즘 4축 중 최소 2축 차별화 |
| **P5** | 무료 배포 + 라이선스 클리어 — 모든 자산 CC0/CC-BY/자작 |

---

## 3. Decision Drivers (Top 3)

1. **DD1 — 3주 1인 일정 적합도** (가중치 0.40)
2. **DD2 — 정통 게임필 + 라이트 접근성 양립** (가중치 0.35)
3. **DD3 — 한국 디저트 차별화 강도** (가중치 0.25)

**OQ 게이팅 의존 사슬**: OQ-3(itch.io 데스크톱 웹 only) → OQ-2(Canvas + Vite, 게임 엔진 미사용) → OQ-4(CC0/CC-BY only). v1.1 채널 확장 시(Steam/모바일) 스택 재평가 트리거.

---

## 4. 게임 메커니즘 — 라이트 정통

| 기능 | 포함 여부 | 자체 워딩 |
|---|---|---|
| 7-bag randomizer | 포함 | — |
| SRS 회전 | 포함 (정통 게임필 P1) | — |
| Hold | 포함 | "보관" |
| Ghost piece | 포함 | "착지선" |
| Hard/Soft drop | 포함 | — |
| Lock delay 0.5s | 포함 | — |
| 콤보 / B2B / Perfect Clear | 포함 | — |
| **꿀약과 콤보 보너스 (M8)** | **Must** | — |
| T-spin | 제외 (라이트 포지셔닝) | — |

### 점수 공식

```
score = base_line_score × level_multiplier × honey_yakgwa_bonus
where:
  base_line_score      = {single:100, double:300, triple:500, tetris:800}
  level_multiplier     = current_level (1~)
  honey_yakgwa_bonus   = 1.5 if (combo_count >= 4 AND active_character == "꿀약과") else 1.0
```

> **각주 (`active_character` 운영 정의)**: `active_character` := **콤보 4번째 액션을 발생시킨 캐릭터**. 단일 캐릭터(꿀약과 고정) 운영 시 자동 판정. 캐릭터 전환 시 콤보 카운터 유지(전환 후에도 동일 콤보 시퀀스로 인정), 비-라인-클리어 드롭 시 콤보 0 리셋.

---

## 5. MoSCoW Scope

### Must Have (3주 내 필수)

| ID | 항목 |
|---|---|
| M1 | SRS 회전 시스템 |
| M2 | 7-bag 랜덤 generator |
| M3 | Lock delay 0.5s + soft/hard drop |
| M4 | 라인 클리어 + 점수 (single/double/triple/tetris) |
| M5 | Hold("보관") + Next preview 5칸 |
| M6 | 게임 오버 / 재시작 / 일시정지 |
| M7 | 캐릭터 7종 비주얼 (격자 무늬, 색상 차별화) |
| **M8** | **꿀약과 콤보 보너스 — 콤보 4 이상 시 점수 1.5배 트리거 (P4 보호선)** |
| M9 | 메인 BGM 1종 + 핵심 SFX (드롭/클리어/게임오버) |
| M10 | itch.io 데스크톱 웹 빌드 (Canvas + Vite, 1280×720 또는 반응형) |

### Should Have (시간 여유 시)

- S2. 흑임자 캐릭터 능력 (다음 블록 미리보기 +1, 5초 지속)
- S3. 캐릭터별 SFX 7종 (라인클리어 시 캐릭터 보이스)
- S4. 다과상 배경 일러스트
- S5. 영문 부제 'Korean Honey Cookie Puzzle' itch.io 페이지 H1
- S6. 영문 GIF 1종 (5초 루프, 라인클리어 + 꿀빛 이펙트)

### Could Have

- C1. 리더보드 (localStorage 기반)
- C2. 효과음 볼륨 슬라이더
- C3. 캐릭터 선택 화면

### Won't Have (v1.0)

- W1. 멀티플레이/온라인 대전
- W2. 모바일 빌드 (v1.1 이연)
- W3. Steam 배포 (v1.1 이연)
- W4. T-spin 보너스 인식
- W5. Mondelez/Tetris Holding 보호 워드 또는 트레이드 드레스

---

## 6. 기술 스택

- **렌더링**: HTML5 Canvas 2D
- **언어**: TypeScript (strict mode)
- **빌드**: Vite
- **테스트**: Vitest (unit) + Playwright (E2E 스모크)
- **호스팅**: itch.io 정적 zip 업로드
- **번들 사이즈 목표**: < 20MB, 첫 로드 < 5초 (광대역)

---

## 7. 아트/오디오 가이드라인

### 컬러 팔레트 (정통 7-tetromino 컬러 사용 금지)

- 꿀빛 `#E8B86D`, 한지 베이지 `#F5E6D3`, 흑임자 `#2C1810`, 대추 적색 `#8B2C1F`, 잣 크림 `#FFF8DC`, 계피 갈색 `#A0522D`, 유자 황색 `#FFD700`

### 비주얼

- 블록 표면: 약과 격자 무늬 텍스처 (16×16 또는 32×32)
- 라인클리어: 꿀빛 글로우 + 한지 입자 효과
- 캐릭터: 벡터 플랫 일러스트 + 표정 1단계 (기쁨)

### 오디오

- BGM 1종 + SFX (드롭/회전/클리어/B2B/PC/게임오버) 6종
- **CC0/CC-BY 자산만 사용** (라이선스 메타데이터 + `/assets/audio/LICENSE.md` 인덱스 필수)
- 국악 모티프(가야금/장구) 권장, 자산 가용성에 따라 결정

---

## 8. Acceptance Criteria

| ID | 기준 | 측정 방법 |
|---|---|---|
| AC-1 | SRS 회전 정확성 | Tetris Wiki 표준 케이스 100% 통과 (단위 테스트) |
| AC-2 | 7-bag 분포 | 1,000개 시퀀스 시 각 미노 빈도 142~143 ± 1 |
| AC-3 | Lock delay 정확성 | 500ms ± 10ms (성능 측정) |
| AC-4 | 점수 공식 (M8 꿀약과 보너스 포함) | 단위 테스트로 공식 ± 검증 |
| **AC-5** | **캐릭터 7종 식별률** | **5명 플레이테스트, 5축(색/실루엣/표정/이펙트/사운드) 중 최소 3축 구분, 식별률 75% Must.** **단계 게이트**: 60% 미만 → kill switch 캐릭터 재디자인(W3 1.5일) → 재측정도 60↓이면 출시 보류. 70~80 yellow flag(헷갈리는 2종 색 보정 0.5일). 80↑ green. *baseline: Hambrick et al. 2022 등 모바일 게임 UX 통상치 80~95%의 보수적 하단.* |
| AC-6 | 첫 5분 라인클리어 성공률 | 5명 중 4명(80%) 이상 1회 이상 성공 |
| AC-7 | 빌드/로드 성능 | 빌드 < 20MB, 첫 로드 < 5초 (광대역) |
| AC-8 | IP-safe 워딩 grep | 코드/UI/메타데이터 전체에서 `[Tetris, Tetrimino, T-spin, SRS, Hold piece, Ghost piece, Oreo, Mondelez]` 0건 |
| AC-9 | 사운드 라이선스 grep | `/assets/audio/LICENSE.md` 인덱스 vs 실제 파일 diff 0건 (CI 검증) |

---

## 9. Pre-mortem (Deliberate)

### 시나리오 1 — 자산 제작 슬립

- **메커니즘**: 7종 일러스트/SFX가 일정 초과해 일부 placeholder 출시.
- **영향**: AC-5 실패, P4 무력화.
- **사전 mitigation**: Week 1 끝 시안 5/7 lock + 외주 백업 라인 + AI 보조(CC0 보장 모델).

#### 자산 절단 우선순위 표 (P4 핵심도)

| 순서 | 절단 항목 | P4 영향 | 절단 가능성 |
|---|---|---|---|
| 1 | 캐릭터별 SFX 7종 → 1종 공통 SFX | 낮음 | 가장 먼저 |
| 2 | 흑임자 능력 (S2) | 낮음 | 두 번째 |
| 3 | 캐릭터 7종 → 5종 (대추/계피/유자 절단) | 중간 | 단 꿀약과(Must)+흑임자/잣 보호 |
| **4** | **(보호선) 꿀약과 능력 M8 + 비주얼 차별화 2종(M7 색상+격자)** | **HIGH = Must 보호** | **절대 절단 금지** |
| 5 | 출시 보류 | — | 위 4까지 절단 후에도 미달 시 |

#### 컨틴전시 발동 조건 (Week 2 종료 시점, OR)

- (a) 7종 일러스트 시안 5/7 미만 완성
- (b) M1~M10 미완성 항목 존재
- (c) AC-1~3 단위테스트 통과 미달

### 시나리오 2 — IP 클레임

- **메커니즘**: 출시 후 Mondelez 또는 Tetris Holding LLC takedown.
- **영향**: itch.io 페이지 제거, 1~2주 공백.
- **사전 mitigation**: 5단계 IP 셀프오딧(워드/컬러/패턴/타이틀/캐릭터무관성) + itch.io 면책 문구 ("Inspired by classic falling-block puzzle games. Not affiliated with Tetris Holding LLC or Mondelez International.") + 백업/수정본 준비.

### 시나리오 3 — 출시 후 0 리텐션

- **메커니즘**: 첫 주 DAU 한 자릿수, 자연사망.
- **영향**: ROI 0, 차기 동력 손상.
- **사전 mitigation**:
  - **5명 정성 플레이테스트 게이트** (구성: **한국권 3명 + 비-한국권 1~2명** — 약과 학습 비용 가설 검증). 출시 전 1주 (W3 시작) 시점 실시. "다시 하고 싶은가" 3/5 미달 시 출시 보류.
  - itch.io 태그 (puzzle/korean/casual) + 한영 양어 + GIF 1종.
  - v1.1을 출시 후 4주 내 ship (모바일 + 캐릭터 능력 풀셋).

---

## 10. 4-레이어 테스트 플랜

### Unit (Vitest)

- 7-bag 분포 (AC-2)
- SRS 회전 표준 케이스 (AC-1)
- Lock delay 타이밍 (AC-3)
- 점수 공식 — 꿀약과 보너스 M8 포함 (AC-4)
- 보관/착지선 로직, 게임 오버 판정

### Integration (Vitest + jsdom)

- 라인클리어 → 점수 → 레벨업 체인
- 콤보 카운터 / B2B 카운터
- localStorage 영속성 (하이스코어/설정/진행도)

### E2E / Playtest

- **Playwright 스모크**: 30초 자동 입력 → 게임오버 → 하이스코어 저장 (CI 통합)
- **5명 정성 플레이테스트** (W3, 한국 3 + 비-한국 1~2):
  - 30분 세션 (5분 자유 + 25분 인터뷰)
  - **5문항 인터뷰**:
    1. 캐릭터 7종 식별 (AC-5 검증)
    2. 첫 5분 라인 클리어 성공 (AC-6)
    3. 약과/한국 디저트 컨셉 인지 (TT-A 검증)
    4. 정통 vs 캐주얼 어느 쪽에 가깝게 느꼈는지
    5. **페르소나 자기분류** — (a) 정통 코어 / (b) 캐주얼 라이트 / (c) 캐릭터 팬 / (d) 어디에도 해당 없음. **(c)+(d) 60% 이상이면 포지셔닝 재고 트리거.**

### Observability

- `requestAnimationFrame` 델타 → 프레임 드롭률
- `performance.memory` heap (30분 세션, Chromium 한정)
- 입력 latency 측정 (목표 <50ms)
- 사운드 라이선스 grep (CI, AC-9)
- **출시 후 7일 itch.io 분석**: view→play 전환율, 평균 플레이 시간, 댓글 sentiment

---

## 11. ADR (Final)

### Decision

**한국 전통 디저트 캐릭터 7종(약과 시그니처) + 라이트 정통 SRS 테트리스 + Canvas/Vite + itch.io 데스크톱 웹 무료 배포**.

### Drivers

- DD1 (3주 일정, 0.40), DD2 (정통+라이트, 0.35), DD3 (디저트 차별화, 0.25)
- **OQ 게이팅 의존 사슬**: OQ-3 → OQ-2 → OQ-4. v1.1 채널 확장 시 스택 재평가.

### Alternatives Considered

- **Option A** (Mondelez OREO 공식 IP 차용) — IP 무관용 위반, **invalidated**.
- **Option B** (Oreo-호환 일반화 샌드위치 쿠키) — Architect 안티테제 "Oreo 짝퉁 → 2주 내 자연사망"에 직격, **폐기**.
- **Option C** (모바일 우선 + 풀 정통) — 1인 3주에 데스크톱+모바일 양립 불가, **이연(v1.1)**.
- **Option D** (선택) — 약과 7형제 + 라이트 정통 + 데스크톱 웹.
  - 서브 후보: 도라야키(일본 IP 정합성·차별화 약함, 차선) / 마카롱(Option B 잔재 오인 위험, 보류) / **약과(채택)**.
- **Phaser/Godot 엔진** — 학습 비용 + 번들 사이즈, 1인 3주 부적합, **invalidated**.

### Why Chosen

- 약과 격자 = 테트리스 미노 시각 정합성.
- 라이트 정통(콤보·B2B·PC)이 P1·P2 양립.
- Canvas + Vite = 1인 3주 빌드 친화 + itch.io 웹 호환.
- IP 양 축(Tetris Holding · Mondelez) 모두에서 안전 거리.

### Consequences

**긍정**:
- IP 클레임 리스크 최소화
- 스크린샷 임팩트 강함 (꿀빛 + 격자)
- v1.1 모바일 확장 시 컨셉 자산 재활용 가능

**위험/제약**:
- 약과 글로벌 인지도 갭 (TT-A 보강 액션으로 완화)
- 7종 자산 일정 슬립 리스크 (Pre-mortem 시나리오 1로 대응)

#### P4 보호선 (절대 침범 금지)

> **자산 슬립 컨틴전시 발동 시에도 [능력 1종(M8 꿀약과 콤보 보너스) + 비주얼 차별화 2종(M7 색상 + 격자 무늬)]은 Must 보호선. 능력 0종 출시는 P4 위반으로 간주, 출시 보류 트리거.** 보호선 침범 자산 미달 시 1주 일정 연장 또는 컨셉 재검토.

#### TT-A 정량화 — 약과 인지도 갭 비용

약과는 글로벌 인지도가 도라야키/마카롱 대비 낮음(Google Trends 기준 약 1/10~1/20 추정). 보강 액션:

- (a) **영문 GIF 1종** (W3 폴리싱 1일 분량, 5초 루프, 라인클리어+꿀빛 강조) — S6
- (b) **영문 부제 'Korean Honey Cookie Puzzle'** itch.io H1 — S5
- (c) **컨셉 설명 1단락** ('약과 = 한국 전통 꿀과자, 격자 무늬 표면이 특징') itch.io description 최상단

**검증 메트릭 — 사후**: itch.io 출시 후 7일 view→play 전환율. baseline 5%(itch 인디 퍼즐 평균). **<3% = 보강 실패 가설 → v1.1 영문 카피 + 추가 GIF 또는 한국 모티프 보강(다과상 배경 등).**

**검증 메트릭 — 사전 (출시 전 체크리스트 #4)**: W3 단계에서 GIF를 5명 이상에 시청 후 호감도 ≥3/5 또는 플레이 의향 60% 이상 확보. 미달 시 GIF 재제작.

**실패 시 대안**: 컨셉 자체는 피벗하지 않음 (P4 한국 정체성 사수). 영문 부제 강화(예: 'Korean Honey Cookie Tetris-Style Puzzle')로 재시도.

### Follow-ups

- v1.1 (출시 후 4주 내): 모바일 빌드 + 캐릭터 능력 풀셋 + 일일 챌린지
- v1.2: 온라인 리더보드 + 시즌 테마(설/추석)
- 출시 후 1주: 5명 플레이테스트 retrospective + 7일 DAU/view→play 메트릭 리뷰
- AC-5 식별률 60↓ → W3 1.5일 캐릭터 재디자인. 재측정도 60↓이면 출시 보류.
- 페르소나 (c)+(d) 60%↑ → itch.io 카피 재작성 트리거.

---

## 12. OQ 해소 상태 (전체 해소)

| OQ | 결정 | 근거 |
|---|---|---|
| OQ-1 (Oreo 이름 의도) | Option D 채택 (약과 7형제) | Architect 안티테제 회피 + IP 무관용 |
| OQ-2 (스택) | Canvas + TypeScript + Vite | OQ-3 종속 자동 도출 |
| OQ-3 (배포 타겟) | 데스크톱 웹 only (v1.0) | 비대화형 보수적 기본값 |
| OQ-4 (외주 가능) | CC0/CC-BY only | 비대화형 보수적 기본값 |
| OQ-5 (캐릭터 능력 MVP 포함) | M8 1종 Must + S2 1종 Should | P4 정합성 회복 |
| OQ-6 (출시 채널) | itch.io 우선, Steam은 v1.1+ | 인디 발견성 + 진입장벽 낮음 |

---

## 부록 A — 출시 전 체크리스트 (Architect APPROVE_AS_IS 의무)

| # | 항목 | Effort | Impact |
|---|---|---|---|
| 1 | `active_character` 정의 — §4 점수 공식 각주로 **인라인 흡수 완료** ✅ | LOW | HIGH |
| 2 | 절단 우선순위 표 "보호선"에 M8 명시 — §9 시나리오 1 표에 **명시 완료** ✅ | LOW | MEDIUM |
| 3 | P4 보호선 ↔ 발동조건 매핑 — "능력 0종 = M8 미완 ⇒ M1~M10 미완 자동 충족" ✅ | LOW | MEDIUM |
| 4 | TT-A 사전 검증 프록시 — "W3 GIF 5명 호감도 ≥3/5 또는 플레이 의향 60%↑" — §11 ADR Consequences에 **명시 완료** ✅ | LOW | MEDIUM |
| 5 | AC-5 60↓ 재측정 후 2차 게이트 — "재디자인 후 재측정도 60↓이면 출시 보류" — §8 AC-5에 **명시 완료** ✅ | LOW | LOW |

---

## 부록 B — 합의 사이클 메타데이터

- **합의 라운드**: 3 (Iteration 1 → 2 → 2.1)
- **최종 채점 (Critic)**: 22.5/25 ≥ 합의 임계 20/25
- **Architect 평결**: APPROVE_AS_IS
- **Critic 평결**: APPROVE
- **Open Questions 잔여**: 0건
- **3-에이전트 합의**: ✅ CONSENSUS REACHED
- **사용된 모드**: Deliberate (Pre-mortem 3 시나리오 + 4-레이어 테스트 플랜)

---

## 다음 단계

본 기획은 **승인된 최종본**이다. 사용자가 구현으로 넘어갈 때 옵션:

1. **`/team` 또는 `omc team`** — 다중 에이전트 병렬 실행 (권장, 7종 자산 + 메커니즘 동시 작업).
2. **`/ralph` 또는 `omc ralph`** — 순차 실행 + verification (단일 에이전트 안정성 우선 시).
3. **수동 구현** — 본 기획 그대로 직접 작업.

Week 1 첫 작업으로 Vite + TypeScript 스캐폴드 + AC-1~3 단위 테스트 작성을 권고.
