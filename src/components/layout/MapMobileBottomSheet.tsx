"use client";

import { nodeMap, routesAtNode } from "@/data/network";
import { useNarrowViewport } from "@/hooks/use-narrow-viewport";
import { StationRouteList } from "@/components/station/StationRouteList";
import {
  TrainSchedulePanel,
  type TrainSchedulePanelProps,
} from "@/components/search/TrainSchedulePanel";
import { stationDisplayName } from "@/lib/station-callout";
import { useEffect, useId, useLayoutEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

type MapMobileBottomSheetProps = {
  selectedNodeId: string | null;
  onDismiss?: () => void;
  journeyDepStationId?: string | null;
  journeyArrStationId?: string | null;
  journeyScheduleReady?: boolean;
  journeySearch?: TrainSchedulePanelProps;
  onSetDeparture?: (stationId: string) => void;
  onSetArrival?: (stationId: string) => void;
  panelNotice?: string | null;
  journeyStrip?: ReactNode;
};

export function MapMobileBottomSheet({
  selectedNodeId,
  onDismiss,
  journeyDepStationId = null,
  journeyArrStationId = null,
  journeyScheduleReady = false,
  journeySearch,
  onSetDeparture,
  onSetArrival,
  panelNotice = null,
  journeyStrip,
}: MapMobileBottomSheetProps) {
  const bodyId = useId();
  const narrow = useNarrowViewport();
  const [portalReady, setPortalReady] = useState(false);

  useEffect(() => {
    setPortalReady(true);
  }, []);

  const node = selectedNodeId ? nodeMap().get(selectedNodeId) : undefined;
  const hasStation = Boolean(selectedNodeId && node);
  const journeyTrainReady =
    journeyScheduleReady || Boolean(journeySearch?.scheduleReady);
  const hasFooterChrome = Boolean(
    panelNotice || (journeyStrip && !journeyTrainReady),
  );
  const showJourneyBar = hasFooterChrome && !hasStation && !journeyTrainReady;

  useLayoutEffect(() => {
    const main = document.querySelector("main");
    if (journeyTrainReady) {
      const offset = "min(62dvh, 30rem)";
      main?.style.setProperty("--map-sheet-offset", offset);
      return () => {
        main?.style.removeProperty("--map-sheet-offset");
      };
    }
    if (!hasStation) return;
    const offset = "min(58dvh, 28rem)";
    main?.style.setProperty("--map-sheet-offset", offset);
    return () => {
      main?.style.removeProperty("--map-sheet-offset");
    };
  }, [hasStation, journeyTrainReady]);

  useEffect(() => {
    if (!hasStation || !onDismiss) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hasStation, onDismiss]);

  if (!narrow) return null;

  if (journeyTrainReady) {
    const trainLayer = (
      <div className="map-mobile-layer-host">
        <section
          className="map-mobile-layer map-mobile-layer--train"
          aria-label="열차 시간표"
        >
          <div className="map-mobile-layer__body map-mobile-layer__body--train">
            <TrainSchedulePanel
              key={`train-panel-${journeySearch?.resetToken ?? 0}-${journeySearch?.autoSearchToken ?? 0}`}
              {...(journeySearch ?? {})}
              variant="mobileSheet"
            />
          </div>
        </section>
      </div>
    );
    if (!portalReady) return null;
    return createPortal(trainLayer, document.body);
  }

  if (!hasStation && !showJourneyBar) return null;

  if (showJourneyBar) {
    return (
      <div className="map-mobile-journey-bar pointer-events-auto">
        {panelNotice ? (
          <p className="map-mobile-journey-bar__notice" role="status">
            {panelNotice}
          </p>
        ) : null}
        {journeyStrip ? (
          <div className="map-mobile-journey-bar__strip">{journeyStrip}</div>
        ) : null}
      </div>
    );
  }

  if (!hasStation || !node) return null;

  const routes = routesAtNode(selectedNodeId!);

  const titleId = `${bodyId}-title`;

  const layer = (
    <div className="map-mobile-layer-host">
      <section
        className="map-mobile-layer"
        role="dialog"
        aria-modal="false"
        aria-labelledby={titleId}
      >
      <header className="map-mobile-layer__header">
        {onDismiss ? (
          <button
            type="button"
            className="map-mobile-layer__back chrome-icon-btn active:scale-95"
            aria-label="지도로 돌아가기"
            onClick={onDismiss}
          >
            <BackIcon />
          </button>
        ) : (
          <span className="map-mobile-layer__back-spacer" aria-hidden />
        )}
        <h2 id={titleId} className="map-mobile-layer__title station-callout__title">
          {stationDisplayName(node)}
        </h2>
        <span className="station-callout__badge map-mobile-layer__badge">
          정차
        </span>
      </header>

      <article className="map-mobile-layer__body">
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
      </article>

      {hasFooterChrome ? (
        <footer className="map-mobile-layer__footer">
          {panelNotice ? (
            <p className="map-mobile-layer__notice" role="status">
              {panelNotice}
            </p>
          ) : null}
          {journeyStrip ? (
            <div className="map-mobile-layer__journey-slot">{journeyStrip}</div>
          ) : null}
        </footer>
      ) : null}
      </section>
    </div>
  );

  if (!portalReady) return null;
  return createPortal(layer, document.body);
}

function BackIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M15 18l-6-6 6-6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}