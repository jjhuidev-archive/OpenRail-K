# `lines.json` 런칭 검수 체크리스트 (2026.01.01-korail-map)

각 노선: reference ↔ `nodeIds` 일치 · 스냅 정차 ≤200m(권장 ≤150m) · `validate:network` · **수동** 시간표/노선도 대조 후 `verified: true`.

| routeId | ref↔node | validate | 스냅 | 시간표·노선도 | `verified` |
|---------|----------|----------|------|----------------|------------|
| conv-gyeongbu-main | ✓ 33역 | ✓ | △ 33역 ≤150m (41역 미포함) | ☐ | false |
| ktx-gyeongbu | META | ✓ | ✓ | META | true |
| conv-donghae-coast | ✓ 31역 | ✓ | ✓ ≤150m | ☐ | false |
| planned-gangneung-jejin | ✓ 2역 | ✓ | ✓ 58점 corridor | ☐ | false |
| planned-nambu-inland | ✓ 7역 | ✓ | ✓ corridor 152점 | ☐ | false |

**다음 액션**: 경부 **41역 reference 확장** 또는 동해·경부 **2026.11.1 시간표** 대조 후 해당 `verified` 