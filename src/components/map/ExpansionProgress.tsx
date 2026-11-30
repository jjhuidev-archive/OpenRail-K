"use client";

import { useState } from "react";
import {
  EXPANSION_PHASES,
  networkStats,
  railNetwork,
} from "@/data/network";

export function ExpansionProgress() {
  const [expanded, setExpanded] = useState(false);
  const stats = networkStats(railNetwork);
  const active = EXPANSION_PHASES.find((p) => p.status === "active");
  const nextPlanned = EXPANSION_PHASES.find((p) => p.status === "planned");
  const doneCount = EXPANSION_PHASES.filter((p) => p.status === "done").length;
  const total = EXPANSION_PHASES.length;
  const phasePct = Math.round((doneCount / total) * 100);
  const pct = stats.coveragePct ?? phasePct;

  return (
    <div className="rounded-2xl border border-zinc-200/80 bg-white/90 shadow-lg shadow-zinc-900/5 backdrop-blur-md dark:border-zinc-700/80 dark:bg-zinc-900/90 dark:shadow-black/30">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left"
        aria-expanded={expanded}
      >
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
            망 구축 {pct}%
          </p>
          <p className="truncate text-[10px] text-zinc-500 dark:text-zinc-400">
            {doneCount}/{total}단계 · 역 {stats.stationCount} · 노선{" "}
            {stats.routeCount}
          </p>
        </div>
        <div className="flex w-16 shrink-0 flex-col gap-1">
          <div className="h-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
            <div
              className="h-full rounded-full bg-blue-600"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        <span
          className="text-[10px] font-medium text-zinc-400"
          aria-hidden
        >
          {expanded ? "▲" : "▼"}
        </span>
      </button>

      {expanded && (
        <div className="border-t border-zinc-200/80 px-3 pb-3 pt-2 dark:border-zinc-700/80">
          {active && (
            <p className="mb-2 text-[11px] text-zinc-600 dark:text-zinc-400">
              진행: <strong>{active.name}</strong>
            </p>
          )}
          {!active && nextPlanned && (
            <p className="mb-2 text-[11px] text-zinc-600 dark:text-zinc-400">
              다음: <strong>{nextPlanned.name}</strong>
            </p>
          )}
          {!active && !nextPlanned && (
            <p className="mb-2 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
              1~6단계 완료. 코레일 전역 대비 약 {stats.coveragePct}% 수준입니다.
            </p>
          )}
          <ul className="flex flex-wrap gap-1">
            {EXPANSION_PHASES.map((phase) => (
              <li
                key={phase.id}
                className={`rounded-lg px-2 py-0.5 text-[9px] font-medium ${
                  phase.status === "done"
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                    : phase.status === "active"
                      ? "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200"
                      : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                }`}
              >
                {phase.id}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}