# OpenRail-K 런칭 체크리스트

기준: `launchVersion` **2026.01.01-korail-map** · 정본 `docs/reference/철도노선도(2026.1.1.).jpg`

| 항목 | 상태 (NGII resnap · 2026-12-10) |
|------|------|
| `lines.json` 5노선 `verified` | OK (gaps 리포트 커버리지) |
| 전역 reference 57/57 | **18 route 미달** — 아래 audit 참고 |
| `validate:network` | OK |
| `report:path-quality` (>3/>8 km) | **7/57** · >8 km 0/57 |
| `report:gaps` (50m) | **1건** (`conv-yeongdong` andong ~2.6 km) |
| `audit:reference-verified` | **39/57** |
| 코레일 표↔route 매핑 문서 | OK — `OFFICIAL-LINE-MAPPING.md` |
| 분할 노선 crop 검수 | OK — `SPLIT-ROUTE-CROP-VERIFY.md` |
| `npm run audit:launch` | 전체 게이트 |
| Phase B UX | 범례·수도권 버튼·노선 카드 km |

**운영**: [`docs/NEXT-WORK-PROMPT.md`](NEXT-WORK-PROMPT.md)