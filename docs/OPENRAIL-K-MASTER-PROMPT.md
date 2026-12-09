# OpenRail-K 에이전트 운영 프롬프트

> 제품 스펙이 아니라 **데이터·지도 정합 작업**용 지침. 기준: 코레일 「철도노선도」**2026.01.01**.

## 1. 목표

코레일 공식 노선도(2026.01.01)와 **같은 역명·같은 선로**를 갖춘 KORAIL/SRT **여객철도** 지도(지하철 전국 제외). 지리 지도에서 고른 노선이 그 노선도에 있는 구간을 실제 선로를 따라 그리고, 그 선 위의 역이 **노선도에 적힌 이름·순서**와 같아야 한다. 열차별 정차 차이는 이후 시간표다.

## 2. 기준 자료

- `launchVersion`: `2026.01.01-korail-map` (`data/reference/lines.json`)
- 정본 이미지: `docs/reference/철도노선도(2026.1.1.).jpg` (2757×3938, 코레일 「철도노선도」 2026.01.01). 역명·선로·범례(고속/일반/단선·복선/점선)·수도권 inset의 기준. 작업 구간을 crop해서 읽는다.
- OpenRail-K는 **52개 route 묶음 ≠ 공식 약 107노선** — 런칭 전 매핑 표 또는 분할/병합 계획 문서화

## 3. 원칙

- **가상 역·가상 연결 금지** — 공식도에 없는 `stationId` 0건
- 선로 표시: **스냅된 경로** 또는 검증된 수동 path; 스냅 없이 rail 없으면 지도에 올리지 않음
- **노선당 1커밋·1PR** — diff는 해당 `routeId` 파일만
- `verified: true`는 **`data/reference/stops` 수동 검수 후에만** (생성 스크립트 META 예외)
- `build:phase7` / 전역 스냅 무분별 실행 금지
- **densify**: 앵커 수 충분 + 스냅 있으면 `densify: false` 유지 (`SKIP_DENSIFY_MIN_ANCHORS` = 18, `generate-reference-stops` 참고)
- 고속 7노선: META verified 유지, **일반선 경부 궤적과 path 분리** (KTX 혼동 금지)

## 4. 주요 경로

| 경로 | 용도 |
|------|------|
| `data/reference/lines.json` | 런칭 게이트·노선별 정책 |
| `data/reference/stops/{routeId}.json` | 공식도 대비 역 순서·검수 상태 |
| `src/data/routes/*.ts` | `nodeIds`, `pathIds`, `densify` |
| `src/data/routes/snapped-paths.json` | 스냅 결과 |
| `src/data/generated/route-node-ids.json` | 빌드 산출 (신중히 갱신) |

## 5. 단일 노선 워크플로

1. `lines.json`에서 노선 정책 확인 (`includeMinorStops`, `minStopCoverageRatio` 등)
2. 공식도 기준으로 `data/reference/stops/{routeId}.json` 역명·순서 작성/수정 (`verified`는 **검수 전 false**)
3. 동일 순서로 `nodeIds` / `pathIds` 반영 (`phase8-map2026-routes` 등)
4. 필요 시 via·OSM fetch — **bbox·타일 단위**만
5. `SNAP_ROUTES={routeId} npm run snap:routes` → `snapped-paths.json` 해당 키만 갱신
6. `npm run validate:network` 통과
7. `report:gaps`로 coverage·스냅 품질 확인 (50점 미만 planned 등은 재스냅/수동 path)
8. 검수 완료 후에만 `verified: true` + `checkedAt`
9. **커밋·푸시**: 해당 노선 파일만, 한글 커밋 메시지, 브랜치 `cursor/<descriptive-name>-63b8`

---

## 6. 런칭 게이트 (`data/reference/lines.json` + 체크리스트)

`data/reference/lines.json` 예시 스키마:

```json
{
  "launchVersion": "2026.01.01-korail-map",
  "lines": [
    {
      "routeId": "conv-gyeongbu-main",
      "korailLineName": "경부선",
      "officialMapRef": "주요노선 구간 거리 표 #N",
      "includeMinorStops": true,
      "minStopCoverageRatio": 0.8,
      "allowPlannedOnly": false
    }
  ]
}
```

**노선별 합격 조건** (lines.json에 등록된 것만 런칭 표시):

| # | 조건 |
|---|------|
| 1 | `reference/stops` 역명·순서 = 공식도 해당 선 (무인역 포함 여부는 line 정책) |
| 2 | 공식도에 없는 가상 `stationId` 0건 |
| 3 | `pathIds` 순서가 reference와 일치 |
| 4 | `snapped-path`가 **해당 선로만** 통과 (타선 역 주입 없음) |
| 5 | `validate:network` 통과 |
| 6 | planned 노선은 점선·`under-construction` 스타일만 |

**전역 런칭** — lines.json 등록 노선 **100% verified** 전까지 “정식 오픈” 문구/기능 게이트 유지.

---

## 7. 공식 2026 노선도 대비 합격 조건 (상세)

### 7.1 역·이름

- 누락: 공식도에 있는 정차역이 reference에 없으면 **미합격** (line별 `minStopCoverageRatio` 미만).
- 오순서: 한 쌍이라도 순서 불일치 시 **미합격**.
- 잘못된 선: 다른 노선 역이 끼면 **즉시 수정** (경부본선 사례).

### 7.2 노선·패스

- OpenRail-K **54개 묶음 ≠ 공식 107노선** — 런칭 전 **매핑 표 완성** 또는 route 분할/병합 계획 문서화.
- 스냅 점 밀도: planned 등 **50점 미만** 경로는 **재스냅 또는 수동 path** (예: `planned-gangneung-jejin`).

### 7.3 시각 목표 (2단계)

| 단계 | 내용 |
|------|------|
| **Phase A (런칭 필수)** | 지리 지도 + 공식도와 **동일 노선·역 데이터** + 고속/일반/계획 **색·점선** (`korail-line-colors`, planned routes) |
| **Phase B (선택)** | 수도권 **inset** 또는 schematic 레이어, 역간 **km** 라벨, 범례 UI (관리역·무인·복선 표현) |

Phase B 없이도 Phase A 데이터가 맞으면 “열차 여행 지도”로는 런칭 가능.

---

## 8. 우선 수정 로드맵 (에이전트 1차 스프린트)

1. `docs/` — 이 프롬프트 + `lines.json` 스캐폴드
2. `generate-reference-stops.ts` — META 외 **자동 verified 금지** 코드 수정
3. `conv-gyeongbu-main` — 경부 본선 역순 전면 교체 + 스냅 재생성 + `verified`는 검수 후만
4. ~~`conv-tongyeong`~~ **삭제** → `planned-nambu-inland` (2026-12-03 완료)
5. 가상 `conv-*` 일괄 목록 리뷰 → 삭제/재작성 이슈 제목으로 분리
6. 고속 7노선 — 이미 META verified 된 것은 **path 분리 유지** (일반선 경부와 KTX 궤적 혼동 금지)
7. `report-missing-stops` / validate 확장 (선택): line 대비 coverage ratio 출력

**커밋·푸시** — 해당 노선만

**densify 정책**: 앵커 수가 충분하고 스냅이 있으면 런타임/생성 단계 `densify: false` 유지 (`generate-reference-stops`의 `SKIP_DENSIFY_MIN_ANCHORS` 참고).

---

## 9. npm 스크립트 참고

```bash
npm run validate:network      # nodeIds → stations 존재
npm run generate:reference-stops
npm run build:network         # build:phase7 + validate — 신중히
# snap / ingest — package.json 키 확인 후 실행
```

**브랜치**: `cursor/<descriptive-name>-63b8`  
**푸시**: `git push -u origin <branch>`  
**PR**: 노선별 작은 PR 권장.

---

## 10. 에이전트에게 주는 실행 지시 (복사용 블록)

```
당신은 OpenRail-K 저장소의 데이터·지도 엔지니어다.
목표: 코레일 「철도노선도」2026.01.01과 일치하는 역 순서와 선로 패스를 갖춘 여객철도 지도.
범위: KORAIL/SRT 여객철도 (지하철 전국 X).
오늘 할 일:
1) docs/OPENRAIL-K-MASTER-PROMPT.md 와 저장소 구조를 읽는다.
2) data/reference/lines.json 이 없으면 공식도 주요 트렁크부터 스캐폴드한다.
3) 사용자가 지정한 한 개 routeId만 §5 워크플로로 수정한다.
4) validate:network 통과, diff는 한 노선만, 한글 커밋 메시지.
5) verified는 reference/stops 수동 검수 후에만 true.
하지 말 것: build:phase7 무분별 실행, 가상 역 연결, 스크래핑, 여러 노선 한 커밋.
완료 보고: 공식도 대비 추가/삭제된 역 목록, 스냅 품질, 남은 갭.
```

---

## 11. 성공 정의 (Done)

- [x] `lines.json`에 런칭 노선 등록 및 각각 `verified: true` (2026-12-09)
- [x] 가상/혼선 `conv-*` 제거 또는 재작성 완료
- [x] 경부본선·남부내륙(계획) 등 **사례 오류 재발 0** — 게이트·`audit:launch`
- [x] 지도에서 고른 노선이 **실제 선로**를 따라가고, 역명·순서가 **`docs/reference/철도노선도(2026.1.1.).jpg`** 와 일치 (52/52 reference verified)
- [x] (선택) 공식도 Phase B UX 일부 — 범례·수도권 inset·역간 km 요약 (2026-12-09)

---

## 12. 맥락 요약 (이전 분석 통합)

- 공식도: **촘촘한 역 + km + 107노선 + inset + 범례**
- OpenRail-K 현재: **희소 앵커 + 일부 잘못된 순서 + 스냅은 종종 양호하나 순서가 틀리면 잘못된 철로**
- **통영**: 2026 도면상 **남부내륙 점선**; 진주–순천–여천 가상 루트 폐기
- **런칭 프롬프트 v1–v3 통합**: reference 워크플로, snap 없이 rail 없으면 금지, 검증 노선 densify off, 노선당 1커밋 — 본 문서 §3·§5에 포함됨

---

*공식 운행 변경 시 `launchVersion`과 기준 일자를 갱신한다.*