# `lines.json` 런칭 검수 체크리스트 (2026.01.01-korail-map)

| routeId | ref↔node | validate | 스냅 | 시간표·노선도 | `verified` |
|---------|----------|----------|------|----------------|------------|
| conv-gyeongbu-main | ✓ 41역 | ✓ | ✓ ≤200m | ✓ 2026.11.1 | **true** |
| ktx-gyeongbu | META | ✓ | ✓ | META | true |
| conv-donghae-coast | ✓ 31역 | ✓ | ✓ ≤150m | ✓ 2026.11.1 | **true** |
| planned-gangneung-jejin | ✓ 2역 | ✓ | ✓ corridor | ☐ | false |
| planned-nambu-inland | ✓ 7역 | ✓ | ✓ corridor | ☐ | false |

**전역 오픈**: lines.json 5노선 **100% verified** — 현재 **3/5** (KTX·경부·동해). planned 2노선 남음.

→ 다음 작업 프롬프트: [`docs/NEXT-WORK-PROMPT.md`](NEXT-WORK-PROMPT.md)