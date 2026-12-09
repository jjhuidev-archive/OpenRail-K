# 분할·compound 노선 — 정본 crop 검수

기준: `docs/reference/철도노선도(2026.1.1.).jpg` · machine-readable: `data/reference/split-route-crop-verify.json`

| 검수 | 의미 |
|------|------|
| `subsetVerified: true` | 해당 `routeId` 역·순서가 표 간선/지선의 **부분집합**임을 crop 또는 prior 검수로 확인 |
| `audit:reference-verified` | 기하 ≤200m (2026-12-09 **52/52**) |

## 요약 (2026-12-09)

- **split/compound** route **20**건 — crop 메타 **20/20** (`npm run audit:split-route-crops`)
- 예외 메모:
  - `conv-jungang-yeongju-andong`: **중앙선 영주~안동** (구 `conv-gyeongbuk`)
  - `conv-gyeongbuk`: 표 **경북선 김천~영주** 7역
  - `conv-seohae-hongseong`: 표 종점 **서화성** 명칭 — OpenRail **송산** 역은 동일 서해선 남부 축

## 명령

```bash
npm run audit:split-route-crops
npm run audit:branch-lines
npm run audit:route-line-mapping
```

참고: [`docs/OFFICIAL-LINE-MAPPING.md`](OFFICIAL-LINE-MAPPING.md)