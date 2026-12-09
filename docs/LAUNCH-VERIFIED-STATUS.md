# 런칭 게이트 `verified` 현황

기준: `data/reference/stops/*.json` **57노선** + 고속 META. **`npm run audit:reference-verified`** 로 stops↔nodeIds·역 이탈(≤200m)·스냅 품질 재검증.

| 구분 | verified | 비고 |
|------|----------|------|
| `lines.json` 런칭 5노선 | **5/5** | 전역 오픈 문구 게이트 (`launch-gate.ts`) |
| 전체 reference stops | **57/57** | 2026-12-10 강경·망우·호남지선·경북 역 좌표 정합 |

## 런칭 5노선 (lines.json)

| routeId | reference `verified` | 비고 |
|---------|----------------------|------|
| conv-gyeongbu-main | true | 41역·≤200m·OSM 소역 8곳 |
| ktx-gyeongbu | true | META 고속 |
| conv-donghae-coast | true | 동해 31역 |
| planned-gangneung-jejin | true | 2026 점선 강릉~제진 |
| planned-nambu-inland | true | 내부 남부내륙 7역 |

**전역 오픈**: lines.json **5/5 verified** — UI 문구 게이트 해제.

## 자동 검수 게이트 (57노선 공통)

1. `reference.stops[].stationId` === effective `nodeIds` (순서 포함)
2. 각 역–스냅 경로 최대 이탈 **≤200m**
3. 직선 의심·densify 대상 저스냅 제외

OSM 역 slug가 있는 노선은 게이트 통과 후에도 notes에 **예매·시각표 수동 대조** 권장.

`generate-reference-stops`가 META 외 **자동 verified: true** 부여하지 않도록 유지. 재생성 시 기존 `verified: true`는 파일에 남아 있으면 보존.