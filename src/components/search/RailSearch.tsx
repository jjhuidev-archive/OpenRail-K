"use client";

import { useEffect, useId, useRef, useState } from "react";
import { searchRail, type SearchResult } from "@/lib/search-rail";

type RailSearchProps = {
  onPickStation: (nodeId: string) => void;
  onPickRoute: (routeId: string) => void;
  onAfterPick?: () => void;
  autoFocus?: boolean;
  variant?: "sidebar" | "mobile" | "desktop-toolbar";
};

export function RailSearch({
  onPickStation,
  onPickRoute,
  onAfterPick,
  autoFocus,
  variant = "sidebar",
}: RailSearchProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const results = searchRail(query);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const pick = (item: SearchResult) => {
    if (item.type === "station") {
      onPickStation(item.node.id);
    } else {
      onPickRoute(item.route.id);
    }
    setQuery("");
    setOpen(false);
    onAfterPick?.();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;

    if (e.key === "ArrowDown") {
      if (results.length === 0) return;
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
      return;
    }
    if (e.key === "ArrowUp") {
      if (results.length === 0) return;
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => Math.max(i - 1, 0));
      return;
    }
    if (e.key === "Enter") {
      if (results.length === 0) return;
      e.preventDefault();
      const item = results[activeIndex] ?? results[0];
      if (item) pick(item);
      return;
    }
    if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const mobile = variant === "mobile";
  const toolbar = variant === "desktop-toolbar";

  const rootClass =
    toolbar || mobile
      ? "relative min-w-0 w-full flex-1 basis-0"
      : "relative w-full min-w-0";

  return (
    <div className={rootClass} data-rail-search>
      <label
        htmlFor={inputId}
        className={mobile || toolbar ? "sr-only" : "ork-field-label"}
      >
        역·노선 검색
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        placeholder={
          toolbar
            ? "역, 노선, 열차 검색"
            : mobile
              ? "역·노선 검색"
              : "예: 대전, 경부선"
        }
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActiveIndex(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={(e) => {
          const root = e.currentTarget.closest("[data-rail-search]");
          const next = e.relatedTarget;
          if (next instanceof Node && root?.contains(next)) return;
          window.setTimeout(() => setOpen(false), 150);
        }}
        onKeyDown={onKeyDown}
        className={
          toolbar
            ? "ork-panel-search-input"
            : mobile
              ? "ork-mobile-search-input"
              : "ork-field-input"
        }
      />

      {open && query.trim().length > 0 && (
        <ul
          className="pointer-events-auto absolute left-0 right-0 top-[calc(100%+8px)] z-[60] max-h-64 overflow-y-auto rounded-lg border border-ork-border bg-ork-surface py-1 shadow-[var(--ork-chrome-shadow)]"
          role="listbox"
          onPointerDown={(e) => e.preventDefault()}
        >
          {results.length === 0 ? (
            <li className="px-3 py-2.5 text-sm text-ork-muted">검색 결과 없음</li>
          ) : (
            results.map((item, i) => (
              <li key={resultKey(item)} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={i === activeIndex}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    e.preventDefault();
                    pick(item);
                  }}
                  className={`flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm ${
                    i === activeIndex
                      ? "bg-ork-line-active text-ork-ink"
                      : "text-ork-ink hover:bg-ork-land"
                  }`}
                >
                  {item.type === "station" ? (
                    <span className="font-medium">{item.node.name}</span>
                  ) : (
                    <>
                      <span
                        className="ork-line-bar shrink-0"
                        style={{ backgroundColor: item.route.color }}
                        aria-hidden
                      />
                      <span className="font-medium">{item.route.shortName}</span>
                      <span className="truncate text-ork-muted">
                        {item.route.name}
                      </span>
                    </>
                  )}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

function resultKey(item: SearchResult): string {
  return item.type === "station" ? `s-${item.node.id}` : `r-${item.route.id}`;
}