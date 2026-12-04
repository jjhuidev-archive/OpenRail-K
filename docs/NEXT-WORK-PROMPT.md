# OpenRail-K 이후 작업 (에이전트용 프롬프트)

> `docs/OPENRAIL-K-MASTER-PROMPT.md`와 함께 사용. 기준일: **2026.12.05** (세션 종료 시점).

---

## 복사용 실행 지시 (내일 세션에 붙여넣기)

```
OpenRail-K 런칭 마무리를 이어서 진행해줘. (2026-12-05 이후 작업)

현황:
- lines.json 5노선 verified 5/5 · launch-gate 반영
- `npm run validate:network` 통과 (stations ~420, routes 52)
- P1 고이탈: 상위 **~500m 이하**까지 축소 (2026-12-04~05 좌표·재스냅 배치)
- **로컬 미커밋** — `src/data/stations/*`, `snapped-paths.json`, `phase8-map2026-routes.ts` 등 대량 변경. 커밋은 내가 요청할 때만.

직전 세션에서 완료(요약):
- 2km대 이탈 제거: 창전·배전, 인덕원·선바위·수리산·남창, 영천·김제·정읍·신경주(경주), 논산(순환 앵커), 춘천·영월
- 1km대 이탈 제거: 보성송정, 동탄, 월정, 나주·목포, 의성(OSM), 상주·시우·대공원·동천, conv-gumi-pohang `yeongcheon`
- 재스냅: conv-daegaya, conv-jungang-full, conv-honam-branch, conv-gwacheon, planned-chuncheon-sokcho(4 snapped / 1 fallback)

report:gaps 상위 (다음 배치):
1) suncheon ~509m — ktx-jeolla, ktx-gyeongjeon, conv-jeolla, conv-gyeongjeon, conv-honam-branch (공통 `high-speed.ts` 순천 vs 지선 스냅)
2) conv-donghae-busan — bujeon ~518m, centum ~481m, sinhaeundae ~433m (`phase8-map2026.ts` 동해 부산 축)
3) wonsi ~407m — conv-seohae-daegok-wonsi, conv-seohae-wonsi-ilsan
4) manjong ~431m — conv-jungang-full
5) 그 외: sosa ~488m, dongducheon ~446m, seoksu ~388m, bojeong ~370m

우선순위:
1) 순천 좌표/스냅 + 동해(부전~해운대) + 원시·만종
2) OSM bbox 복구 → honam-branch/west 고흥·부안·고창 지선
3) cursor/*-63b8 PR 정리 (snapped-paths 충돌 주의)

워크플로:
npm run validate:network && npm run report:gaps
SNAP_ROUTES=<routeId,...> SNAP_BBOX_PAD=0.12~0.18 npx tsx scripts/snap-routes-to-rails.ts
data/reference/stops ↔ nodeIds · 필요 시 `src/data/generated/korail-stations.json` OSM 앵커

참고: docs/LAUNCH-CHECKLIST.md, docs/LAUNCH-VERIFIED-STATUS.md
```

---

## 1. 런칭 게이트 (P0) — **완료 2026-12-04**

5/5 verified · LAUNCH-CHECKLIST · `launch-gate` UI/메타데이터 반영.

---

## 2. 데이터·지도 2차 (P1)

| 항목 | 내용 |
|------|------|
| **순천** | 여러 노선 공통 ~509m — `suncheon` vs `suncheon-jungang` 혼선·재스냅 검토 |
| **conv-donghae-busan** | 부전·센텀·신해운대 등 `phase8-map2026.ts` 좌표 |
| **wonsi / manjong** | 서해·중앙선 full 소역 앵커 |
| **conv-gyeongin · sosa** | ~488m |
| **conv-gyeongwon-north · dongducheon** | ~446m |
| **conv-ansan · seoksu / conv-bundang · bojeong** | ~370–388m |
| ~~conv-chungnam-loop · 논산~~ | 스냅 path 공통 앵커 |
| ~~taebaek / gwacheon / ansan / 동해 남창 등~~ | 창전·배전·인덕원·선바위·수리산·남창 |
| ~~yeongcheon / gimje / jeongeup / singyeongju~~ | OSM·경주역 · conv-gumi-pohang `yeongcheon` |
| ~~yeongwol / chuncheon / boseong-songjeong / dongtan / woljeong / naju·mokpo~~ | 12-05 배치 |
| ~~uiseong / sangju / siu / 대공원 / 동천~~ | conv-daegaya 등 재스냅 |
| ~~planned-chuncheon-sokcho~~ | 춘천 좌표 반영 재스냅 (**fallback** — 공사 구간 선로 없음) |
| ~~conv-gwangyang · guryegu~~ · ~~jungang 양원·구리·안동…~~ · ~~osong·hadong·masan·전주…~~ | 12-04 세션 |
| **conv-honam-branch / west** | OSM `fetch-osm-bbox` 성공 시 고흥·부안·고창 복구 |
| **경부 소역 OSM slug** | 장기 romanized `stationId` 검토 |
| **108 conv-* 묶음** | MASTER §7.2 문서화 |

---

## 3. 인프라·저장소 (P2)

- **feature 브랜치 머지**: `cursor/*-63b8` — `snapped-paths.json` 대량 diff 주의
- **`korea-rail-backdrop.geojson`** — 동해·서해 bbox ingest main 반영
- **`generate-reference-stops`** — `verified: true` 자동 부여 없는지 재확인
- **12-05 세션 산출물 커밋** — 사용자 요청 시 노선 단위·한글 메시지 권장

---

## 4. 검증 명령 (고정)

```bash
npm run validate:network
npm run report:gaps
SNAP_ROUTES=<routeId> SNAP_BBOX_PAD=0.12 npx tsx scripts/snap-routes-to-rails.ts
# planned: PLANNED_MAX_STOP_OFFSET_M=1500, PLANNED_MIN_SNAP_POINTS=50
```

---

## 5. 완료된 맥락 (재작업 금지)

- CONV-ROUTES-REVIEW P0~P3 표시 완료 노선
- 경부 41역·동해 31역 verified
- 서해 3분할·강릉~제진·남부내륙 corridor 스냅 정책

---

## 6. 세션 메모 (2026-12-04~05)

- **의성** 좌표는 ~36.77° 오기 → OSM **36.35°** 로 수정 (`conv-daegaya` 재스냅 필수였음).
- **논산**은 호남 OSM과 충남순환 스냅 path가 어긋남 → 순환 정합 앵커(36.195597, 127.078485) 사용.
- **신경주** = 경주역(~35.798°N); 기존 위도 ~1.2km 북쪽 오류.
- **planned-chuncheon-sokcho**: `chuncheon` OSM 수정 후 재스냅해도 백드롭 없으면 fallback 정상.

---

*이 파일만 갱신해도 다음 에이전트 세션 목표를 유지할 수 있음.*