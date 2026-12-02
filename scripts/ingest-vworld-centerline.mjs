#!/usr/bin/env node
/**
 * 브이월드 국가기본도 철도중심선(SHP) → public/data/korea-rail-centerline.geojson
 *
 * 1) https://www.data.go.kr/data/3083072/fileData.do (dsId 20250122DS00010)
 *    시도별 zip을 data/raw/vworld-centerline/ 에 넣기
 * 2) npm run ingest:vworld-rails
 */
import AdmZip from "adm-zip";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import proj4 from "proj4";
import * as shapefile from "shapefile";

const __dirname = dirname(fileURLToPath(import.meta.url));
const RAW_DIR = join(__dirname, "../data/raw/vworld-centerline");
const OUT = join(__dirname, "../public/data/korea-rail-centerline.geojson");
const TMP = join(__dirname, "../data/raw/.vworld-extract-tmp");

proj4.defs("EPSG:5179", [
  "+proj=tmerc",
  "+lat_0=38",
  "+lon_0=127.5",
  "+k=0.9996",
  "+x_0=1000000",
  "+y_0=2000000",
  "+ellps=GRS80",
  "+units=m",
  "+no_defs",
].join(" "));
proj4.defs("EPSG:5186", [
  "+proj=tmerc",
  "+lat_0=38",
  "+lon_0=127.5",
  "+k=0.9996",
  "+x_0=1000000",
  "+y_0=2010000",
  "+ellps=GRS80",
  "+units=m",
  "+no_defs",
].join(" "));

function detectCrs(prjText) {
  if (!prjText) return "EPSG:5179";
  const t = prjText.toUpperCase();
  if (t.includes("5186")) return "EPSG:5186";
  if (t.includes("5179")) return "EPSG:5179";
  if (t.includes("4326")) return "EPSG:4326";
  try {
    return proj4(prjText);
  } catch {
    return "EPSG:5179";
  }
}

function transformCoords(coords, crs) {
  if (crs === "EPSG:4326") return coords;
  const projector =
    typeof crs === "string"
      ? (xy) => proj4(crs, "EPSG:4326", xy)
      : (xy) => proj4(crs, proj4("EPSG:4326"), xy);

  const mapRing = (ring) =>
    ring.map((c) => {
      if (typeof c[0] === "number" && Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90) {
        return c;
      }
      const [lng, lat] = projector([c[0], c[1]]);
      return [lng, lat];
    });

  if (typeof coords[0][0] === "number") return mapRing(coords);
  return coords.map(mapRing);
}

function transformGeometry(geom, crs) {
  if (!geom) return geom;
  if (geom.type === "LineString") {
    return { ...geom, coordinates: transformCoords(geom.coordinates, crs) };
  }
  if (geom.type === "MultiLineString") {
    return {
      ...geom,
      coordinates: geom.coordinates.map((ring) => transformCoords(ring, crs)),
    };
  }
  return null;
}

async function readShpDir(dir) {
  const shp = readdirSync(dir).find((f) => f.toLowerCase().endsWith(".shp"));
  if (!shp) return [];
  const base = shp.replace(/\.shp$/i, "");
  const shpPath = join(dir, shp);
  const dbfPath = join(dir, `${base}.dbf`);
  const prjPath = join(dir, `${base}.prj`);
  const prj = existsSync(prjPath) ? readFileSync(prjPath, "utf8") : "";
  const crs = detectCrs(prj);
  const collection = await shapefile.read(shpPath, existsSync(dbfPath) ? dbfPath : undefined);
  const features = [];
  for (const f of collection.features) {
    const geometry = transformGeometry(f.geometry, crs);
    if (!geometry) continue;
    if (geometry.type === "LineString" && geometry.coordinates.length < 2) continue;
    features.push({
      type: "Feature",
      properties: {
        source: "vworld-centerline",
        ...(f.properties ?? {}),
      },
      geometry,
    });
  }
  return features;
}

async function ingestZip(zipPath) {
  mkdirSync(TMP, { recursive: true });
  const zip = new AdmZip(zipPath);
  zip.extractAllTo(TMP, true);
  const features = await readShpDir(TMP);
  rmSync(TMP, { recursive: true, force: true });
  return features;
}

async function main() {
  if (!existsSync(RAW_DIR)) {
    mkdirSync(RAW_DIR, { recursive: true });
    writeFileSync(
      join(RAW_DIR, "README.txt"),
      "국가기본도 철도중심선 시도별 ZIP을 이 폴더에 넣은 뒤 npm run ingest:vworld-rails 를 실행하세요.\n공공데이터포털 dsId: 20250122DS00010\n",
    );
    console.log("No SHP zips yet →", RAW_DIR);
    console.log("Download 시도별 zip from data.go.kr (철도중심선) and re-run.");
    return;
  }

  const zips = readdirSync(RAW_DIR).filter((f) => f.toLowerCase().endsWith(".zip"));
  /** 압축 해제한 SHP 폴더 (예: N3L_A0171119/) */
  const shpDirs = [];
  for (const name of readdirSync(RAW_DIR)) {
    const full = join(RAW_DIR, name);
    try {
      if (!readdirSync(full).some((f) => f.toLowerCase().endsWith(".shp"))) continue;
      shpDirs.push(full);
    } catch {
      /* file */
    }
  }

  if (!zips.length && !shpDirs.length) {
    console.log("No .zip or .shp folder in", RAW_DIR, "— skip VWorld ingest.");
    return;
  }

  const all = [];
  for (const z of zips) {
    console.log("Ingest", z, "…");
    const features = await ingestZip(join(RAW_DIR, z));
    console.log(" ", features.length, "lines");
    all.push(...features);
  }
  for (const dir of shpDirs) {
    console.log("Ingest folder", dir, "…");
    const features = await readShpDir(dir);
    console.log(" ", features.length, "lines");
    all.push(...features);
  }

  const collection = {
    type: "FeatureCollection",
    features: all,
    meta: {
      source: "vworld-national-rail-centerline",
      updatedAt: new Date().toISOString(),
      featureCount: all.length,
      zipCount: zips.length,
      shpDirCount: shpDirs.length,
    },
  };

  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(collection));
  console.log(`Wrote ${all.length} features → ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});