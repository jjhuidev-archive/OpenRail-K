"use client";

import { nodeMap, routesAtNode } from "@/data/network";
import { StationRouteList } from "@/components/station/StationRouteList";
import { stationDisplayName } from "@/lib/station-callout";
import { useGoogleMapsBottomSheet } from "@/hooks/use-google-maps-bottom-sheet";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

type MapMobileBottomSheetProps = {
  selectedNodeId: string | null;
  onDismiss?: () => void;
  journeyDepStationId?: string | null;
  journeyArrStationId?: string | null;
  onSetDeparture?: (stationId: string) => void;
  onSetArrival?: (stationId: string) => void;
  panelNotice?: string | null;
  journeyStrip?: ReactNode;
};

const BODY_PADDING_PX = 12;
const DEFAULT_TOP_CHROME_PX = 132;
const HANDLE_FALLBACK_PX = 28;

export function MapMobileBottomSheet({
  selectedNodeId,
  onDismiss,
  journeyDepStationId = null,
  journeyArrStationId = null,
  onSetDeparture,
  onSetArrival,
  panelNotice = null,
  journeyStrip,
}: MapMobileBottomSheetProps) {
  const bodyId = useId();
  const bodyRef = useRef<HTMLElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState(160);
  const [footerZonePx, setFooterZonePx] = useState(0);
  const [headerZonePx, setHeaderZonePx] = useState(HANDLE_FALLBACK_PX);
  const [topChromeInsetPx, setTopChromeInsetPx] = useState(
    DEFAULT_TOP_CHROME_PX,
  );

  const node = selectedNodeId ? nodeMap().get(selectedNodeId) : undefined;
  const hasStation = Boolean(selectedNodeId && node);
  const hasFooterChrome = Boolean(panelNotice || journeyStrip);
  const sheetOpen = hasStation || hasFooterChrome;

  const {
    height,
    dragging,
    sheetPhase,
    canScrollBody,
    bindBodyRef,
    onHeaderPointerDown,
    onHeaderPointerMove,
    onHeaderPointerUp,
    onHeaderPointerCancel,
    onBodyPointerDown,
    onBodyPointerMove,
    onBodyPointerEnd,
  } = useGoogleMapsBottomSheet({
    open: sheetOpen,
    hasPlaceCard: hasStation,
    resetToken: selectedNodeId ?? panelNotice,
    topChromeInsetPx,
    headerHeightPx: headerZonePx,
    footerZonePx,
    contentHeight,
    bodyPaddingPx: BODY_PADDING_PX,
    onDismiss: hasStation ? onDismiss : undefined,
  });

  useLayoutEffect(() => {
    const measure = () => {
      const el = document.querySelector("[data-map-mobile-top-chrome]");
      setTopChromeInsetPx(
        el?.getBoundingClientRect().height ?? DEFAULT_TOP_CHROME_PX,
      );
    };
    measure();
    window.addEventListener("resize", measure);
    const el = document.querySelector("[data-map-mobile-top-chrome]");
    const ro = el ? new ResizeObserver(measure) : null;
    if (el && ro) ro.observe(el);
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el || !hasStation) return;
    const measure = () => setContentHeight(el.scrollHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasStation, selectedNodeId]);

  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const measure = () => setHeaderZonePx(el.offsetHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasStation, selectedNodeId]);

  useLayoutEffect(() => {
    const el = footerRef.current;
    if (!el) return;
    const measure = () => setFooterZonePx(el.offsetHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [journeyStrip, panelNotice, hasStation]);

  if (!sheetOpen) return null;

  const routes = hasStation ? routesAtNode(selectedNodeId!) : [];

  const sheetStyle = {
    height: `${height}px`,
    "--map-sheet-offset": `${height}px`,
  } as CSSProperties;

  const headerHandlers = {
    onPointerDown: onHeaderPointerDown,
    onPointerMove: onHeaderPointerMove,
    onPointerUp: onHeaderPointerUp,
    onPointerCancel: onHeaderPointerCancel,
  };

  return (
    <section
      className={`map-mobile-sheet map-mobile-sheet--${sheetPhase}${dragging ? " map-mobile-sheet--dragging" : ""}`}
      style={sheetStyle}
      aria-label={hasStation ? "역 정보" : "지도 패널"}
    >
      <div ref={headerRef} className="map-mobile-sheet__header" {...headerHandlers}>
        <span className="map-mobile-sheet__handle" aria-hidden />
        {hasStation && node ? (
          <div className="map-mobile-sheet__head">
            <h2 className="station-callout__title map-mobile-sheet__title">
              {stationDisplayName(node)}
            </h2>
            <div className="station-callout__head-actions">
              <span className="station-callout__badge">정차</span>
              {onDismiss ? (
                <button
                  type="button"
                  className="station-callout__close"
                  aria-label="역 선택 닫기"
                  onClick={onDismiss}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <span aria-hidden="true">×</span>
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      <div className="map-mobile-sheet__main">
        {hasStation && node ? (
          <article
            id={bodyId}
            ref={(el) => {
              bodyRef.current = el;
              bindBodyRef(el);
            }}
            className="map-mobile-sheet__body map-mobile-sheet__body--padded"
            data-scrollable={canScrollBody ? "true" : "false"}
            onPointerDown={onBodyPointerDown}
            onPointerMove={onBodyPointerMove}
            onPointerUp={onBodyPointerEnd}
            onPointerCancel={onBodyPointerEnd}
          >
            <div className="map-mobile-sheet__station">
              <StationRouteList routes={routes} />
              {onSetDeparture && onSetArrival ? (
                <div
                  className="station-callout__journey"
                  role="group"
                  aria-label="출발·도착 설정"
                >
                  <button
                    type="button"
                    className={`station-callout__journey-btn station-callout__journey-btn--dep ${journeyDepStationId === selectedNodeId ? "station-callout__journey-btn--active" : ""}`}
                    aria-pressed={journeyDepStationId === selectedNodeId}
                    onClick={() => onSetDeparture(selectedNodeId!)}
                  >
                    출발
                  </button>
                  <button
                    type="button"
                    className={`station-callout__journey-btn station-callout__journey-btn--arr ${journeyArrStationId === selectedNodeId ? "station-callout__journey-btn--active" : ""}`}
                    aria-pressed={journeyArrStationId === selectedNodeId}
                    onClick={() => onSetArrival(selectedNodeId!)}
                  >
                    도착
                  </button>
                </div>
              ) : null}
            </div>
          </article>
        ) : null}

        {hasFooterChrome ? (
          <div ref={footerRef} className="map-mobile-sheet__footer">
            {panelNotice ? (
              <p className="map-mobile-sheet__notice" role="status">
                {panelNotice}
              </p>
            ) : null}
            {journeyStrip ? (
              <div className="map-mobile-sheet__journey-slot">{journeyStrip}</div>
            ) : null}
          </div>
        ) : (
          <div ref={footerRef} className="map-mobile-sheet__footer" aria-hidden />
        )}
      </div>
    </section>
  );
}