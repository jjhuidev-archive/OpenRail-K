# `lines.json` 런칭 검수 체크리스트 (2026.01.01-korail-map)

| routeId | ref↔node | validate | 스냅 | 시간표·노선도 | `verified` |
|---------|----------|----------|------|----------------|------------|
| conv-gyeongbu-main | ✓ 41역 | ✓ | ✓ ≤200m | ✓ 2026.11.1 | **true** |
| ktx-gyeongbu | META | ✓ | ✓ | META | true |
| conv-donghae-coast | ✓ 31역 | ✓ | ✓ ≤150m | ✓ 2026.11.1 | **true** |
| planned-gangneung-jejin | ✓ 2역 | ✓ | ✓ 58점 corridor | ✓ 2026.01.1 점선 | **true** |
| planned-nambu-inland | ✓ 7역 | ✓ | ✓ 152점 corridor | ✓ 2026.01.1 점선 | **true** |

**전역 오픈**: lines.json 5노선 **100% verified** — **5/5** (2026-12-04).

**reference 파일**: `data/reference/stops` **52/52**에 `verified` 표시 (2026-12-06, `npm run audit:reference-verified`). 이 표시는 stops↔nodeIds·이탈 ≤200m이다. 공식 노선도 역 전수와는 별개다.

**지도 궤적 (내부)**: `npm run report:path-quality` — **`>8 km: 0/52`** (2026-12-07). 역 목록과 궤적 잔여: [`docs/NEXT-WORK-PROMPT.md`](NEXT-WORK-PROMPT.md).

→ 다음 세션: **NEXT-WORK-PROMPT** 상단 블록을 복사한다. 역 순서를 맞춘 뒤에 그 노선만 스냅한다.