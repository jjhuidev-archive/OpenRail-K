# 수동 철도 geometry (백드롭 보강)

OSM/Overpass 공백·단절 구간용. `public/data/korea-rail-backdrop.geojson`에 병합할 GeoJSON `FeatureCollection`을 둡니다.

## 경전 보성~고흥(계획)

- 현행 경전선은 **벌교·득량·보성** 축까지 VWorld centerline에 존재.
- **고흥(계획)** 역은 제5차 국가철도망(벌교~고흥~녹동) 후보이며, 기존 지선 선로 그래프와 **미연결**.
- `npm run fetch:honam-goheung-rails` — 2×2 타일 Overpass(실패 시 `--tile=N`).
- `spine-seohae-coast-corridor.geojson` · `spine-chuncheon-sokcho-corridor.geojson` — 계획선 corridor (`STEP_KM=0.25`, via 4점 · `snap-splice-corridor` 대상, 2026-12-11).

Overpass 불가 시:

```bash
BBOX=34.55,127.05,34.88,127.75 OUT_NAME=honam-gyeongjeon-clip npm run extract:centerline-bbox
ROUTE_ID=conv-honam-branch SNAP_DECIMATE_STEP=8 npm run extract:snap-manual-rails
node scripts/merge-manual-rails.mjs --replace-manual
```

재스냅:

```bash
SNAP_ROUTES=conv-honam-branch SNAP_BBOX=34.55,127.14,34.85,127.75 \
  npx tsx scripts/snap-routes-to-rails.ts
```

고흥(계획) 실측 선로는 `honam-goheung-branch.geojson` 등으로 추가 후 `merge:manual-rails --replace-manual`.

## 지도 직선 구간 보강 (VWorld clip)

`npm run extract:centerline-bbox`로 bbox 잘라 `*.geojson` 추가 후 `npm run merge:manual-rails`. 12-07 예:

| 파일 | 용도 |
|------|------|
| `naju-gwangju-clip` · `jeonju-guryegu-clip` | 광양선 전라 축 |
| `honam-west-clip` | 익산~고창 |
| `yeongdong-andong-clip` | 영동 내륙 |
| `jungang-wonju-clip` | 경의중앙·중앙 원주~제천 |
| `donghae-uljin-clip` | 동해(KTX) 해안 |
| `gyeongbuk-gimcheon-jeomchon-clip` · `gyeongbuk-jeomchon-yeongju-clip` | 경북선(김천~영주) |
| `spine-samcheok-branch` · `samcheok-branch-clip` | 삼척선 |
| `honam-goheung-refresh` | 경전 보성~고흥(계획) 국소 centerline |
| `jeongseon-clip` · `jeongseon-spine` | 정선선 |

병합 후 `snap:merge-if-better` / `snap:replace-suffix`로 해당 노선만 재스냅.

호남 본선 스냅에서 구간 추출 (광양 전라 축 등):

```bash
npx tsx scripts/extract-snap-segment.mjs conv-honam gwangju jeonju spine-honam-gwangju-jeonju 3
npm run merge:manual-rails
npm run snap:replace-middle -- conv-gwangyang gwangju jeonju 'gwangju,naju,jeonju' '34.90,126.65,35.30,127.55'
```

**corridor spine** (`npm run build:corridor-rail`)는 `merge:manual-rails` 후 **전구간 재스냅** 시 지름길로 빨려들 수 있음 → **호남서 예시** (middle만):

```bash
WAYPOINTS=gimje,via-gimje-buan-rail,buan OUT_NAME=honam-gimje-buan-corridor npm run build:corridor-rail
WAYPOINTS=buan,via-buan-gochang-rail,gochang OUT_NAME=honam-buan-gochang-corridor npm run build:corridor-rail
npm run merge:manual-rails
npm run snap:replace-middle -- conv-honam-west iksan gimje 'iksan,jeongeup,gimje' '35.85,126.85,36.05,127.05'
npm run snap:replace-middle -- conv-honam-west gimje buan 'gimje,via-gimje-buan-rail,buan' '35.58,126.66,35.70,126.94'
npm run snap:replace-middle -- conv-honam-west buan gochang 'buan,via-buan-gochang-rail,gochang' '35.40,126.68,35.68,126.82'
```

**영동(동대구~강릉)** 안동~흥해 직선:

```bash
WAYPOINTS=andong,pohang-yeongil,pohang-heunghae OUT_NAME=yeongdong-andong-pohang-corridor STEP_KM=0.25 npm run build:corridor-rail
npm run extract:centerline-bbox   # BBOX=36.00,128.60,36.55,129.45 OUT_NAME=andong-pohang-centerline
npm run merge:manual-rails
npm run snap:replace-middle -- conv-yeongdong-full andong pohang-heunghae 'andong,pohang-yeongil,pohang-heunghae' '36.00,128.60,36.55,129.45'
npm run snap:replace-suffix -- conv-yeongdong-full pohang 'pohang,pohang-heunghae,yeongdeok,imwon,uljin,gangneung' '35.95,129.00,37.80,129.50'
```

**경부 KTX 울산~부산** (역 앵커가 경로에서 5km+ 벗어나 `replace-middle` 불가 시):

```bash
WAYPOINTS=ulsan,gupo,busan OUT_NAME=ulsan-gupo-busan-corridor STEP_KM=0.2 npm run build:corridor-rail
npm run merge:manual-rails
npm run snap:splice-corridor -- ktx-gyeongbu ulsan ulsan-gupo-busan-corridor
# (앵커~경로 끝 교체, join gap ≤2km 가드)
```

**동해 해안 spine** (`conv-donghae-coast`에서 추출 → `merge:manual-rails`):

```bash
npx tsx scripts/extract-snap-segment.mjs conv-donghae-coast uljin jeongdongjin spine-donghae-uljin-jeongdongjin 3
npm run snap:splice-between -- conv-yeongdong-full uljin jeongdongjin spine-donghae-uljin-jeongdongjin
```