# 노선도 누적 km (map-chainage)

코레일 **2026.01.01** 노선도에 적힌 역별 **누적 km**를 UI에 쓰기 위한 데이터.

| 파일 | 용도 |
|------|------|
| `data/reference/map-chainage-km.json` | routeId → `byStationId` 누적 km |
| `src/lib/reference-chainage.ts` | 앱 조회 |
| `npm run audit:map-chainage` | chainage ↔ `reference/stops` · **구간(segments)별** 단조 증가 |
| `docs/reference/crop-map-chainage/` | 전사용 정본 crop 아카이브 |

## 보강 방법

1. 정본 `docs/reference/철도노선도(2026.1.1.).jpg` crop으로 역 옆 **파란**(재래) 또는 **적색**(고속) 숫자 전사
2. `map-chainage-km.json`에 역 `stationId` 키로 추가
3. `npm run audit:map-chainage` · `audit:launch` · 노선 패널 확인

## 커버리지 (런칭 5선 기준)

| routeId | 역 수 (stops) | chainage | 비고 |
|---------|---------------|----------|------|
| `conv-gyeongbu-main` | 41 | **41** | 서울 기점 전수 (inset+충청 crop) |
| `ktx-gyeongbu` | 10 | 10 | 전수 |
| `conv-donghae-coast` | 31 | **27** | 동해+영동 2구간; 삼척해변·추암 미표기 |
| `conv-gyeonggang-yeoju` | 10 | 10 | (런칭 외) |
| `conv-gyeongchun` | 21 | 20 | 상봉 보류 |
| `planned-gangneung-jejin` | 2 | 2 | 강릉 223.2 · 제진(건설) |
| `planned-nambu-inland` | 7 | 0 | 공사 점선 |

전체 **52** reference 노선 중 chainage 보유는 `npm run audit:map-chainage`의 `covered N`으로 확인.

## 복합 노선 주의

`segments[]`로 기점이 다른 구간을 나눈다. UI **Δ km**는 **같은 segment 안** 연속 역에만 노선도 Δ를 표시한다.