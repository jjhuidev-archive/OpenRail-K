# TAGO 열차정보 (공공데이터)

- **포털**: [국토교통부_(TAGO)_열차정보](https://www.data.go.kr/data/15098552/openapi.do)
- **포맷**: JSON · XML (`_type=json`)
- **Base URL**: `https://apis.data.go.kr/1613000/TrainInfo`  
- **오퍼레이션**: **PascalCase** (예: `GetCtyCodeList`, `getCtyCodeList` ❌)

## `.env.local` (프로젝트 루트, Git 제외)

공공데이터포털 **마이페이지 → Open API 인증키**에서 **일반 인증키(Decoding)** 를 복사합니다.

```bash
# 변수명 철자: DATA… (D로 시작). ATA_GO_KR… 로 두면 스크립트가 키를 못 읽음
DATA_GO_KR_SERVICE_KEY=여기에_디코딩_인증키_한_줄

# 선택: Base URL 변경 시
# TAGO_TRAIN_BASE_URL=https://apis.data.go.kr/1613000/TrainInfo
```

- **Encoding 키**(`%2F` 등 포함)도 동작할 수 있으나, Node `fetch`에서는 **Decoding 키**가 덜 헷갈립니다.
- `NEXT_PUBLIC_` 접두사 **붙이지 않음** (서버·스크립트 전용).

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