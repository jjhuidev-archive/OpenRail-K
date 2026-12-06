# 수동 철도 geometry (백드롭 보강)

OSM/Overpass 공백·단절 구간용. `public/data/korea-rail-backdrop.geojson`에 병합할 GeoJSON `FeatureCollection`을 둡니다.

## 경전 보성~고흥(계획)

- 현행 경전선은 **벌교·득량·보성** 축까지 VWorld centerline에 존재.
- **고흥(계획)** 역은 제5차 국가철도망(벌교~고흥~녹동) 후보이며, 기존 지선 선로 그래프와 **미연결**.
- `npm run fetch:honam-goheung-rails` — 2×2 타일 Overpass(실패 시 `--tile=N`).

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