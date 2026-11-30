"use client";

import {
  EXPANSION_PHASES,
  networkStats,
  railNetwork,
} from "@/data/network";

export function ExpansionProgress() {
  const stats = networkStats(railNetwork);
  const active = EXPANSION_PHASES.find((p) => p.status === "active");
  const nextPlanned = EXPANSION_PHASES.find((p) => p.status === "planned");
  const doneCount = EXPANSION_PHASES.filter((p) => p.status === "done").length;
  const total = EXPANSION_PHASES.length;
  const phasePct = Math.round((doneCount / total) * 100);
  const pct = stats.coveragePct ?? phasePct;

  return (
    <div className="mb-4 rounded-xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
          전국 노선도 구축 {pct}% ({doneCount}/{total}단계)
        </p>
        <p className="text-xs tabular-nums text-zinc-500">
          역 {stats.stationCount} · 노선 {stats.routeCount} (고속{" "}
          {stats.highSpeedRoutes} / 일반 {stats.conventionalRoutes}) · 추정 망{" "}
          {stats.coveragePct}%
        </p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
        <div
          className="h-full rounded-full bg-blue-700 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
        {active && (
          <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
            진행 중: <strong>{active.name}</strong> — {active.description}
          </p>
        )}
        {!active && nextPlanned && (
          <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
            다음: <strong>{nextPlanned.name}</strong>
          </p>
        )}
        {!active && !nextPlanned && (
          <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
            1~6단계 완료 · 7단계(소역·지선) 예정. 코레일 전역(약 700역) 대비{" "}
            {stats.coveragePct}% 수준입니다. 역·지선은{" "}
            <code className="text-[10px]">src/data/stations</code>에 추가하면 됩니다.
          </p>
        )}
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {EXPANSION_PHASES.map((phase) => (
          <li
            key={phase.id}
            className={`rounded-md px-2 py-0.5 text-[10px] font-medium ${
              phase.status === "done"
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                : phase.status === "active"
                  ? "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200"
                  : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
            }`}
          >
            {phase.id}. {phase.name}
          </li>
        ))}
      </ul>
    </div>
  );
}