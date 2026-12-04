"use client";

import { useEffect, useId, useRef, useState } from "react";
import { searchRail, type SearchResult } from "@/lib/search-rail";

type RailSearchProps = {
  onPickStation: (nodeId: string) => void;
  onPickRoute: (routeId: string) => void;
  /** 모바일 메뉴 등에서 선택 후 패널 닫기 */
  onAfterPick?: () => void;
  autoFocus?: boolean;
};

export function RailSearch({
  onPickStation,
  onPickRoute,
  onAfterPick,
  autoFocus,
}: RailSearchProps) {
  const listId = useId();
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

  return (
    <div className="relative" data-rail-search>
      <label htmlFor={listId} className="sr-only">
        역·노선 검색
      </label>
      <div className="flex items-center gap-2 rounded-xl border border-zinc-200/90 bg-zinc-50/90 px-3 py-2.5 focus-within:border-blue-500/50 focus-within:ring-2 focus-within:ring-blue-500/20 dark:border-zinc-600 dark:bg-zinc-800/90 dark:focus-within:border-blue-400/50">
        <SearchIcon />
        <input
          ref={inputRef}
          id={listId}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="역·노선 검색"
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
          className="min-h-9 w-full min-w-0 bg-transparent text-base text-zinc-900 outline-none placeholder:text-zinc-400 md:text-sm dark:text-zinc-50"
        />
      </div>

      {open && query.trim().length > 0 && (
        <ul
          className="pointer-events-auto absolute left-0 right-0 top-[calc(100%+6px)] z-[60] max-h-64 overflow-y-auto rounded-xl border border-zinc-200/90 bg-white py-1 shadow-xl shadow-zinc-900/10 dark:border-zinc-600 dark:bg-zinc-900"
          role="listbox"
          onPointerDown={(e) => e.preventDefault()}
        >
          {results.length === 0 ? (
            <li className="px-3 py-2.5 text-sm text-zinc-500">검색 결과 없음</li>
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
                      ? "bg-blue-50 text-zinc-900 dark:bg-blue-950/50 dark:text-zinc-50"
                      : "text-zinc-800 hover:bg-zinc-50 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  }`}
                >
                  {item.type === "station" ? (
                    <>
                      <span className="shrink-0 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                        역
                      </span>
                      <span className="font-medium">{item.node.name}</span>
                    </>
                  ) : (
                    <>
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.route.color }}
                        aria-hidden
                      />
                      <span className="shrink-0 rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-900 dark:bg-blue-950 dark:text-blue-200">
                        노선
                      </span>
                      <span className="font-medium">{item.route.shortName}</span>
                      <span className="truncate text-zinc-500 dark:text-zinc-400">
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

function SearchIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      className="shrink-0 text-zinc-400"
      aria-hidden
    >
      <path
        d="M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M16 16l5 5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}