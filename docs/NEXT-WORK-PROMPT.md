# OpenRail-K 이후 작업 (에이전트용 프롬프트)

> `docs/OPENRAIL-K-MASTER-PROMPT.md`와 함께 사용. 기준일: **2026.12.08** (12-07 세션 종료 시점).

---

## 복사용 실행 지시 (내일 세션에 붙여넣기)

```
OpenRail-K 지도·데이터 마무리를 이어서 진행해줘. (2026-12-08 세션)

## 현황 (게이트)
- lines.json 5노선 verified **5/5** · reference/stops **52/52** (`npm run audit:reference-verified`)
- `npm run validate:network` OK (stations 421, routes 52)
- 지도 구간 max: **`>8 km: 0/52`** · **`>3 km: 31/52`** (`npm run report:path-quality`)
- `report:gaps` 정차역 이탈 상위: **srt-honam · pyeongtaek-jije ~135m** 만 남음 (50m 초과)
- **로컬 미커밋 대량** — snapped-paths, korea-rail-backdrop, manual-rails, scripts, stations. **커밋·push는 내가 요청할 때만.**

## 12-07 완료 요약 (재작업 금지·롤백 앵커 주의)
- **8 km 게이트**: 영천~안동, 원주~제천, KTX 울산 corridor, 목포/광양 tail, 호남 KTX/SRT bundang 등 → **0/52**
- **도구**: `npm run snap:replace-middle` · `snap:replace-suffix` · `snap:splice-corridor` · **`snap:splice-between`**
- **주요 max (상위)**: 경강(여주) **7.49** · 중앙/경의중앙 **6.10** · 호남 SRT **5.49** · 영동 **5.15** · KTX 동해 **4.21** · SRT/KTX 경부 **~4** · 경원남 **2.99**
- **동해 해안**: `conv-donghae-coast`에서 `extract:snap-segment` → spine geojson → `snap:splice-between` (영동 울진~정동진~강릉)
- **분당 직선 홉** (~127.104°, 37.30~37.37): KTX/SRT 호남 `gwangmyeong↔cheonan`, SRT 경부 `srt-suseo-dongtan-corridor` splice, 경원남 경부 spine splice
- **역 앵커**: 동두천·백마고지 path 투영; 수원 경부/수인/분당 **hwaseo↔suwon** 국소 스냅 (~18m); 평택지제는 SRT 경부 path 좌표 정합

## 내일 우선순위
1) **conv-gyeonggang-yeoju (7.49 km)** — nodeIds가 OSM slug 4개뿐. `build:corridor-rail`(실역 치환 후) 또는 분당 spine/centerline clip + splice/middle. 경원남·SRT 경부와 **동일 bundang 홉** 패턴.
2) **중앙 계열 (6.10 km)** — 이미 `wonju↔jecheon` middle 완료; 잔여 직선은 추가 국소 middle만 (`snap:merge-if-better` 금지: 전구간 재스냅 지름길).
3) **영동 ~5.15 km** — 정동진~강릉 spine 이후 미세 구간; 동해 spine 추가 clip 또는 decimate 재추출.
4) **srt-honam pyeongtaek-jije 135m** — SRT 호남 path 투영 vs OSM 타협 (경부 SRT와 노선별 좌표 분리 검토).
5) **P2 커밋 정리** — 사용자 요청 시: `snapped-paths.json` + `manual-rails/*.geojson` + backdrop 병합분 노선 단위 커밋.

## 금지·주의
- corridor 병합 후 **전구간 `snap:merge-legs`** → 호남서·광양선 등 **지름길·pts 급감** (middle/suffix/splice만).
- `snap-routes-to-rails` / middle **병렬 실행** → snapped-paths 덮어쓰기. **노선 단위 순차**.
- middle/suffix 실패 후 **SRT 경부 수서~동탄 splice**가 덮일 수 있음 → `npm run snap:splice-between -- srt-gyeongbu suseo dongtan srt-suseo-dongtan-corridor` 재적용.

## 고정 검증
npm run validate:network
npm run report:path-quality
npm run report:gaps

## 스냅 레시피 (요약)
# middle: npx tsx scripts/snap-replace-middle.mjs <route> <from> <to> '<pathIds>' '<s,w,n,e>'
# suffix: npx tsx scripts/snap-replace-suffix.mjs <route> <anchor> '<pathIds>' '<bbox>'
# spine:  npx tsx scripts/extract-snap-segment.mjs conv-donghae-coast uljin jeongdongjin spine-… 3
#         npm run merge:manual-rails
#         npm run snap:splice-between -- conv-yeongdong-full uljin jeongdongjin spine-donghae-uljin-jeongdongjin
# corridor tail: npm run build:corridor-rail  WAYPOINTS=… OUT_NAME=… npm run merge:manual-rails
# 상세: data/manual-rails/README.md

## 장기 (급하지 않음)
- 고흥(계획) placeholder · `docs/OFFICIAL-LINE-MAPPING.md` CSV · 경부 소역 OSM slug
- 직선 의심: conv-seohae-hongseong, planned-chuncheon-sokcho (fallback 정책)

참고: docs/LAUNCH-CHECKLIST.md, docs/LAUNCH-VERIFIED-STATUS.md
```

---

## 1. 런칭 게이트 (P0) — **완료 2026-12-04**

5/5 verified · LAUNCH-CHECKLIST · `launch-gate` UI/메타데이터 반영.

**지도 2차 게이트 (팀 내부)**: 구간 max **≤8 km** — **2026-12-07 달성 (0/52)**.

---

## 2. 데이터·지도 2차 (P1)

| 항목 | 내용 |
|------|------|
| ~~지도 >8 km~~ | **0/52** (12-07) |
| ~~conv-honam-west~~ | corridor middle only **~0.35 km** max |
| ~~목포·광양 gaps~~ | naju suffix · 광양선 spine+corridor (12-07) |
| ~~수원 ~81 m~~ | 경부/수인/분당 국소 middle **~18 m** (12-07) |
| ~~동두천·백마고지~~ | path 투영 (12-07) |
| **conv-gyeonggang-yeoju** | **7.49 km** · bundang 홉 · OSM stub nodeIds |
| **중앙·경의중앙·full** | **6.10 km** (wonju↔jecheon 완료) |
| **영동·full** | **5.15 km** (동해 spine splice) |
| **srt-honam · pyeongtaek-jije** | **~135 m** |
| **경부 소역 OSM slug** | 장기 |
| **공식 107선 매핑** | `docs/OFFICIAL-LINE-MAPPING.md` 초안 |

---

## 3. 인프라·저장소 (P2)

- **`korea-rail-backdrop.geojson`** + `data/manual-rails/*` — **미커밋** (~2.4만+ features). 커밋 시 용량·diff 주의.
- **신규 스크립트**: `snap-splice-corridor.mjs`, `snap-splice-between.mjs` (`package.json` 등록됨)
- ~~feature 브랜치 머지~~: `cursor/*-63b8` — stale 원격 삭제만 선택
- **`generate-reference-stops`** — `verified: true` 자동 부여 없는지 재확인

---

## 4. 검증 명령 (고정)

```bash
npm run validate:network
npm run report:path-quality
npm run report:gaps
npm run audit:reference-verified

npm run snap:merge-if-better    # 개선 시만 유지
npm run snap:replace-middle
npm run snap:replace-suffix
npm run snap:splice-between
npm run snap:splice-corridor
npm run extract:snap-segment
npm run build:corridor-rail
npm run merge:manual-rails

# 분할 스냅 (전구간 금지 노선 주의)
SNAP_ROUTES=<routeId> SNAP_PATH_IDS=id1,id2 SNAP_BBOX=south,west,north,east npx tsx scripts/snap-routes-to-rails.ts
```

---

## 5. 완료된 맥락 (재작업 금지)

- CONV-ROUTES-REVIEW P0~P3 표시 완료 노선
- 경부 41역·동해 31역 verified
- 서해 3분할·강릉~제진·남부내륙 corridor 스냅 정책
- 12-07: **manjong↔wonju middle 실패** — 원인 구간은 **원주↔제천** (`wonju↔jecheon`으로 해결)

---

## 6. 세션 메모 (2026-12-07 · 지도 마라톤)

- **스플라이스**: KTX 경부 `ulsan-gupo-busan-corridor`; SRT 경부 `srt-suseo-dongtan-corridor`; 영동 `spine-donghae-*`; 경원남 `spine-gyeongbu-yongsan-suwon` / `suwon-cheonan`.
- **광양선**: 전구간 bbox 스냅 **금지** → 호남 `gwangju↔jeonju` slice + `jeonju` suffix corridor + 접합.
- **KTX 호남** `gwangmyeong↔cheonan-asan` + `honam-ktx-bundang-clip`.
- **복구**: middle 병렬·단일 SNAP이 타 노선 개선을 덮을 수 있음 — 게이트 전 `report:path-quality` 재실행.

---

## 6b. 세션 메모 (2026-12-07 · reference·역)

- **reference verified 52/52** · 벌교·보성·고흥(계획) · conv-honam-branch 백드롭.

---

## 6c. 세션 메모 (2026-12-06)

- 순천·동두천·경주·수서·호남서·고흥 등 역 앵커 배치 (본문 6b 이전 턴 요약).

---

## 7. 세션 메모 (2026-12-04~05)

- 의성·논산·신경주·planned-chuncheon-sokcho fallback 등.

---

*이 파일만 갱신해도 다음 에이전트 세션 목표를 유지할 수 있음.*