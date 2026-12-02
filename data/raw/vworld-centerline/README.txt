국가기본도 철도중심선 (VWorld 방법 B)

1) API (권장, 로그인만): 루트 .env.local 에 VWORLD_API_KEY 설정 → npm run vworld:fetch-api

2) SHP ZIP: 공공데이터 https://www.data.go.kr/data/3083072/fileData.do
   시도별 zip 다운로드 → ~/Downloads 에 두고 npm run vworld:collect
   또는 이 폴더에 직접 복사

3) ingest: npm run ingest:vworld-rails
4) 스냅: SNAP_ROUTES=conv-seohae-hongseong,planned-gangneung-jejin npx tsx scripts/snap-routes-to-rails.ts

dsId: 20250122DS00010
