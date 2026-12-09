/**
 * 분할 노선 crop 검수 메타 ↔ split|compound routeId
 * npm run audit:split-route-crops
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { allRoutes } from "../src/data/routes";

const root = join(import.meta.dirname, "..");
const VERIFY_PATH = join(root, "data/reference/split-route-crop-verify.json");
const MAP_PATH = join(root, "data/reference/route-official-line-map.json");

const verifyDoc = JSON.parse(readFileSync(VERIFY_PATH, "utf8")) as {
  routes: { routeId: string; subsetVerified: boolean }[];
};
const mapDoc = JSON.parse(readFileSync(MAP_PATH, "utf8")) as {
  routes: Record<string, { relation: string }>;
};

const splitLike = new Set(
  allRoutes
    .filter((r) => {
      const rel = mapDoc.routes[r.id]?.relation;
      return rel === "split" || rel === "compound";
    })
    .map((r) => r.id),
);

const verified = new Set(
  verifyDoc.routes.filter((r) => r.subsetVerified).map((r) => r.routeId),
);

let exitCode = 0;
const missing = [...splitLike].filter((id) => !verified.has(id));
const extra = verifyDoc.routes
  .map((r) => r.routeId)
  .filter((id) => !splitLike.has(id));

if (missing.length) {
  exitCode = 1;
  console.error("crop 검수 누락:", missing.join(", "));
}
if (extra.length) {
  console.log("검수 JSON에만 있음(관계 변경됨?):", extra.join(", "));
}

console.log(
  `split/compound routes ${splitLike.size} · crop verified ${verified.size} · JSON rows ${verifyDoc.routes.length}`,
);
if (exitCode === 0) console.log("OK: audit:split-route-crops");
process.exit(exitCode);