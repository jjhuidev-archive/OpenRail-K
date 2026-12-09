# 노선도 누적 km (map-chainage)

코레일 **2026.01.01** 노선도에 적힌 역별 **누적 km**를 UI에 쓰기 위한 데이터.

| 파일 | 용도 |
|------|------|
| `data/reference/map-chainage-km.json` | routeId → `byStationId` 누적 km |
| `src/lib/reference-chainage.ts` | 앱 조회 |
| `npm run audit:map-chainage` | chainage ↔ `reference/stops` stationId 정합 |

## 보강 방법

1. 정본 `docs/reference/철도노선도(2026.1.1.).jpg` crop으로 역 옆 숫자 전사
2. `map-chainage-km.json`에 역 `stationId` 키로 추가 (단조 증가 확인)
3. `npm run audit:map-chainage` · 노선 패널에서 확인

**현재**: `conv-gyeonggang-yeoju` 10역 전수. 나머지 노선은 점진 보강.