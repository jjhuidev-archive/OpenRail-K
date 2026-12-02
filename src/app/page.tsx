import { Suspense } from "react";
import { MapExperience } from "@/components/map/MapExperience";

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-zinc-100 text-sm text-zinc-600 dark:bg-zinc-950 dark:text-zinc-400">
          지도 불러오는 중…
        </div>
      }
    >
      <MapExperience />
    </Suspense>
  );
}