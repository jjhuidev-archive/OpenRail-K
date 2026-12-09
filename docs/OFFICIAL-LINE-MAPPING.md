# OpenRail-K 노선 ↔ 코레일 공식 노선도 매핑 (§7.2)

OpenRail-K **52 `routeId`** 는 지도·스냅·reference 단위 묶음이다. 코레일 **2026.01.01** 종합 노선도(약 **107** 선번호)와 **1:1이 아니다**.

정본: `docs/reference/철도노선도(2026.1.1.).jpg` (2757×3938). 최종 화면의 역명·선로는 이 지도와 같아야 한다. 개략도의 꺾인 배치를 복제하지 않고, 같은 역과 같은 구간을 지리 선로로 그린다.

## 원칙

| OpenRail-K | 공식도 |
|------------|--------|
| `conv-*` / `ktx-*` / `planned-*` | 시간표·노선도상 **운행 축** 또는 **런칭 lines.json** 등록분 |
| `nodeIds` | 공식 노선도에 **적힌 역** (가상·OSM slug 제외). 열차별 생략은 이후 시간표 |
| `pathIds` / 스냅 | **지리 궤적** (본선·지선·분할 스냅) |

## 런칭 `lines.json` (5)

| lines.json id | OpenRail-K | 공식도 메모 |
|---------------|------------|-------------|
| conv-gyeongbu-main | 경부선 본선 41역 | 일반열차 경부 하행 |
| ktx-gyeongbu | 경부고속 META | KTX·SRT 고속 축 (일반 경부 path 분리) |
| conv-donghae-coast | 동해선 31역 | 영동·태백 연장 포함 묶음 |
| planned-gangneung-jejin | 강릉~제진 건설 | 점선·corridor |
| planned-nambu-inland | 남부내륙철도 공사 | 점선·corridor |

## 분할·병합 예 (작업 시 표 확장)

| routeId | 공식 선명/구간 | 비고 |
|---------|----------------|------|
| conv-honam-branch | 경전선 순천~보성송정 | 벌교 경유 지형 축; 고흥(계획) 미포함 |
| conv-honam-west | 호남 서해 지선 익산~고창 | 본선 `conv-honam`과 분리 |
| conv-seohae-daegok-wonsi / wonsi-ilsan / hongseong | 서해선 3분할 | OSM·via 분기 |
| conv-gyeongwon-south | 경원선(용산) | 용산~평택지제, 영등포·화서 |
| conv-gyeongwon-north | 경원선(청량리) | 청량리~백마고지 7역 |
| conv-yeongdong / conv-yeongdong-full | 영동선 분할 표현 | |
| conv-jungang-full | 중앙선 (왕십리~단양) | 2026-12-08 28역·태백선 제외 |
| conv-gyeongbu-main | 경부선 본선 41역 | 소역 OSM slug → 안정 id |
| conv-gyeongbuk | 경북선 (김천~영주) | 10역 정차 ● (2026-12-09 교정) |
| conv-jungang-yeongju-andong | 중앙선 (영주~안동) | 2역 — 구 routeId `conv-gyeongbuk` |
| conv-samcheok | 삼척선 | 삼척~삼척해변 2역 |
| conv-jeongseon | 정선선 | 백룡가지~아우라지 5역 |
| conv-gyeonggang-yeoju | 경강선 (판교~여주) | 10역(세종대왕릉 포함, 2026-12-09) |
| conv-honam | 호남선 (용산~목포) | 35역 전수 (2026-12-09) |
| conv-yeongdong / conv-yeongdong-full | 영동선 (동대구~강릉) | 32역, 동해 해안 축 (2026-12-09) |
| conv-gyeongchun | 경춘선 (망우~춘천) | 21역, 망우·상봉·신내 OSM Korail (2026-12-09) |
| conv-gyeongui-jungang | 경의선·중앙선 ITX | 문산~단양, 태백선 제외 |
| conv-jungang | 중앙선 ITX 앵커 | 청량리~단양, 태백선 제외 |
| conv-gyeongui-north | 경의선(문산) | 문산~서울, 임진강~행신 중간역(파주~능곡) |
| conv-jeolla | 전라선 | 전주~순천(중앙) 임실·남원·곡성·구례구 |
| conv-gyeonggang-wonju | 강릉선 | 원주~강릉 6역 |
| conv-jungbu-naeryuk | 중부내륙선 | 부발~문경, 가남·증평 안정 id |
| conv-janghang | 장항선 | 서천·군산 안정 id |

## 정본 표(107노선) — `주요노선 구간·거리`

기계 판독 원본: `data/reference/korail-map-line-table-2026.json` (정본 이미지 좌측 표 crop, 2026-12-09).

| 구분 | 행 수 | km |
|------|------:|---:|
| 고속·간선 명시 행 | 27 | 약 3,816 (중복 1.8km 포함) |
| 기타 지선 | 81 | 659.7 |
| **계** | **107** | **4,475.8** |

OpenRail **52 `routeId`** 는 위 표 행과 **1:1이 아니다** — `data/reference/route-official-line-map.json` 에 `primary` / `split` / `overlay` / `compound` / `branch` / `planned` 로 연결.

| 명령 | 용도 |
|------|------|
| `npm run generate:route-line-mapping` | `route-line-mapping.csv` (52행 + mapRelation·표 행#) |
| `npm run audit:route-line-mapping` | 52 route ↔ 매핑 JSON 정합 |
| `npm run audit:branch-lines` | 81지선 메타 · OpenRail 지선 route |
| `npm run audit:split-route-crops` | split/compound crop 검수 |

## 81지선 (`기타 81개 지선 659.7km`)

- 카탈로그: `data/reference/korail-map-branch-lines-2026.json`
- OpenRail이 다루는 여객·지도 지선 **16 branch 엔트리** (화물·기지·삼각 **65+** 는 레이어 미포함이 정상)
- `route-line-mapping.csv` 의 `branchLineKey` 로 연결

## 분할 노선 crop

- [`docs/SPLIT-ROUTE-CROP-VERIFY.md`](SPLIT-ROUTE-CROP-VERIFY.md)
- `data/reference/split-route-crop-verify.json`

## TODO

- [x] `routeId` 대조표 — `route-line-mapping.csv`
- [x] 정본 표 간선 27행 + 107 합계 — `korail-map-line-table-2026.json`
- [x] 52 routeId ↔ 표 행 — `route-official-line-map.json`
- [x] 81지선 — OpenRail 보유분 명명·`branchLineKey` (`korail-map-branch-lines-2026.json`)
- [x] split/compound crop 검수 메타 — `split-route-crop-verify.json`
- [ ] 미등록 공식 선 추가 시 `planned-*` 또는 삭제·병합 이슈로만

참고: `data/reference/lines.json`, `docs/LAUNCH-CHECKLIST.md`, `docs/CONV-ROUTES-REVIEW.md`