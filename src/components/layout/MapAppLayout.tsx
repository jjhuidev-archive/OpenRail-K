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
  /** 지도 위 고정 크롬(메뉴 버튼과 동일 레벨) */
  mapChrome?: ReactNode;
  /** 모바일 시안 — 지도 위 검색·필터 */
  mobileChrome?: ReactNode;
  /** 데스크톱 — 지도 좌상단 필터 칩 (메뉴 옆) */
  desktopFilterChips?: ReactNode;
  /** 모바일 시안 — 하단 시트·탭 */
  mobileFooter?: ReactNode;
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

export function MapAppLayout({
  renderSidePanel,
  map,
  mapChrome,
  mobileChrome,
  desktopFilterChips,
  mobileFooter,
}: MapAppLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(true);
  const narrow = useNarrowViewport();

  const closeMobile = useCallback(() => setMobileOpen(false), []);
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
    "map-menu-open-btn chrome-icon-btn ork-chrome-btn rounded-xl active:scale-95";

  const mobilePanelWidth = "w-[min(100%,340px)]";
  const desktopPanelWidth = "w-[380px]";

  return (
    <div className="flex h-dvh min-h-0 w-full overflow-hidden bg-ork-land">
      {/* PC: 좌측 도킹 메뉴 (지도 영역을 밀어냄 — 덮지 않음) */}
      <aside
        className={`hidden h-full shrink-0 overflow-hidden border-[#e1ded6] bg-white transition-[width] duration-300 ease-out md:flex ${
          desktopOpen
            ? `border-r shadow-[2px_0_12px_rgb(27_36_48/0.06)] ${desktopPanelWidth}`
            : "pointer-events-none w-0 border-r-0"
        }`}
        aria-label="메뉴"
        aria-hidden={!desktopOpen}
      >
        <div
          className={`flex h-full min-h-0 ${desktopPanelWidth} flex-col`}
        >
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
          className={`absolute inset-0 bg-ork-ink/45 backdrop-blur-[2px] transition-opacity duration-300 ${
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
          className={`ork-side-panel relative flex h-full ${mobilePanelWidth} max-w-[92vw] flex-col shadow-2xl transition-transform duration-300 ease-out ${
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
        {mobileChrome ? (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-[65] bg-transparent md:hidden">
            {mobileChrome}
          </div>
        ) : null}
        {desktopFilterChips ? (
          <div
            className={`pointer-events-none absolute top-[max(1rem,env(safe-area-inset-top,0px))] z-[70] hidden md:block ${
              desktopOpen
                ? "left-4"
                : "left-[calc(1rem+2.75rem+0.5rem)]"
            }`}
          >
            {desktopFilterChips}
          </div>
        ) : null}
        {mobileFooter ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[55] md:hidden">
            {mobileFooter}
          </div>
        ) : null}
        <div className="map-chrome-layer pointer-events-none absolute inset-0 z-[60]">
          {mapChrome}
        </div>

        {!menuIsOpen && (!narrow || !mobileChrome) ? (
          <button
            type="button"
            onClick={toggleMenu}
            className={menuBtnClass}
            aria-label="메뉴 열기"
            aria-expanded={false}
          >
            <MenuIcon />
          </button>
        ) : null}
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
