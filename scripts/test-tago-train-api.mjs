#!/usr/bin/env node
/**
 * TAGO 열차 API 연결 테스트
 * .env.local: DATA_GO_KR_SERVICE_KEY=일반인증키
 * npm run test:tago-train
 *
 * 선택: npm run test:tago-train -- 서울 동해 20261212
 */
import { loadEnvFiles, requireEnv } from "./lib/load-env.mjs";
import {
  tagoBaseUrl,
  tagoItems,
  tagoTrainGet,
} from "./lib/tago-train-api.mjs";

loadEnvFiles();
const key = requireEnv("DATA_GO_KR_SERVICE_KEY");
const base = tagoBaseUrl();

const [depName, arrName, yyyymmdd] = process.argv.slice(2);
const date =
  yyyymmdd ??
  new Date()
    .toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" })
    .replace(/-/g, "");

console.log("base:", base);
console.log("date:", date);

const cities = tagoItems(await tagoTrainGet(base, "GetCtyCodeList", key));
console.log(`GetCtyCodeList: ${cities.length} cities (sample)`, cities.slice(0, 3));

let stations = [];
for (const c of cities) {
  const cityCode = c.citycode ?? c.cityCode;
  if (!cityCode) continue;
  const chunk = tagoItems(
    await tagoTrainGet(base, "GetCtyAcctoTrainSttnList", key, {
      cityCode,
      numOfRows: 200,
    }),
  );
  stations.push(...chunk);
}
console.log(`stations (first 20 cities): ${stations.length}`);

function findStation(name) {
  const n = name.replace(/\s/g, "");
  return stations.find((s) => {
    const sn = String(s.nodename ?? s.nodeName ?? "").replace(/\s/g, "");
    return sn.includes(n) || n.includes(sn);
  });
}

if (depName && arrName) {
  const dep = findStation(depName);
  const arr = findStation(arrName);
  if (!dep || !arr) {
    console.error(
      `역 미발견 dep=${depName} arr=${arrName}. 샘플:`,
      stations.slice(0, 5).map((s) => s.nodename),
    );
    process.exit(1);
  }
  const depPlaceId = dep.nodeid ?? dep.nodeId;
  const arrPlaceId = arr.nodeid ?? arr.nodeId;
  console.log(`O/D: ${dep.nodename}(${depPlaceId}) → ${arr.nodename}(${arrPlaceId})`);
  const body = await tagoTrainGet(base, "GetStrtpntAlocFndTrainInfo", key, {
    depPlaceId,
    arrPlaceId,
    depPlandTime: date,
    numOfRows: 20,
  });
  const trains = tagoItems(body);
  console.log(`trains: ${trains.length}`);
  for (const t of trains.slice(0, 5)) {
    console.log(
      `  ${t.traingradename ?? ""} ${t.trainno ?? ""} ${t.depplandtime ?? ""} → ${t.arrplandtime ?? ""}`,
    );
  }
} else {
  console.log("\n구간 검색 예: npm run test:tago-train -- 서울 동해");
}

console.log("\nOK: test:tago-train");