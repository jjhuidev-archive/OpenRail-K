"use client";

import dynamic from "next/dynamic";

const GeographicRailMap = dynamic(
  () =>
    import("./GeographicRailMap").then((mod) => ({
      default: mod.GeographicRailMap,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="absolute inset-0 flex items-center justify-center bg-zinc-200/80 text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
        지도 불러오는 중…
      </div>
    ),
  },
);

export function LineMapShell() {
  return (
    <div className="absolute inset-0 min-h-0">
      <GeographicRailMap />
    </div>
  );
}