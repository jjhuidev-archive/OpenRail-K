# OpenRail-K 이후 작업 (에이전트용 프롬프트)

> `docs/OPENRAIL-K-MASTER-PROMPT.md`와 함께 사용. 기준일: **2026.12.09**.
>
> 최종 목표는 코레일 「철도노선도」 2026.01.01과 **같은 역명·같은 선로**. 정본: `docs/reference/철도노선도(2026.1.1.).jpg` (2757×3938).

---

## 복사용 실행 지시 (유지보수 세션)

```
OpenRail-K 유지보수. 커밋·push는 요청 시만.

고정 검증:
npm run validate:network && npm run report:path-quality && npm run report:gaps && npm run audit:reference-verified
npm run audit:launch
npm run generate:route-line-mapping

역·선로 변경 시: 해당 routeId만 국소 스냅. 전구간 재스냅·audit --apply 금지.
```

---

## 1. 게이트·문서 (2026-12-09 마감)

| 게이트 / 산출물 | 상태 |
|-----------------|------|
| lines.json 5선 verified | **완료** |
| reference 52/52 verified | **완료** |
| audit ≤200m | **52/52** |
| path >8 km / >3 km | **0/52** |
| gaps >50m | **0** |
| 표 간선 27행 ↔ 52 route | `korail-map-line-table-2026.json`, `route-official-line-map.json` |
| 81지선 OpenRail 보유분 | `korail-map-branch-lines-2026.json` (14 branch · `branchLineKey`) |
| split/compound crop | `split-route-crop-verify.json` · `docs/SPLIT-ROUTE-CROP-VERIFY.md` |
| `npm run audit:launch` | 전 게이트 일괄 |
| Phase B UX | 범례·수도권 inset·역간 km |
| 노선도 누적 km | `map-chainage-km.json` **6 route** (런칭 4+경춘·경강) · `crop-map-chainage/` · [`MAP-CHAINAGE.md`](MAP-CHAINAGE.md) |
| git | push 완료 (Phase B 커밋 별도) |

---

## 2. 작업 원칙 (변경 없음)

- 트랙 A(역 목록) → 트랙 B(국소 스냅). `verified: true`는 수동 검수·`sync:reference-official` 후만.
- KTX/SRT path 분리 유지.

---

## 3. npm 스크립트

| 명령 | 용도 |
|------|------|
| `sync:reference-official` | stops↔nodeIds, verified |
| `generate:route-line-mapping` | CSV 52행 |
| `audit:route-line-mapping` | route ↔ 표 |
| `audit:split-route-crops` | 분할 노선 crop 메타 |
| `audit:branch-lines` | 81지선 카탈로그 |
| `fix:path-*` / `snap:*` / `merge:manual-rails` | 국소 궤적만 |

---

## 4. 궤적 앵커 (롤백 금지)

12-07·12-09 구간·경원남 화서 Steiner 등 — 이전 세션 메모와 동일.

---

## 5. 세션 메모

### 2026-12-09 (커밋)

- `6922b47` — 정본 정합·매핑·궤적 일괄 (`npm run audit:launch` 통과)
- `c928a45` — Phase B UX + `origin/main` push

### 2026-12-09 (문서·107노선 매핑 마감)

- `korail-map-line-table-2026.json` · `route-official-line-map.json` · `korail-map-branch-lines-2026.json`
- `split-route-crop-verify.json` · 감사 스크립트 3종
- 경강 bundang hop **불필요** (maxSeg 1.28km)

### 2026-12-09 (정본·궤적)

- verified 52/52 · gaps 0 · path quality 0/52 초과

---

*신규 기능·노선은 `OPENRAIL-K-MASTER-PROMPT.md` §5 워크플로.*