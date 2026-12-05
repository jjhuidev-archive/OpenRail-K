"use client";

function NationwideViewIcon() {
  return (
    <svg
      width={22}
      height={22}
      viewBox="0 0 22 22"
      fill="none"
      stroke="#1B2430"
      strokeWidth={2}
      strokeLinecap="round"
      aria-hidden
    >
      <circle cx={11} cy={11} r={5} />
      <path d="M11 1V4M11 18V21M1 11H4M18 11H21" />
    </svg>
  );
}

export function MapToolButton({
  onClick,
  label,
  active,
  className,
  primary,
  variant = "default",
}: {
  onClick: () => void;
  label: string;
  active?: boolean;
  className?: string;
  primary?: boolean;
  /** 지도 FAB — 원형 아이콘만 (현재 위치) */
  variant?: "default" | "icon";
}) {
  if (primary) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`ork-primary-btn pointer-events-auto ${className ?? ""}`}
      >
        {label}
      </button>
    );
  }

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        className={`map-my-location-btn ork-map-fab chrome-icon-btn pointer-events-auto active:scale-95 ${className ?? ""}`}
      >
        <NationwideViewIcon />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`pointer-events-auto min-h-11 rounded-lg border border-ork-input-border bg-ork-surface px-4 py-2.5 text-sm font-medium text-ork-ink transition-colors hover:bg-ork-line-active ${
        active ? "border-ork-korail bg-ork-line-active font-semibold" : ""
      } ${className ?? ""}`}
    >
      {label}
    </button>
  );
}