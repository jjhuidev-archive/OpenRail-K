import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const KORAIL = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../src/data/generated/korail-stations.json",
);

/** @type {{ stations: { name: string; geo: { lat: number; lng: number } }[] }} */
const korail = JSON.parse(readFileSync(KORAIL, "utf8"));

export function korailCoord(name) {
  const hit = korail.stations.find((s) => s.name === name);
  if (!hit) throw new Error(`korail-stations: missing ${name}`);
  return [hit.geo.lat, hit.geo.lng];
}