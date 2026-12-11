# 노선도 누적 km (map-chainage)

코레일 **2026.01.01** 노선도에 적힌 역별 **누적 km**를 UI에 쓰기 위한 데이터.

| 파일 | 용도 |
|------|------|
| `data/reference/map-chainage-km.json` | routeId → `byStationId` 누적 km |
| `src/lib/reference-chainage.ts` | 앱 조회 |
| `npm run audit:map-chainage` | chainage ↔ `reference/stops` · **구간(segments)별** 단조 증가 |
| `docs/reference/crop-map-chainage/` | 전사용 정본 crop 아카이브 |
| `scripts/merge-chainage-remaining.mjs` | 일괄 보강 스크립트(재실행 시 37 route 덮어씀) |

## 보강 방법

1. 정본 `docs/reference/철도노선도(2026.1.1.).jpg` crop으로 역 옆 **파란**(재래) 또는 **적색**(고속) 숫자 전사
2. `map-chainage-km.json`에 역 `stationId` 키로 추가
3. `npm run audit:map-chainage` · `audit:launch` · 노선 패널 확인

지도 **수도권** 버튼은 `CAPITAL_INSET_BOUNDS`로 crop `capital-inset-metro.jpg` 영역과 맞춘 뷰이다.

## 커버리지

- **57 / 57** reference 노선에 `map-chainage-km.json` 엔트리 (`npm run audit:map-chainage`의 `covered 57`)
- 역 단위: 대부분 노선 **정차 역 전수** · 아래 예외 참고

| 예외 | 비고 |
|------|------|
| **월정** | crop·철도거리표(203) 미등록 → **삼산(79.2)~서원주(86.4) 보간 82.5 km** (`crop-jungang/yangpyeong-wonju.jpg`) |
| **남부내륙** | 점선 구간 **선형 보간**(김천~거제 174.6) |
| **춘천~속초(건설)** | 표 미공시 · **78 km 추정** |
| **보성지선 고흥(계획)** | 순천~보성송정=표 환산 · **고흥 55 km 추정** |
| 복합·지선 | `segments[]` 다기점·기점 전환(대경 동대구, 영동 서단 등) |

런칭 5선·고속·주요 ITX는 정본 crop·철도거리표 우선. 일부 지선·복합 노선은 표 환산·보간이 포함되어 있으며 `notes` 필드에 표기한다.

## 복합 노선 주의

`segments[]`로 기점이 다른 구간을 나눈다. UI **Δ km**는 **같은 segment 안** 연속 역에만 노선도 Δ를 표시한다.