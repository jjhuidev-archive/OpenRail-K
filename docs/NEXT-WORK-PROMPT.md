# OpenRail-K 이후 작업 (에이전트용 프롬프트)

> `docs/OPENRAIL-K-MASTER-PROMPT.md`와 함께 사용. 기준일: **2026.12.08**.
>
> 12-08 수정: 최종 결과는 코레일 「철도노선도」 2026.01.01과 **같은 역명·같은 선로**다. 정본은 `docs/reference/철도노선도(2026.1.1.).jpg` (2757×3938). `verified 52/52`는 그 기준이 아니다. 출발/도착·시간표는 그 다음이고, 이번 범위가 아니다.

---

## 복사용 실행 지시 (다음 세션에 붙여넣기)

```
OpenRail-K를 이어서 진행해줘. (2026-12-08 프롬프트)

목표: 최종 지도의 역명과 선로가 docs/reference/철도노선도(2026.1.1.).jpg (2757×3938, 코레일 철도노선도 2026.01.01)와 같아야 한다.
같은 역이 같은 선 위에 있고, 그 선은 노선도에 있는 구간(고속 적색, 일반, 전철, 단선·복선, 점선 공사·계획)을 지리 좌표로 그린다.
수도권 점선 inset과 하단 확대에만 있는 역도 역명 정본이다. inset의 꺾인 도형 배치는 복제하지 않는다.
지하철 전국은 제외. 한 세션에 한 routeId. 커밋·push는 내가 요청할 때만.

마스터: docs/OPENRAIL-K-MASTER-PROMPT.md
이 파일의 스냅 금지·레시피를 그대로 따른다.

## 두 가지를 구분한다

궤적 게이트 (달성, 유지):
- lines.json 5/5 · reference 파일 52개에 verified 표시
- validate:network OK (stations 421, routes 52)
- 구간 max >8 km: 0/52 · >3 km: 31/52
- 정차역 이탈 50m 초과: srt-honam pyeongtaek-jije ~135m
- 로컬 미커밋 대량 (snapped-paths, backdrop, manual-rails, scripts, stations)

역 게이트 (미완, 이번 우선):
- verified 52/52 = stops↔nodeIds 일치 + 선에서 200m 이내. 공식도·시간표 대조가 아니다.
- 52개 중 24개 source가 nodeIds 자동 생성. 메모에 "예매·시각표 미대조"가 남아 있다.
- 노선 정차 357칸, 서로 다른 역 209개. OSM 역 풀 479개는 노선에 거의 안 붙어 있다 (densify 기본 꺼짐).
- 정차 8개 미만 38/52, 15개 미만 50/52. 촘촘한 목록은 경부 일반 41역, 동해 31역뿐.
- osm-* 정차 24칸. 경강(여주) 4역은 전부 osm 숫자 id.
- 공식 107선 ↔ routeId 52묶음. docs/OFFICIAL-LINE-MAPPING.md CSV는 아직 없다.
- 정본 이미지: docs/reference/철도노선도(2026.1.1.).jpg (2757×3938). 구간을 crop하면 역명·km·선 종류가 읽힌다. 저해상도 korail-railmap-2026-01-01.jpg 는 쓰지 않는다. 글자가 겹쳐 한 자가 불명확한 역만 보류하고, 나머지 역명은 이 이미지에서 옮긴다.

## 작업 순서

트랙 A(역 목록)를 한 노선 끝낸 뒤에만, 그 노선 트랙 B(궤적)를 한다.
틀린 순서로 스냅하면 선이 그 순서를 따라 고정된다.

### 트랙 A — 역 목록 (우선)

지도에 찍는 nodeIds = 정본 노선도에서 그 선에 적힌 역 전체(이름·순서).
노선도에 없는 역은 넣지 않는다. 노선도에 있는 역이 빠지면 그 노선은 미완이다.
고속 적색 구간은 ktx-* / srt-* path로 그린다. 일반선 역 전부를 고속 nodeIds에 섞지 않는다.
같은 역을 일부 열차만 건너뛰는 것은 이후 ServicePattern이다. path를 패턴마다 복제하지 않는다.
점선(공사·계획)은 planned-* 와 routeStatus로만 표시한다.

한 노선 절차:
1. 정본 이미지에서 그 노선 구간을 crop해 역명·순서·선 종류를 읽는다. data/reference/stops/{routeId}.json 과 nodeIds를 같이 읽는다.
2. source는 "철도노선도(2026.1.1.).jpg"로 적는다. crop에서 읽힌 역을 추가·삭제한다. 한 글자가 불명확한 역만 빼고, 그 이름을 보고에 적는다.
3. 읽은 순서대로 reference stops와 nodeIds를 고친다. 가상 역 금지. 노선도에 없는 역은 넣지 않는다.
4. osm-* 는 기존 역의 안정 id로 바꾼다. 좌표는 기존 MapNode 또는 src/data/generated/korail-stations.json에 있는 값만 쓴다. 좌표를 만들지 않는다.
5. 코레일 역코드는 이 노선도에 없다. 추측하지 않는다. korailCode는 비운다.
6. verified: true 는 그 구간 역명을 이미지에서 읽어 이름·순서가 맞은 뒤에만. npm run audit:reference-verified -- --apply 로 올리지 않는다.
7. 그 노선만 validate:network. 정본 대비 추가·삭제·순서 변경, 그리고 아직 안 읽힌 구간을 보고한다.

이미지와 이미 어긋난 것 (먼저):
1) conv-jungang-full — 지금 순서가 한 방향이 아님(청량리 다음 구리, 그 다음 왕십리, 양평 다음 양원, 끝 태백). 정본 crop의 중앙선 역명·순서로 다시 쓴다. 태백선 역은 중앙선에 넣지 않는다.
2) conv-gyeonggang-yeoju — osm-* 4개를 치우고, 정본 경강선(판교~여주)에 적힌 역으로 바꾼다.
3) conv-gyeongchun — 청량리·가평·춘천만 있는 목록을, 정본 경춘선에 적힌 역 전체로 바꾼다.

이어서 한 노선씩:
- conv-gyeongui-jungang (12역, 자동 생성)
- 경부 일반의 osm slug 소역 8곳과, 정본에만 있는 중간역
- OFFICIAL-LINE-MAPPING.md에 그 routeId가 정본의 어느 선인지 한 줄 추가

### 트랙 B — 궤적 (그 노선 역 순서가 맞은 뒤)

12-07에 고친 8km 구간은 롤백하지 않는다. 전구간 재스냅 금지.

남은 긴 직선 (역 목록 작업과 같은 노선일 때만):
1) conv-gyeonggang-yeoju 7.49 km — 안정 id로 바꾼 뒤. bundang 홉. 경원남·SRT 경부와 같은 spine/clip + splice/middle.
2) 중앙 계열 6.10 km — wonju↔jecheon middle은 유지. 추가 국소 middle만. snap:merge-if-better 금지.
3) 영동 ~5.15 km — 정동진~강릉 spine 이후 미세 구간.
4) srt-honam pyeongtaek-jije ~135m — 호남 SRT path 투영. 경부 SRT 좌표와 섞지 않는다.

## 시간표·출발/도착 (구현하지 않음)

나중에 노선별 시각표를 역코드로 조인한다. 실시간 API는 쓰지 않는다.
이번 세션에서 만들지 말 것: 출발/도착 UI, 시간표 파일, 크롤링, services 대량 생성.

지킬 계약:
- 역 키는 안정 slug. osm-* 를 시간표 키로 남기지 않는다.
- 한 노선의 지도 path는 하나.
- 열차종별 정차 차이는 이후 ServicePattern { id, routeId, trainType, stationIds } 로 둔다. times는 그 다음.
- ktx-*/srt-* nodeIds는 대표 패턴이다. 일반선 전 역과 같게 늘리지 않는다.

## 금지·주의
- build:phase7, densify로 중간역 자동 삽입 금지. OSM 풀을 공식 순서로 쓰지 않는다.
- corridor 병합 후 전구간 snap:merge-legs 금지 (지름길·pts 급감). middle/suffix/splice만.
- snap-routes-to-rails / middle 병렬 금지. 노선 단위 순차. snapped-paths 덮어쓰기.
- middle/suffix 실패 후 SRT 경부 수서~동탄이 덮이면:
  npm run snap:splice-between -- srt-gyeongbu suseo dongtan srt-suseo-dongtan-corridor
- 가상 역·가상 연결 금지. 좌표·역코드 추측 금지.
- 커밋·push는 사용자가 요청할 때만. 노선 단위.

## 고정 검증
npm run validate:network
npm run report:path-quality
npm run report:gaps
npm run audit:reference-verified
# --apply 는 쓰지 않는다. verified를 기하 조건만으로 다시 찍지 않는다.

## 스냅 레시피
# middle: npx tsx scripts/snap-replace-middle.mjs <route> <from> <to> '<pathIds>' '<s,w,n,e>'
# suffix: npx tsx scripts/snap-replace-suffix.mjs <route> <anchor> '<pathIds>' '<bbox>'
# spine:  npx tsx scripts/extract-snap-segment.mjs conv-donghae-coast uljin jeongdongjin spine-… 3
#         npm run merge:manual-rails
#         npm run snap:splice-between -- conv-yeongdong-full uljin jeongdongjin spine-donghae-uljin-jeongdongjin
# corridor: npm run build:corridor-rail  후  npm run merge:manual-rails
# 상세: data/manual-rails/README.md

## 12-07 궤적 앵커 (롤백 금지, 역 목록 수정은 허용)
- 8 km 게이트 0/52. 영천~안동, 원주~제천, KTX 울산 corridor, 목포/광양 tail, 호남 KTX/SRT bundang.
- 동해: conv-donghae-coast extract → spine → 영동 splice (울진~정동진~강릉).
- 분당 홉 (~127.104°, 37.30~37.37): KTX/SRT 호남 gwangmyeong↔cheonan, SRT 경부 srt-suseo-dongtan-corridor, 경원남 경부 spine.
- 동두천·백마고지 path 투영. 수원 hwaseo↔suwon ~18m. 평택지제 SRT 경부 좌표.
- manjong↔wonju middle 실패 원인 구간은 wonju↔jecheon.

참고: docs/LAUNCH-CHECKLIST.md, docs/OFFICIAL-LINE-MAPPING.md
```

---

## 1. 런칭 게이트 — 궤적·5선 정책은 완료 (2026-12-04 / 12-07)

5/5 `lines.json` · 구간 max **≤8 km (0/52)**. 이 표시는 **선 모양** 게이트다.

**역·선로 게이트는 열려 있다.** 합격은 `docs/reference/철도노선도(2026.1.1.).jpg`와 역명·선로가 같은 것이다. `audit:reference-verified` 통과만으로 그렇다고 보지 않는다. 정본은 2757×3938이라 구간을 crop하면 역명을 읽을 수 있다.

---

## 2. 우선순위

| 순위 | 항목 | 내용 |
|------|------|------|
| A1 | **conv-jungang-full** | 순서 오류(왕십리·양원·태백). 중간역 추가 전에 순서만 고치고 `verified: false` |
| A2 | **conv-gyeonggang-yeoju** | osm-* 4역 → 안정 id. 추가 역은 출처 이후. 그 다음 7.49 km 스냅 |
| A3 | **conv-gyeongchun** | 3역 유지, 자동 verified 해제. 추가 역은 출처 이후 |
| A4 | 정본 crop으로 채울 노선 | 경의중앙, 경부 소역 8곳, `OFFICIAL-LINE-MAPPING.md` 한 줄. 한 글자가 불명확한 역만 보류 |
| B | 궤적 잔여 | 중앙 6.10 · 영동 5.15 · srt-honam 평택지제 135 m. **그 노선 역 순서가 맞은 뒤** |
| 이후 | 출발/도착·시간표 | 구현하지 않음. 역 slug·`korailCode`·노선당 path 1개만 유지 |

궤적으로 이미 닫힌 항목: >8 km, conv-honam-west, 목포·광양, 수원 ~18 m, 동두천·백마고지.

---

## 3. 인프라·저장소

- **`korea-rail-backdrop.geojson`** + `data/manual-rails/*` — **미커밋**. 커밋은 사용자 요청 시, 노선 단위.
- `snap:splice-corridor`, `snap:splice-between` 는 `package.json`에 있다.
- `generate:reference-stops` / `audit:reference-verified --apply` 로 `verified: true`를 일괄 부여하지 않는다.

---

## 4. 검증 명령

```bash
npm run validate:network
npm run report:path-quality
npm run report:gaps
npm run audit:reference-verified

npm run snap:replace-middle
npm run snap:replace-suffix
npm run snap:splice-between
npm run snap:splice-corridor
npm run extract:snap-segment
npm run build:corridor-rail
npm run merge:manual-rails

# 분할 스냅. 전구간 금지 노선은 bbox만.
SNAP_ROUTES=<routeId> SNAP_PATH_IDS=id1,id2 SNAP_BBOX=south,west,north,east npx tsx scripts/snap-routes-to-rails.ts
```

`snap:merge-if-better` 는 중앙 계열 전구간 재스냅에 쓰지 않는다.

---

## 5. 궤적 앵커 (롤백 금지)

역 **목록**은 고친다. 아래 **선 모양**은 되돌리지 않는다.

- CONV-ROUTES-REVIEW에 완료로 적힌 가상 노선 삭제·분리 (통영, 경북 혼입, 영동 영주 제거 등)
- 경부 41역·동해 31역의 **이미 맞은 정차**와 그 스냅. 경부 osm slug 8곳은 아직 교체 대상.
- 서해 3분할·강릉~제진·남부내륙 corridor
- 12-07: 원주↔제천 middle. `manjong↔wonju`로 다시 돌리지 않는다.

---

## 6. 세션 메모 (2026-12-07 · 지도)

- 스플라이스: KTX 경부 `ulsan-gupo-busan-corridor`, SRT 경부 `srt-suseo-dongtan-corridor`, 영동 `spine-donghae-*`, 경원남 `spine-gyeongbu-yongsan-suwon` / `suwon-cheonan`.
- 광양선: 전구간 bbox 스냅 금지. 호남 `gwangju↔jeonju` slice + `jeonju` suffix + 접합.
- KTX 호남 `gwangmyeong↔cheonan-asan` + `honam-ktx-bundang-clip`.
- middle 병렬·단일 SNAP이 다른 노선을 덮을 수 있음. 게이트 전 `report:path-quality` 재실행.

---

## 6b. 세션 메모 (2026-12-07 · reference)

- 스크립트가 reference 52/52에 verified를 찍음. **기하 조건**이다. 12-08부터 역 전수 완료로 쓰지 않는다.
- 벌교·보성·고흥(계획) · conv-honam-branch 백드롭은 유지.

---

## 6c. 세션 메모 (2026-12-06)

- 순천·동두천·경주·수서·호남서·고흥 등 역 앵커 배치.

---

## 7. 세션 메모 (2026-12-04~05)

- 의성·논산·신경주·planned-chuncheon-sokcho fallback.

---

*이 파일 상단 블록을 다음 세션에 붙인다.*
