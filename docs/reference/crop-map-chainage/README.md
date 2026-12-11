# map-chainage 정본 crop

`철도노선도(2026.1.1.).jpg`에서 `map-chainage-km.json` 전사용으로 잘라 둔 JPG.

| 파일 | 용도 |
|------|------|
| `gyeongbu-capital-inset-hires.jpg` | 수도권 inset — 서울·영등포·안양·수원 |
| `gyeongbu-cheonan-daejeon.jpg` | 충청~대전 경부 파란 km |
| `gyeongbu-daejeon-daegu.jpg` | 대전~동대구 |
| `gyeongbuk-gimcheon-yeongju.jpg` | 경북선 김천~영주 |
| `donghae-ulsan-pohang.jpg` | 동해선 울산~포항 |
| `donghae-pohang-uljin.jpg` | 포항~평해 |
| `donghae-samcheok-yeongdong.jpg` | 삼척~영동 동해~묵호 |
| `donghae-gangneung-tail.jpg` | 정동진~강릉 |
| `donghae-bukbu-jejin-v3.jpg` | 동해북부선 제진~강호 11.1 |
| `capital-inset-metro.jpg` | `crop-jungang/inset-metro` 복사본 |

호남선 `conv-honam`은 동부 **용산 기점**은 `gyeongbu-capital-inset-hires.jpg` 파란 km(서울 0−3.2), 서부 **대전조차장 기점**은 정본 좌하 표·철도거리표 호남선(304)과 동일(목포 252.5).

경의·중앙 ITX `conv-gyeongui-jungang` 중앙 구간은 `docs/reference/crop-jungang/jungang-mid.jpg` 등 파란 km = **청량리 0** (중앙선 203).

| `planned-nambu-inland-corridor.jpg` | 남부내륙 공사 점선(김천~거제) — **역 옆 누적 km 없음**, 종점 **174.6 km**만(정본 확인) |

**월정** km는 `crop-jungang/yangpyeong-wonju.jpg`·`jungang-mid.jpg`에도 **미표기**(ITX 분기). `map-chainage`는 삼산(79.2)~서원주(86.4) 보간 **82.5**.

`*_probe-*.jpg`는 좌표 탐색용 임시 파일(삭제 가능).