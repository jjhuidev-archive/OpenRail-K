import type { Metadata } from "next";
import { Suspense } from "react";
import { MapExperience } from "@/components/map/MapExperience";
import { getLaunchGateStatus } from "@/lib/launch-gate";

export function generateMetadata(): Metadata {
  const gate = getLaunchGateStatus();
  const mapDate = gate.launchVersion.replace(/-korail-map$/, "");
  if (gate.isOpen) {
    return {
      title: "OpenRail-K | 전국 철도 노선도",
      description: `코레일 ${mapDate} 노선도 기준. 고속·일반·공사 구간을 지리 지도에서 탐색합니다.`,
    };
  }
  return {
    title: "OpenRail-K | 전국 철도 노선도 (검수 중)",
    description: `런칭 노선 데이터 검수 ${gate.verifiedCount}/${gate.totalCount}. 고속철·일반선 노선 지도.`,
  };
}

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