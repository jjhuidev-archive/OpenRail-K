import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

/** 프로젝트 루트 `.env.local` → `.env` (기존 process.env 는 덮어쓰지 않음) */
export function loadEnvFiles() {
  for (const name of [".env.local", ".env"]) {
    const p = join(root, name);
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
      if (!m || process.env[m[1]]) continue;
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "").trim();
    }
  }
}

export function requireEnv(name) {
  const v = process.env[name]?.trim();
  if (!v) {
    throw new Error(
      `${name} 없음. 루트 .env.local 예:\n  ${name}=공공데이터_일반인증키(Decoding 권장)`,
    );
  }
  return v;
}