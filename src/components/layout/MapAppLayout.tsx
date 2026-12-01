"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";

type PanelRenderProps = {
  mobile: boolean;
  closeMobile: () => void;
  collapseDesktop?: () => void;
};

type MapAppLayoutProps = {
  renderSidePanel: (props: PanelRenderProps) => ReactNode;
  map: ReactNode;
};

function useNarrowViewport() {
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return narrow;
}

export function MapAppLayout({ renderSidePanel, map }: MapAppLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(true);
  const narrow = useNarrowViewport();

  const openMobile = useCallback(() => setMobileOpen(true), []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const openDesktop = useCallback(() => setDesktopOpen(true), []);
  const closeDesktop = useCallback(() => setDesktopOpen(false), []);

  const menuIsOpen = narrow ? mobileOpen : desktopOpen;

  const toggleMenu = useCallback(() => {
    if (narrow) {
      setMobileOpen((open) => !open);
    } else {
      setDesktopOpen((open) => !open);
    }
  }, [narrow]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (narrow && mobileOpen) closeMobile();
      else if (!narrow && desktopOpen) closeDesktop();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeDesktop, closeMobile, desktopOpen, mobileOpen, narrow]);

  const menuBtnClass =
    "map-menu-open-btn chrome-icon-btn rounded-xl border border-zinc-200/90 bg-white/95 text-zinc-800 shadow-lg shadow-zinc-900/8 backdrop-blur-md active:scale-95 dark:border-zinc-600 dark:bg-zinc-900/95 dark:text-zinc-100";

  return (
    <div className="flex h-dvh min-h-0 w-full overflow-hidden bg-zinc-100 dark:bg-zinc-950">
      {/* PC 좌측 메뉴 */}
      <aside
        className={`hidden h-full shrink-0 flex-col overflow-hidden border-zinc-200/80 bg-white shadow-sm transition-[width,opacity] duration-300 ease-out dark:border-zinc-800 dark:bg-zinc-900 md:flex ${
          desktopOpen
            ? "w-[min(100%,380px)] border-r opacity-100"
            : "pointer-events-none w-0 border-r-0 opacity-0"
        }`}
        aria-label="메뉴"
        aria-hidden={!desktopOpen}
      >
        <div className="flex h-full min-h-0 w-[min(100vw,380px)] flex-col">
          {renderSidePanel({
            mobile: false,
            closeMobile,
            collapseDesktop: closeDesktop,
          })}
        </div>
      </aside>

      {/* 모바일: 슬라이드 메뉴 + 백드롭 */}
      <div
        className={`fixed inset-0 z-50 md:hidden ${
          mobileOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!mobileOpen}
      >
        <button
          type="button"
          className={`absolute inset-0 bg-zinc-900/50 backdrop-blur-[2px] transition-opacity duration-300 ${
            mobileOpen ? "opacity-100" : "opacity-0"
          }`}
          aria-label="메뉴 닫기"
          tabIndex={mobileOpen ? 0 : -1}
          onClick={closeMobile}
        />
        <div
          role="dialog"
          aria-modal={mobileOpen}
          aria-label="메뉴"
          className={`relative flex h-full w-[min(100%,380px)] max-w-[92vw] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out dark:bg-zinc-900 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {renderSidePanel({
            mobile: true,
            closeMobile,
          })}
        </div>
      </div>

      <main className="relative min-h-0 min-w-0 flex-1">
        {map}

        <button
          type="button"
          onClick={toggleMenu}
          className={menuBtnClass}
          aria-label={menuIsOpen ? "메뉴 닫기" : "메뉴 열기"}
          aria-expanded={menuIsOpen}
        >
          {menuIsOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </main>
    </div>
  );
}

function MenuIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 7h16M4 12h16M4 17h16"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M6 6l12 12M18 6L6 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}