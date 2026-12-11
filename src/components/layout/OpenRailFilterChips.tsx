"use client";

import {
  lineFilterPressed,
  type LineFilterKey,
  type LineFilterState,
} from "@/lib/line-filter";

type Props = {
  filter: LineFilterState;
  onToggle: (key: LineFilterKey) => void;
  className?: string;
  /** 모바일 지도 상단: 부모가 스크롤, 좌우 safe-area 패딩만 행 안에 */
  variant?: "default" | "mobile-edge";
};

/** KTX · SRT · 일반선 — 초기 전체, 첫 클릭 후 체크박스 토글 */
export function OpenRailFilterChips({
  filter,
  onToggle,
  className = "",
  variant = "default",
}: Props) {
  const edge = variant === "mobile-edge";
  return (
    <div
      className={`ork-filter-chip-row flex flex-nowrap gap-2 ${
        edge
          ? "w-max min-w-full px-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]"
          : "overflow-x-auto"
      } ${className}`}
      role="group"
      aria-label="노선 유형"
    >
      <FilterChip
        pressed={lineFilterPressed(filter, "ktx")}
        onClick={() => onToggle("ktx")}
        tone="ktx"
        label="KTX"
      />
      <FilterChip
        pressed={lineFilterPressed(filter, "srt")}
        onClick={() => onToggle("srt")}
        tone="srt"
        label="SRT"
      />
      <FilterChip
        pressed={lineFilterPressed(filter, "conventional")}
        onClick={() => onToggle("conventional")}
        tone="conventional"
        label="일반선"
      />
    </div>
  );
}

function FilterChip({
  pressed,
  onClick,
  tone,
  label,
}: {
  pressed: boolean;
  onClick: () => void;
  tone: LineFilterKey;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      data-pressed={pressed ? "true" : "false"}
      onClick={onClick}
      className={`ork-filter-chip ork-filter-chip--${tone}`}
    >
      <span className="ork-filter-chip__dot" aria-hidden />
      {label}
    </button>
  );
}