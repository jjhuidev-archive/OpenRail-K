"use client";

type Props = {
  ktx: boolean;
  srt: boolean;
  conventional: boolean;
  construction: boolean;
  onToggleKtx: () => void;
  onToggleSrt: () => void;
  onToggleConventional: () => void;
  onToggleConstruction: () => void;
  className?: string;
  /** 모바일 지도 상단: 부모가 스크롤, 좌우 safe-area 패딩만 행 안에 */
  variant?: "default" | "mobile-edge";
};

/** 시안: KTX · SRT · 일반선 · 공사 구간 pill 칩 (h 44px, gap 8px, 흰 배경·컬러 닷) */
export function OpenRailFilterChips({
  ktx,
  srt,
  conventional,
  construction,
  onToggleKtx,
  onToggleSrt,
  onToggleConventional,
  onToggleConstruction,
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
        pressed={ktx}
        onClick={onToggleKtx}
        tone="ktx"
        label="KTX"
      />
      <FilterChip pressed={srt} onClick={onToggleSrt} tone="srt" label="SRT" />
      <FilterChip
        pressed={conventional}
        onClick={onToggleConventional}
        tone="conventional"
        label="일반선"
      />
      <FilterChip
        pressed={construction}
        onClick={onToggleConstruction}
        tone="construction"
        label="공사 구간"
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
  tone: "ktx" | "srt" | "conventional" | "construction";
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