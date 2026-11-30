import { LineMapShell } from "@/components/map/LineMapShell";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 bg-white px-4 py-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-5xl flex-col gap-1">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            OpenRail-K
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            전국 철도 노선도
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            6단계 데이터 반영(고속·간선·지선·내륙). 코레일 전체 대비
            약 40% 수준이며, 배경 선로는 망 데이터·OSM으로 보강합니다.
          </p>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8">
        <LineMapShell />
      </main>

      <footer className="border-t border-zinc-200 px-4 py-4 text-center text-xs text-zinc-500 dark:border-zinc-800">
        데이터 추가:{" "}
        <code className="text-zinc-600 dark:text-zinc-400">src/data/stations/phase*.ts</code>
        · OSM:{" "}
        <code className="text-zinc-600 dark:text-zinc-400">npm run build:backdrop</code>
      </footer>
    </div>
  );
}