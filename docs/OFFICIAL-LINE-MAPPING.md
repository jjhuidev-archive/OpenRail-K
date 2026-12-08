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
| conv-gyeonggang-yeoju | 경강선 (판교~여주) | 세종대왕릉 좌표 보류 |
| conv-gyeongchun | 경춘선 (망우~춘천) | 망우·상봉·신내 좌표 보류, 갈매~ |
| conv-gyeongui-jungang | 경의선·중앙선 ITX | 문산~단양, 태백선 제외 |
| conv-jungang | 중앙선 ITX 앵커 | 청량리~단양, 태백선 제외 |
| conv-gyeongui-north | 경의선(문산) | 문산~서울, 임진강~행신 중간역(파주~능곡) |
| conv-jeolla | 전라선 | 전주~순천(중앙) 임실·남원·곡성·구례구 |
| conv-gyeonggang-wonju | 강릉선 | 원주~강릉 6역 |
| conv-jungbu-naeryuk | 중부내륙선 | 부발~문경, 가남·증평 안정 id |
| conv-janghang | 장항선 | 서천·군산 안정 id |

## TODO

- [ ] 2026.01.01 PDF 선번호 전수와 `routeId` 대조표 (CSV)
- [ ] 미등록 공식 선은 `planned-*` 또는 삭제·병합 이슈로만 추가

참고: `data/reference/lines.json`, `docs/LAUNCH-CHECKLIST.md`, `docs/CONV-ROUTES-REVIEW.md`