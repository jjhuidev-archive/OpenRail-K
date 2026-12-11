# 가상·혼선 `conv-*` 리뷰 백로그

`npm run report:gaps` 기준 (2026-12-03). **노선당 1 PR**로 삭제·재작성.

| 우선 | routeId | 증상 | 권장 조치 |
|------|---------|------|-----------|
| P0 | ~~conv-tongyeong~~ | 37 km 역 이탈, 가상 진주–순천–통영 | **완료** → `planned-nambu-inland` |
| P1 | ~~conv-gyeongbuk~~ | 김천·약목·봉화 혼입 | **완료** — 영주~안동(중앙)만 |
| P1 | ~~conv-yeongdong / conv-yeongdong-full~~ | 영주 32 km 이탈 | **완료** — 영주 제거, 영동 축 |
| P2 | ~~conv-namwon~~ | 함양·거창 혼입 | **완료** — 전라선 전주~곡성 |
| P2 | ~~conv-gyeongnam-daegu~~ | 동대구–거창 가상 | **삭제** |
| P2 | ~~conv-goesan~~ | 제천–괴산–영동–청주 가상 | **삭제** (conv-chungbuk 사용) |
| P2 | ~~conv-daegaya~~ | 김천·문경 혼입 | **완료** — 상주~의성~동대구 |
| P2 | ~~conv-honam-west~~ | 부안·고창 | **완료** — 익산~고창 스냅(12-06) |
| P2 | conv-honam-branch | 고흥(계획) | **부분 완료** — 순천~보성송정 스냅·chord 보강; `honam-boseong-goheung` corridor·고흥 clip; **km 55 추정** |
| P2 | ~~conv-honam-west~~ | 부안·고창 | **완료** — 익산~고창 스냅(12-06) |
| P3 | ~~conv-janghang~~ | 홍성 14 km | **완료** — 예산~홍성 via-seohae-hongseong |
| P3 | ~~conv-seohae-*~~ | 서해 선로 단절·장거리 우회 | **완료** — OSM 남부 bbox, 대곡·대화 slug, via |

신규 `conv-*` 추가 시 `data/reference/stops` + `lines.json` 등록 전 **운행/예매 역 존재** 검증 필수.