import { LineMapShell } from "@/components/map/LineMapShell";

export default function Home() {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-zinc-100 dark:bg-zinc-950">
      <header className="safe-area-pt safe-area-px z-30 flex shrink-0 items-center gap-3 border-b border-zinc-200/70 bg-white/85 px-4 pb-3 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-900/85">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[15px] font-semibold leading-tight tracking-tight text-zinc-900 dark:text-zinc-50">
            전국 철도 노선도
          </h1>
          <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
            OpenRail-K · 고속·간선·지선
          </p>
        </div>
      </header>

      <main className="relative min-h-0 flex-1">
        <LineMapShell />
      </main>
    </div>
  );
}