# TAGO 열차정보 (공공데이터)

- **포털**: [국토교통부_(TAGO)_열차정보](https://www.data.go.kr/data/15098552/openapi.do)
- **포맷**: JSON · XML (`_type=json`)
- **Base URL**: `https://apis.data.go.kr/1613000/TrainInfo`  
- **오퍼레이션**: **PascalCase** (예: `GetCtyCodeList`, `getCtyCodeList` ❌)

## `.env.local` (프로젝트 루트, Git 제외)

공공데이터포털 **마이페이지 → Open API 인증키**에서 **일반 인증키**를 복사합니다.  
포털 안내: API·호출 환경에 따라 **Encoding / Decoding** 중 실제로 통하는 쪽을 쓰면 됩니다. 이 프로젝트는 **Decoding**이면 `URLSearchParams`로, **Encoding**(`%2B` 등)이면 이중 인코딩 없이 그대로 붙입니다.

```bash
# 변수명 철자: DATA… (D로 시작). ATA_GO_KR… 로 두면 스크립트가 키를 못 읽음
DATA_GO_KR_SERVICE_KEY=여기에_디코딩_인증키_한_줄

# 선택: Base URL 변경 시
# TAGO_TRAIN_BASE_URL=https://apis.data.go.kr/1613000/TrainInfo
```

- **Encoding**·**Decoding** 둘 다 `.env.local` 한 줄에 넣을 수 있습니다. Encoding은 `%`가 포함된 포털 값을 **수정·재인코딩하지 말고** 복사하세요.
- `NEXT_PUBLIC_` 접두사 **붙이지 않음** (서버·스크립트 전용).

### 인증키 형태 점검

| 형태 | 판단 |
|------|------|
| **Decoding** (권장) | 대개 **80~100자**, 문자 중 `+` `/` `=` 가 섞임 |
| **Encoding** | `%2B` `%2F` `%3D` 등이 많음 — `.env`에는 Decoding 권장 |
| **64자리 hex만** (`0-9a-f` 64글자) | 포털 **일반 인증키가 아닐 가능성 큼** (다른 API·요약값 복사) |

`APPLICATION_ERROR`(코드 01)는 게이트웨이 일반 오류이기도 하지만, **잘못된 키 형식**·**TAGO 미신청**일 때도 자주 겪습니다. `npm run test:tago-train` 이 **도시 목록 개수**를 출력하면 키·활용신청이 맞습니다.

## 연결 테스트

```bash
npm run test:tago-train
npm run test:tago-train -- 서울 동해
```

## 전국 역 캐시 (지도·검색)

```bash
npm run ingest:tago-stations
```

→ `data/reference/korail-tago-stations.json` (349역 · OpenRail `stationId` 자동 매핑)

앱: 사이드 패널 **열차** 탭 · `/api/tago/schedules` · 상단 검색에 TAGO 역 반영

## 주요 오퍼레이션

| operation | 용도 |
|-----------|------|
| `GetCtyCodeList` | 도시(광역) 코드 목록 |
| `GetCtyAcctoTrainSttnList` | `cityCode`별 기차역 → `nodeid` (예: 서울 `NAT010000`) |
| `GetStrtpntAlocFndTrainInfo` | `depPlaceId`·`arrPlaceId`·`depPlandTime`(YYYYMMDD) |
| `GetVhcleKndList` | 열차 종류 코드 |

공통 쿼리: `serviceKey`, `_type=json`

## 코드

- `scripts/lib/load-env.mjs` — `.env.local` 로드
- `scripts/lib/tago-train-api.mjs` — 호출 헬퍼
- `scripts/test-tago-train-api.mjs` — 스모크 테스트