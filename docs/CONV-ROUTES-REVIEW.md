# 가상·혼선 `conv-*` 리뷰 백로그

`npm run report:gaps` 기준 (2026-12-03). **노선당 1 PR**로 삭제·재작성.

| 우선 | routeId | 증상 | 권장 조치 |
|------|---------|------|-----------|
| P0 | ~~conv-tongyeong~~ | 37 km 역 이탈, 가상 진주–순천–통영 | **완료** → `planned-nambu-inland` |
| P1 | conv-gyeongbuk | 영주·봉화 등 수만 m 이탈 | 영동선·중앙선 역순 대조 후 pathIds/via 재작성 |
| P1 | conv-yeongdong / conv-yeongdong-full | 영주 32 km 이탈, 중복 루트 | 하나로 통합 또는 역할 분리 문서화 |
| P2 | conv-namwon | 함양·거창 20–29 km | 전북남부 지선 공식도 대조 |
| P2 | conv-gyeongnam-daegu | 거창·하동(상주) 이탈 | 대구남부 가상 루트 폐기 또는 재정의 |
| P2 | conv-goesan / conv-daegaya | 괴산·보은·의성 이탈 | 충북 내륙 단선 정정 |
| P2 | conv-honam-branch / conv-honam-west | 고흥·부안 이탈 | 호남 지선 분리 유지 |
| P3 | conv-janghang | 홍성 14 km | 장항선 해안 스냅 |
| P3 | conv-seohae-* | 서해 직선 (별도 이슈) | bbox OSM·via 보강 |

신규 `conv-*` 추가 시 `data/reference/stops` + `lines.json` 등록 전 **운행/예매 역 존재** 검증 필수.