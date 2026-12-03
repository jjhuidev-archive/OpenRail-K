# OpenRail-K 이후 작업 (에이전트용 프롬프트)

> `docs/OPENRAIL-K-MASTER-PROMPT.md`와 함께 사용. 기준일: **2026.12.04**.

---

## 복사용 실행 지시 (다음 세션에 붙여넣기)

```
OpenRail-K 런칭 마무리를 이어서 진행해줘.

현황:
- lines.json 5노선 중 verified 3/5 (ktx-gyeongbu, conv-gyeongbu-main, conv-donghae-coast)
- CONV-ROUTES-REVIEW.md P0~P3 conv 백로그는 완료
- 다수 feature 브랜치(cursor/*-63b8)가 main 미머지일 수 있음

우선순위:
1) planned-gangneung-jejin · planned-nambu-inland — 2026.01.01 노선도·시간표 대조 후 reference verified:true, LAUNCH-CHECKLIST 갱신
2) 전역 런칭 게이트 5/5 verified 시 UI/문구 게이트 해제 여부 확인 (main 앱 코드)
3) npm run report:gaps — 잔여 고이탈 노선(conv-chungnam-loop hwanggan, 장항 대천, honam 축소 구간 등) 2차 튜닝
4) OSM bbox 복구 후 지선 재연결: 고흥선·김제~부안~고창 (conv-honam-branch/west 축소분)
5) main ← cursor/* PR 정리·머지 (노선 단위 리뷰 유지)

워크플로:
- data/reference/stops → nodeIds/pathIds → SNAP_ROUTES=… npm run snap:routes (또는 npx tsx scripts/snap-routes-to-rails.ts)
- npm run validate:network && npm run report:gaps
- 노선당 1 PR, 브랜치 cursor/<설명>-63b8, 한글 커밋
- verified:true는 수동 검수·스냅 합격 후만

참고: docs/LAUNCH-CHECKLIST.md, docs/LAUNCH-VERIFIED-STATUS.md
```

---

## 1. 런칭 게이트 (P0)

| routeId | 남은 일 | 완료 조건 |
|---------|---------|-----------|
| **planned-gangneung-jejin** | 코레일 2026 점선·공사 구간 역·km 대조 | `verified: true`, corridor path 유지(≥50점) |
| **planned-nambu-inland** | 김천~거제 7역 좌표·신설역명 공식도 대조 | `verified: true`, corridor 정차역 0m 이탈 유지 |

**전역 오픈** (`OPENRAIL-K-MASTER-PROMPT.md` §6): 위 2노선까지 포함해 **lines.json 5노선 100% verified** 후에만 정식 오픈 문구/기능 게이트 해제.

---

## 2. 데이터·지도 2차 (P1)

| 항목 | 내용 |
|------|------|
| **conv-chungnam-loop** | `hwanggan` — 충남 황간 vs `hwanggan-gyeongbu` 혼동 점검, 스냅 이탈 |
| **conv-janghang** | 대천 등 잔여 이탈 (`report:gaps`) |
| **conv-honam-branch / west** | OSM `fetch-osm-bbox` 성공 시 고흥·부안·고창 복구 PR |
| **경부 소역 OSM slug** | 이원·심천·각계·왜관·신동·남성현·청도·상동 — 장기적으로 romanized `stationId` 교체 검토 |
| **108 conv-* 묶음** | 공식 107노선 매핑 표 문서화 (MASTER §7.2) |

---

## 3. 인프라·저장소 (P2)

- **feature 브랜치 머지**: `cursor/launch-gyeongbu-41-63b8`, `cursor/gyeongbu-nambu-polish-63b8`, `cursor/p3-seohae-63b8`, `cursor/planned-gangneung-launch-63b8`, 기타 `cursor/*-63b8` — 충돌·`snapped-paths.json` 대량 diff 주의
- **`korea-rail-backdrop.geojson`** — 서해 남부·동해 bbox ingest 변경분 main 반영
- **`generate-reference-stops` 실행** — META 외 노선에 `verified: true` 자동 부여되지 않는지 재확인

---

## 4. 검증 명령 (고정)

```bash
npm run validate:network
npm run report:gaps
SNAP_ROUTES=<routeId> SNAP_BBOX_PAD=0.12 npx tsx scripts/snap-routes-to-rails.ts
# planned under-construction: PLANNED_MAX_STOP_OFFSET_M=1500, PLANNED_MIN_SNAP_POINTS=50
```

---

## 5. 완료된 맥락 (재작업 금지)

- CONV-ROUTES-REVIEW P0~P3 표시 완료 노선
- 경부 41역(2026.11.1)·동해 31역 verified
- 서해 3분할·강릉~제진 corridor·남부내륙 corridor 스냅 정책 (`snap-routes-to-rails.ts`)

---

*이 파일만 갱신해도 다음 에이전트 세션 목표를 유지할 수 있음.*