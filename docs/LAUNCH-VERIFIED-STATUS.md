# 런칭 게이트 `verified` 현황

기준: `data/reference/lines.json` 등록 노선 + 고속 META. **전역 오픈 문구**는 lines.json 노선 **100% verified** 후.

| routeId | lines.json | reference `verified` | 비고 |
|---------|------------|----------------------|------|
| conv-gyeongbu-main | ✓ | false | 33역 스냅 ≤150m, 41역 전수 검수 대기 |
| ktx-gyeongbu | ✓ | true | META 고속 |
| conv-donghae-coast | ✓ | false | 포항 지선 좌표·스냅 재검수 |
| planned-gangneung-jejin | ✓ | false | 연안 corridor path |
| planned-nambu-inland | ✓ | false | corridor 정렬·152점 (공식 km 검수 전) |

나머지 `conv-*`·planned-* reference는 기본 **false**. `generate-reference-stops`가 자동 `verified: true` 부여하지 않도록 유지.