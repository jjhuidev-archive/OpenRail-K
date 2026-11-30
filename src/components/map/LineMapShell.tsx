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
      <div className="flex h-[min(70vh,560px)] w-full items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-100 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
        지도 불러오는 중…
      </div>
    ),
  },
);

export function LineMapShell() {
  return (
    <div className="flex w-full flex-col">
      <GeographicRailMap />
    </div>
  );
}