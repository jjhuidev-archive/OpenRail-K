# OpenRail-K 노선 ↔ 코레일 공식 노선도 매핑 (§7.2)

OpenRail-K **52 `routeId`** 는 지도·스냅·reference 단위 묶음이다. 코레일 **2026.01.01** 종합 노선도(약 **107** 선번호)와 **1:1이 아니다**.

## 원칙

| OpenRail-K | 공식도 |
|------------|--------|
| `conv-*` / `ktx-*` / `planned-*` | 시간표·노선도상 **운행 축** 또는 **런칭 lines.json** 등록분 |
| `nodeIds` | 예매·시각표 **정차역** (가상·OSM slug 제외 정책) |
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
| conv-gyeongwon-south / north | 경원선 용산·청량리 축 | phase9 stub |
| conv-yeongdong / conv-yeongdong-full | 영동선 분할 표현 | |

## TODO

- [ ] 2026.01.01 PDF 선번호 전수와 `routeId` 대조표 (CSV)
- [ ] 미등록 공식 선은 `planned-*` 또는 삭제·병합 이슈로만 추가

참고: `data/reference/lines.json`, `docs/LAUNCH-CHECKLIST.md`, `docs/CONV-ROUTES-REVIEW.md`