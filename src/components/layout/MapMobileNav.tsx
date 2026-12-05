"use client";

/** 시안 하단 탭 — 1차는 노선도 화면만 활성 */
export function MapMobileNav() {
  return (
    <nav className="map-mobile-nav" aria-label="주요 메뉴">
      <button type="button" className="map-mobile-nav__item map-mobile-nav__item--active">
        노선도
      </button>
      <button type="button" className="map-mobile-nav__item" disabled>
        열차 조회
      </button>
      <button type="button" className="map-mobile-nav__item" disabled>
        역 정보
      </button>
    </nav>
  );
}