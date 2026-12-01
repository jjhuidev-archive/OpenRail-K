"use client";

export function MapToolButton({
  onClick,
  label,
  active,
  className,
}: {
  onClick: () => void;
  label: string;
  active?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-11 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
        active
          ? "border-blue-600/30 bg-blue-600 text-white"
          : "border-zinc-200/90 bg-white text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
      } ${className ?? ""}`}
    >
      {label}
    </button>
  );
}