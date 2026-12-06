# `lines.json` 런칭 검수 체크리스트 (2026.01.01-korail-map)

| routeId | ref↔node | validate | 스냅 | 시간표·노선도 | `verified` |
|---------|----------|----------|------|----------------|------------|
| conv-gyeongbu-main | ✓ 41역 | ✓ | ✓ ≤200m | ✓ 2026.11.1 | **true** |
| ktx-gyeongbu | META | ✓ | ✓ | META | true |
| conv-donghae-coast | ✓ 31역 | ✓ | ✓ ≤150m | ✓ 2026.11.1 | **true** |
| planned-gangneung-jejin | ✓ 2역 | ✓ | ✓ 58점 corridor | ✓ 2026.01.1 점선 | **true** |
| planned-nambu-inland | ✓ 7역 | ✓ | ✓ 152점 corridor | ✓ 2026.01.1 점선 | **true** |

**전역 오픈**: lines.json 5노선 **100% verified** — **5/5** (2026-12-04).

**reference 전체**: `data/reference/stops` **52/52 verified** (2026-12-06, `npm run audit:reference-verified`).

→ 다음 작업 프롬프트: [`docs/NEXT-WORK-PROMPT.md`](NEXT-WORK-PROMPT.md)