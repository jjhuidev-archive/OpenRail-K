# 노선도 누적 km (map-chainage)

코레일 **2026.01.01** 노선도에 적힌 역별 **누적 km**를 UI에 쓰기 위한 데이터.

| 파일 | 용도 |
|------|------|
| `data/reference/map-chainage-km.json` | routeId → `byStationId` 누적 km |
| `src/lib/reference-chainage.ts` | 앱 조회 |
| `npm run audit:map-chainage` | chainage ↔ `reference/stops` 정합 · 정차 순 **단조 증가** |

## 보강 방법

1. 정본 `docs/reference/철도노선도(2026.1.1.).jpg` crop으로 역 옆 **파란**(재래) 또는 **적색**(고속) 숫자 전사
2. `map-chainage-km.json`에 역 `stationId` 키로 추가
3. `npm run audit:map-chainage` · `audit:launch` · 노선 패널 확인

## 커버리지 (런칭 5선 기준)

| routeId | 역 수 (stops) | chainage | 비고 |
|---------|---------------|----------|------|
| `conv-gyeongbu-main` | 41 | 29 | 서울·대전~부산; 수도권 소역 미입력 |
| `ktx-gyeongbu` | 10 | 10 | 전수 |
| `conv-donghae-coast` | 31 | 22 | 부산진 기점 해안; 경주·영동 꼬리 미입력 |
| `conv-gyeonggang-yeoju` | 10 | 10 | (런칭 외) |
| `conv-gyeongchun` | 21 | 20 | 상봉 보류 |
| `planned-gangneung-jejin` | 2 | 0 | 점선·전사 보류 |
| `planned-nambu-inland` | 7 | 0 | 공사 점선 |

전체 **52** reference 노선 중 chainage 보유는 `npm run audit:map-chainage`의 `covered N`으로 확인.

## 복합 노선 주의

동일 `routeId` 안에서 **기점이 바뀌는** 구간(동해선→삼척선→영동선 등)은 한 번에 단조 증가가 안 될 수 있다. 구간별로 나눠 넣거나, 전환 구간 역은 생략한다.