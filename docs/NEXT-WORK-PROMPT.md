# OpenRail-K 이후 작업 (에이전트용 프롬프트)

> `docs/OPENRAIL-K-MASTER-PROMPT.md`와 함께 사용. 기준일: **2026.12.10**.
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

역·선로 변경 시: 해당 routeId만 국소 스냅. 전구간 재스냅·audit --apply 금지(요청·노선 단위 예외만).

전국 중심선(NGII) 재빌드(데이터 교체 시만):
NGII_DIR="~/Downloads/국가기본도_철도중심선" npm run ingest:ngii-centerline
npm run resnap:ngii   # 기존 path보다 나을 때만 갱신 — 이후 반드시 audit 재실행
```

---

## 0. 전국 철도중심선 (NGII) — 2026-12-10 반영

| 항목 | 내용 |
|------|------|
| 정본 데이터 | 국토지리정보원 **국가기본도 철도중심선** (시도별 SHP, CP949) · 기준 **2026-07** |
| 로컬 복사 | `docs/reference/국가기본도_철도중심선/` (또는 `~/Downloads/국가기본도_철도중심선`) |
| 산출물 | `public/data/korea-rail-centerline.geojson` · `meta.source === "ngii-rail-centerline"` |
| 지도 바탕 | `map-layers.ts` — NGII ingest가 있으면 **OSM/VWorld 합성 없이** 중심선만 백드롭 |
| 노선 재스냅 | `npm run resnap:ngii` → `route-official-line-map` 노선명·별칭으로 feature 필터 → `pathAlongRails` → `snapped-paths.json` (**개선 시에만** 덮어씀) |
| 커밋 | `f6d711c` — 중심선 ingest·지도·경부/경북 등 역 좌표·path 일괄 |

**주의**

- `ingest:vworld-rails` / `build:rails`는 예전 경로로 **같은 파일명**을 쓸 수 있음. NGII 이후 궤적 작업은 **ingest:ngii-centerline + resnap:ngii** 또는 **국소 `snap:*` / manual-rails** 우선.
- `resnap:ngii` 직후 reference 검수는 **39/57**까지 내려감(아래 게이트). `--apply`로 verified 일괄 갱신 **금지** — 노선별 좌표·corridor 보강 후 개별 통과.

---

## 1. 게이트·문서

| 게이트 / 산출물 | 상태 (2026-12-10, NGII resnap 이후) |
|-----------------|-------------------------------------|
| lines.json 5선 verified | **완료** (gaps 리포트 기준) |
| reference audit ≤200m | **39/57** — 18 route 재정합 필요 |
| path >8 km | **0/57** |
| path >3 km | **7/57** (경의중앙·중앙·경부·동해부산·전라·남원 등) |
| gaps >50m | **≥1** (예: `conv-yeongdong` andong ~2.6 km) |
| 표 간선 27행 ↔ 57 route | `korail-map-line-table-2026.json`, `route-official-line-map.json` |
| 81지선 OpenRail 보유분 | `korail-map-branch-lines-2026.json` |
| split/compound crop | `split-route-crop-verify.json` |
| `npm run audit:launch` | reference 실패 시 **exit 비정상** — reference 먼저 복구 |
| Phase B UX | 범례·수도권 inset·역간 km |
| 노선도 누적 km | `map-chainage-km.json` 6 route · [`MAP-CHAINAGE.md`](MAP-CHAINAGE.md) |

### reference 18 FAIL (재작업 우선순위 메모)

- **역 이탈 >200m**: `conv-gyeongbu-main`, `conv-gyeongui-jungang`, `conv-honam`, `conv-jeolla`, `conv-honam-branch`, `conv-chungbuk`, `conv-gyeongsan`, `conv-chungnam-loop`, `conv-donghae-busan`, `conv-donghae-coast`, `conv-gyeonggang-wonju`, `conv-janghang`, `conv-yeongdong`, `conv-yeongdong-full`, `conv-jungang-full`
- **직선 의심** (NGII 매칭·waypoint 부족): `conv-jeongseon`, `conv-ganggyeong`, `conv-mangwoo` → `data/manual-rails/*-clip` · spine + `merge:manual-rails` 후 국소 스냅

---

## 2. 작업 원칙

- 트랙 A(역 목록) → 트랙 B(국소 스냅). `verified: true`는 수동 검수·`sync:reference-official` 후만.
- KTX/SRT path 분리 유지.
- **궤적 소스 우선순위**: NGII 중심선(이름 매칭) → manual-rails corridor → VWorld bbox clip (`extract:centerline-bbox`) → OSM(백드롭/폴백만).
- NGII `resnap:ngii`는 **전국 일괄**이지만 **교체 조건이 보수적** — 통과 못한 노선은 `keep …` 로그 확인 후 corridor·역 좌표부터.

---

## 3. npm 스크립트

| 명령 | 용도 |
|------|------|
| `ingest:ngii-centerline` | NGII SHP → `korea-rail-centerline.geojson` |
| `resnap:ngii` | 노선명 기준 path 재생성(선별 덮어쓰기) |
| `sync:reference-official` | stops↔nodeIds, verified |
| `generate:route-line-mapping` | CSV 57행 |
| `audit:route-line-mapping` | route ↔ 표 |
| `audit:split-route-crops` | 분할 노선 crop 메타 |
| `audit:branch-lines` | 81지선 카탈로그 |
| `extract:centerline-bbox` | VWorld/구 centerline bbox 클립 → `data/manual-rails/` |
| `fix:path-*` / `snap:*` / `merge:manual-rails` | 국소 궤적만 |
| `ingest:vworld-rails` / `build:rails` | 레거시 VWorld+OSM 파이프라인 — NGII와 혼용 주의 |

---

## 4. 궤적 앵커 (롤백 금지)

12-07·12-09 구간·경원남 화서 Steiner 등 — 이전 세션 메모와 동일.  
**단**, NGII resnap으로 **시각·길이는 개선**된 구간(경부 등)은 NGII 그래프 기준으로 다시 국소 조정.

---

## 5. 세션 메모

### 2026-12-10 (NGII 전국 중심선)

- `f6d711c` — `ingest-ngii-centerline` · 지도 백드롭 NGII 전용 · `resnap:ngii` · 역 좌표·`snapped-paths` 대폭 갱신
- 후속 **목표**: reference **57/57** 복구 (18 route) — 역 투영 좌표·manual spine·기존 corridor 병행

### 2026-12-10 (57 route 마감 — NGII 이전 기준)

- `conv-gyeongbuk` 등 잔여 노선 path·좌표 정합
- `audit:reference-verified --apply` **57/57** · `npm run audit:launch` 통과 *(NGII resnap 전 스냅샷)*

### 2026-12-09

- `6922b47` / `c928a45` — 정본 정합·Phase B UX
- 표·매핑·branch·split crop 감사 스크립트

---

## 6. 후속 작업 (품질·표 커버)

1. **reference 57/57 복구** — FAIL 목록 순: 경부·경의중앙·전라(용산 이탈)·호남·충북·장항·동해·영동·원주 경강
2. **jeongseon / ganggyeong / mangwoo / samcheok** — NGII 이름·세그먼트 부족 구간: clip·spine 빌드 스크립트 + `merge:manual-rails`
3. **경북선** 본선 ~115 km 치환 (그래프 스냅 과장 구간)
4. **고흥** `honam-goheung-clip` · `honam-boseong-goheung` 그래프 반영
5. path **>3 km** 7노선 — `fix-path-long-segments` 등 **routeId 국소**만

---

*신규 기능·노선은 `OPENRAIL-K-MASTER-PROMPT.md` §5 워크플로.*