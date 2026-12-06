# OpenRail-K 이후 작업 (에이전트용 프롬프트)

> `docs/OPENRAIL-K-MASTER-PROMPT.md`와 함께 사용. 기준일: **2026.12.07**.

---

## 복사용 실행 지시 (내일 세션에 붙여넣기)

```
OpenRail-K 런칭 마무리를 이어서 진행해줘. (2026-12-06 이후 작업)

현황:
- lines.json 5노선 verified 5/5 · launch-gate 반영
- **reference/stops 52/52 verified** (`npm run audit:reference-verified`)
- `npm run validate:network` 통과 (stations ~420, routes 52)
- P1 고이탈: **50m 초과 0건** — suwon OSM(12-07)
- **로컬 미커밋** — verified·audit·stations 등. 커밋은 내가 요청할 때만.

직전 세션(2026-12-06) 완료:
- 500m대: 순천·동해(부산)·원시·만종·소사·보정·석수·동두천 + 9노선 재스냅
- 200~330m·100m대 소역 일괄 앵커/OSM
- 경주(경산선 공통)·홍성·수서(OSM)·왕십리(OSM)·부강(OSM) 등 + conv-gyeongsan 재스냅
- planned-nambu-inland corridor fallback 재생성
- 강릉·울산·익산·김천·일산·제천·온양 등 **~90m→50m 이하** 마무리

report:gaps 상위 (다음 배치):
- 직선 의심: conv-seohae-hongseong, planned-chuncheon-sokcho (corridor/fallback 정책 — 재작업 낮음)
- ~~conv-honam-branch 우회~~ — 벌교 지형 축·스냅 spine 백드롭 반영 (12-07)

우선순위:
1) 고흥(계획) 국가철도망 구간 — 실측/공사 geometry 확보 전까지 placeholder 유지
2) ~~cursor/*-63b8~~ — 로컬 기준 **전부 main 머지됨**(12-06 확인), 원격 브랜치 삭제만 선택
3) ~~conv-honam-west~~ · suwon 81m(경부·수인, ≤200m)
4) §7.2 `docs/OFFICIAL-LINE-MAPPING.md` CSV 대조 (장기)

스냅 분할: `SNAP_PATH_IDS=…` · `SNAP_BBOX=south,west,north,east` (scripts/snap-routes-to-rails.ts)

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
| ~~순천~~ | OSM `high-speed.ts` + 재스냅 (12-06) |
| ~~conv-donghae-busan~~ | 부전·센텀·신해운대 (12-06) |
| ~~wonsi / manjong / sosa / dongducheon / seoksu / bojeong~~ | 앵커 정렬 (12-06) |
| ~~jinju / yeosu / 200m·100m대~~ | 12-06 |
| ~~경주(경산선)·planned-nambu 진주~~ | 재스냅·앵커 |
| ~~conv-chungnam-loop · 논산~~ | 스냅 path 공통 앵커 |
| ~~taebaek / gwacheon / ansan / 동해 남창 등~~ | 창전·배전·인덕원·선바위·수리산·남창 |
| ~~yeongcheon / gimje / jeongeup / singyeongju~~ | OSM·경주역 · conv-gumi-pohang `yeongcheon` |
| ~~yeongwol / chuncheon / boseong-songjeong / dongtan / woljeong / naju·mokpo~~ | 12-05 배치 |
| ~~uiseong / sangju / siu / 대공원 / 동천~~ | conv-daegaya 등 재스냅 |
| ~~planned-chuncheon-sokcho~~ | 춘천 좌표 반영 재스냅 (**fallback** — 공사 구간 선로 없음) |
| ~~conv-gwangyang · guryegu~~ · ~~jungang 양원·구리·안동…~~ · ~~osong·hadong·masan·전주…~~ | 12-04 세션 |
| ~~conv-honam-west~~ | 익산~고창 스냅·부안/고창 앵커 (12-06) |
| ~~conv-honam-branch~~ | 순천~벌교~보성송정·centerline clip 백드롭 |
| **경부 소역 OSM slug** | 장기 romanized `stationId` 검토 |
| **공식 107선 매핑** | `docs/OFFICIAL-LINE-MAPPING.md` 초안 |

---

## 3. 인프라·저장소 (P2)

- ~~feature 브랜치 머지~~: `cursor/*-63b8` 11개 **main 포함 완료** — stale 원격 브랜치 정리만
- **`korea-rail-backdrop.geojson`** — 동해·서해 bbox ingest main 반영
- **`generate-reference-stops`** — `verified: true` 자동 부여 없는지 재확인
- **12-05 세션 산출물 커밋** — 사용자 요청 시 노선 단위·한글 메시지 권장

---

## 4. 검증 명령 (고정)

```bash
npm run validate:network
npm run report:gaps
SNAP_ROUTES=<routeId> SNAP_BBOX_PAD=0.12 npx tsx scripts/snap-routes-to-rails.ts
SNAP_PATH_IDS=id1,id2 SNAP_BBOX=34.55,127.14,34.78,127.58  # 단일 노선 분할 스냅
# planned: PLANNED_MAX_STOP_OFFSET_M=1500, PLANNED_MIN_SNAP_POINTS=50
```

---

## 5. 완료된 맥락 (재작업 금지)

- CONV-ROUTES-REVIEW P0~P3 표시 완료 노선
- 경부 41역·동해 31역 verified
- 서해 3분할·강릉~제진·남부내륙 corridor 스냅 정책

---

## 6. 세션 메모 (2026-12-07)

- **reference verified 52/52**: `scripts/audit-reference-verified.ts` + 구미포항 `yeongcheon` 정합.
- **suwon**: OSM 37.2662775°N — 경원남 50m 이탈 0건, 경부 ~81m.
- **벌교·보성**: KRIC 좌표 station 추가/수정; `goheung`은 계획역 표기.
- **고흥 선로**: `data/manual-rails/README.md`, `npm run merge:manual-rails`.
- **conv-honam-branch**: `guryegu`→`beolgyo`, pathIds 4앵커, bbox 재스냅, spine→백드롭(+1 feature).
- **백드롭**: centerline clip 238 segments + spine decimate; Overpass tile#0 여전히 실패.
- **§7.2**: `docs/OFFICIAL-LINE-MAPPING.md` 초안.

---

## 6b. 세션 메모 (2026-12-06)

- **순천**: 경도 127.543→127.504(OSM). 스냅 path는 순천(중앙) 인근이었으나 역 앵커 오기가 509m 이탈의 주원인.
- **동두천**: 역사(127.056°)와 스냅 path(127.061°) 동쪽 어긋남 → 표시 path 투영 앵커.
- **진주**: 경전 스냅 기준 앵커(35.16544°N) — planned-nambu-inland corridor와 ~150m 차이 남음.
- **가평**: OSM이 path 투영보다 우수(~38m).
- **경주**: 35.799459°N 앵커로 경산선·동해 동시 0m.
- **수서**: OSM ~49m (스냅 투영 0m보다 검수상 OSM 우선).
- **부안·고창**: 기존 역사 좌표 대비 서해 지선 스냅 path 투영 앵커 사용.
- **고흥**: `lz4.overpass-api.de`로 way 5개 확보·백드롭 기존 포함. 보성~고흥 **그래프 1.5km**만 연결됨.
- **conv-honam-west**: 부안·고창 스냅 앵커 + 4역 reference.

---

## 7. 세션 메모 (2026-12-04~05)

- **의성** 좌표는 ~36.77° 오기 → OSM **36.35°** 로 수정 (`conv-daegaya` 재스냅 필수였음).
- **논산**은 호남 OSM과 충남순환 스냅 path가 어긋남 → 순환 정합 앵커(36.195597, 127.078485) 사용.
- **신경주** = 경주역(~35.798°N); 기존 위도 ~1.2km 북쪽 오류.
- **planned-chuncheon-sokcho**: `chuncheon` OSM 수정 후 재스냅해도 백드롭 없으면 fallback 정상.

---

*이 파일만 갱신해도 다음 에이전트 세션 목표를 유지할 수 있음.*