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

| 게이트 / 산출물 | 상태 (2026-12-10, reference 57/57 복구) |
|-----------------|-------------------------------------|
| lines.json 5선 verified | **완료** (gaps 리포트 기준) |
| reference audit ≤200m | **57/57** |
| path >8 km | **0/57** |
| path >3 km | **0/57** |
| gaps >50m | **0** (≤50m 샘플 기준; 역 투영 반영) |
| 표 간선 27행 ↔ 57 route | `korail-map-line-table-2026.json`, `route-official-line-map.json` |
| 81지선 OpenRail 보유분 | `korail-map-branch-lines-2026.json` |
| split/compound crop | `split-route-crop-verify.json` |
| `npm run audit:launch` | **통과** (reference 57/57) |
| Phase B UX | 범례·**수도권 지도 버튼**·역간 km (chainage **57** route) |
| 노선도 누적 km | `map-chainage-km.json` **57/57** · [`MAP-CHAINAGE.md`](MAP-CHAINAGE.md) |

### reference 복구 (2026-12-10 세션)

- NGII resnap 이후 깨졌던 **18 route** → `SNAP_USE_FULL_RAILS=1` 국소 `snap:routes` + 역 투영(`snap:project-station`)으로 **57/57**
- `conv-gyeongbu-main` 8.92 km chord → `fix:path-long-segments` (3.78 km)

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

### 2026-12-10 (map-chainage 경북선)

- `conv-gyeongbuk` 김천~영주 115.2 km · crop `gyeongbuk-gimcheon-yeongju.jpg`

### 2026-12-10 (map-chainage 중앙선·남부내륙 crop)

- `conv-jungang-full` · `conv-jungang` · `planned-nambu-inland-corridor.jpg` 아카이브(역별 km 없음)

### 2026-12-10 (map-chainage 경의중앙 ITX)

- `conv-gyeongui-jungang` 4 segments (경의·서울허브·청량리~단양 154.5)

### 2026-12-10 (map-chainage 호남 35역)

- `conv-honam` 4 segments (용산~신탄진 · 대전조차장 기점 · 광주선 · 송정~목포)

### 2026-12-10 (map-chainage 경의북·남부내륙)

- `conv-gyeongui-north` 서울기점 2 segments · `planned-nambu-inland` 김천~거제 174.6 km (종점)

### 2026-12-10 (map-chainage +8)

- `conv-gyeongwon-north` · `conv-samcheok` · `conv-donghae-coast` 삼척지선 segment

### 2026-12-10 (Phase B 수도권 inset)

- 지도 우하단 **수도권** 버튼 → `capital-inset-bounds.ts` fitBounds (노선도 inset 대응)

### 2026-12-10 (영동 해안 chord 0/57)

- `conv-donghae-coast`에서 `extract-snap-segment` (**decimate step 1**) → `spine-yeongdong-yeongdeok-uljin` · `spine-yeongdong-imwon-gangneung`
- `snap:splice-between` on `conv-yeongdong` · **>3 km 0/57** · reference 57/57

### 2026-12-10 (path 품질·gaps)

- `ROUTE_ALL=1 fix:path-long-segments` — 중앙·전라·충북·경강 등 8노선 max seg 개선
- `fix:path-densify-chords` — 6노선 ≤2.87 km (**`conv-yeongdong`은 재스냅**으로 reference 복구)
- 경의중앙 원주~봉양·고흥 corridor splice · 역 투영(연무대·제천·광운대·포항)
- **>3 km: 1/57** (`conv-yeongdong`) · reference **57/57**

### 2026-12-10 (reference 57/57)

- NGII 이후 **39/57** → full-rail 국소 재스냅(18 FAIL 노선) + 사상·문산·운천·범어 path 투영
- `audit:launch` 통과 · `path >8 km` 0/57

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

1. **map-chainage 정밀화** — 월정·남부내륙·건설선 등 **보간/추정** 구간을 정본 crop으로 교체
2. **고흥** OSM/선로 splice — 타일 완료 시 `honam-boseong-goheung`·clip 정합(선택)
3. `audit:reference-verified --apply` — 수동 검수 후 verified 메타 개별 갱신

**path-quality** — **>8 km · >3 km 0/57** (2026-12-11)

### 2026-12-11 (gaps·궤적 후속)

- `conv-seohae-hongseong` 해안 via·재스냅·path densify (길이비 ≥1.02)
- `planned-chuncheon-sokcho` via ridge 추가·재스냅 (직선 비율 개선)
- `merge:manual-rails` + corridor spine 아카이브

### 2026-12-11 (chainage 57/57 · launch)

- `scripts/merge-chainage-remaining.mjs` — 미커버 37 route + 월정·상봉·남부내륙 보간
- `npm run audit:map-chainage` **57/57** · `npm run audit:launch` 통과

### 2026-12-11 (chainage 20 route)

- `conv-chungbuk` · KTX/SRT 호남·경부 · 중앙 **만종 91.1**

### 2026-12-11 (월정·고흥 clip)

- **월정** — crop에 km 없음 확인 · segment `sourceCrop`·`notes` 정리 (**82.5** 보간 유지)
- 고흥 bbox clip `honam-goheung-refresh.geojson` (+8) · `conv-honam-branch` 재스냅
- `audit:launch` · `audit:map-chainage` **57/57** · gaps **직선 의심 0**

### 2026-12-11 (춘천~속초 path)

- `via-chuncheon-sokcho`→ridge 그래프 단절로 **11.28 km** chord · `spine-chuncheon-sokcho-corridor` **STEP_KM=0.25** 재생성 + `snap-splice-corridor`
- `report:path-quality` **>8 km 0/57**

### 2026-12-11 (경전 보성지선 chord)

- `conv-honam-branch` 보성↔보성송정 구간 **3.10 km** 그래프 단절 → `fix:path-densify-chords`
- `report:path-quality` **>3 km 0/57** · `audit:launch` 통과

### 2026-12-11 (chainage 메타·문서)

- `conv-honam-branch`·`planned-chuncheon-sokcho` **notes/sourceCrop** · `MAP-CHAINAGE` 예외 행
- `LAUNCH-CHECKLIST` · `CONV-ROUTES-REVIEW` 갱신

### 미커밋 분할 (커밋 요청 시)

1. **chainage** — `map-chainage-km.json`, `merge-chainage-remaining.mjs`, crop README  
2. **paths** — `snapped-paths.json`, `manual-rails/`, backdrop, via·routes  
3. **docs** — 본 파일·LAUNCH·MAP-CHAINAGE 등  
4. **UI** — `GeographicRailMap` 등은 diff 확인 후 별도 커밋

---

*신규 기능·노선은 `OPENRAIL-K-MASTER-PROMPT.md` §5 워크플로.*