# 런칭 게이트 `verified` 현황

기준: `data/reference/lines.json` 등록 노선 + 고속 META. **전역 오픈 문구**는 lines.json 노선 **100% verified** 후.

| routeId | lines.json | reference `verified` | 비고 |
|---------|------------|----------------------|------|
| conv-gyeongbu-main | ✓ | **true** | 41역·스냅 ≤200m 검수 완료 |
| ktx-gyeongbu | ✓ | true | META 고속 |
| conv-donghae-coast | ✓ | **true** | 31역 스냅·reference 검수 완료 |
| planned-gangneung-jejin | ✓ | **true** | 2026 점선 강릉~제진·58점·0m |
| planned-nambu-inland | ✓ | **true** | 7역 공식 순서·152점·0m |

**전역 오픈**: **5/5 verified** (2026-12-04) — `src/lib/launch-gate.ts` · UI 문구 게이트 해제.

나머지 `conv-*`·planned-* reference는 기본 **false**. `generate-reference-stops`가 자동 `verified: true` 부여하지 않도록 유지.