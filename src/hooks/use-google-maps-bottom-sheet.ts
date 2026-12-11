"use client";

/**
 * Google Maps 장소 카드 바텀시트 패턴:
 * - 탭 시 peek(낮은 카드)로 열림 → 위로 끌어 mid / full
 * - 드래그 1:1, 손 떼면 peek · mid · full 스냅
 * - peek에서 아래 플링·충분히 내리면 카드 닫기(선택 해제)
 * - mid·full에서 목록 스크롤, 맨 위에서 아래로 당기면 시트 축소
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

const TAP_SLOP_PX = 8;
const FLING_DOWN = 0.75;
const FLING_UP = -0.6;
const PROJECT_MS = 200;
const PEEK_VH_RATIO = 0.27;
const MID_OF_REMAINING = 0.5;

export type GoogleMapsSheetSnaps = {
  peek: number;
  mid: number;
  full: number;
};

export type UseGoogleMapsBottomSheetOptions = {
  open: boolean;
  hasPlaceCard: boolean;
  resetToken: unknown;
  topChromeInsetPx: number;
  headerHeightPx: number;
  footerZonePx: number;
  contentHeight: number;
  bodyPaddingPx: number;
  onDismiss?: () => void;
};

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function computeGoogleMapsSnaps({
  topChromeInsetPx,
  headerHeightPx,
  footerZonePx,
  contentHeight,
  bodyPaddingPx,
  hasPlaceCard,
}: Omit<
  UseGoogleMapsBottomSheetOptions,
  "open" | "resetToken" | "onDismiss"
>): GoogleMapsSheetSnaps {
  const viewH = typeof window !== "undefined" ? window.innerHeight : 740;
  const full = viewH - topChromeInsetPx - 8;
  const header = clamp(headerHeightPx, 52, full);

  if (!hasPlaceCard) {
    const h = Math.min(header + footerZonePx, full);
    return { peek: h, mid: h, full: h };
  }

  const available = full - header;
  const peekStrip = 56;
  const peek = clamp(
    Math.max(header + peekStrip, full * PEEK_VH_RATIO),
    header + 32,
    full * 0.36,
  );
  const intrinsic =
    header + contentHeight + bodyPaddingPx + footerZonePx;
  const mid = clamp(
    header + available * MID_OF_REMAINING,
    peek + 36,
    Math.min(full * 0.58, intrinsic * 0.72),
  );

  return {
    peek,
    mid,
    full: clamp(Math.max(mid + 48, intrinsic), mid + 24, full),
  };
}

function detents(s: GoogleMapsSheetSnaps): number[] {
  const list = [s.peek, s.mid, s.full];
  const out: number[] = [];
  for (const h of list) {
    if (!out.length || h > out[out.length - 1]! + 6) out.push(h);
  }
  return out;
}

function nearest(height: number, list: number[]): number {
  let best = list[0]!;
  let d = Math.abs(height - best);
  for (const h of list) {
    const nd = Math.abs(height - h);
    if (nd < d) {
      d = nd;
      best = h;
    }
  }
  return best;
}

function indexOf(height: number, list: number[]): number {
  const n = nearest(height, list);
  return list.indexOf(n);
}

function resolveSnap(
  height: number,
  velocity: number,
  s: GoogleMapsSheetSnaps,
): number {
  const list = detents(s);
  const projected = height - velocity * PROJECT_MS;

  if (velocity <= FLING_UP) return list[list.length - 1]!;
  if (velocity >= FLING_DOWN) {
    const idx = indexOf(height, list);
    return list[Math.max(0, idx - 1)]!;
  }

  return nearest(projected, list);
}

export function useGoogleMapsBottomSheet({
  open,
  hasPlaceCard,
  resetToken,
  topChromeInsetPx,
  headerHeightPx,
  footerZonePx,
  contentHeight,
  bodyPaddingPx,
  onDismiss,
}: UseGoogleMapsBottomSheetOptions) {
  const snaps = useMemo(
    () =>
      computeGoogleMapsSnaps({
        topChromeInsetPx,
        headerHeightPx,
        footerZonePx,
        contentHeight,
        bodyPaddingPx,
        hasPlaceCard,
      }),
    [
      topChromeInsetPx,
      headerHeightPx,
      footerZonePx,
      contentHeight,
      bodyPaddingPx,
      hasPlaceCard,
    ],
  );

  const snapsRef = useRef(snaps);
  const [height, setHeight] = useState(snaps.peek);
  const [dragging, setDragging] = useState(false);
  const heightRef = useRef(height);
  const hasCardRef = useRef(hasPlaceCard);
  const prevOpen = useRef(open);
  const prevToken = useRef(resetToken);

  const dragRef = useRef<{
    pointerId: number;
    startY: number;
    startHeight: number;
    lastY: number;
    lastT: number;
    velocity: number;
    moved: number;
  } | null>(null);

  const bodyRef = useRef<HTMLElement | null>(null);
  const scrollPendingRef = useRef<{ pointerId: number; startY: number } | null>(
    null,
  );

  useEffect(() => {
    snapsRef.current = snaps;
  }, [snaps]);

  useEffect(() => {
    hasCardRef.current = hasPlaceCard;
  }, [hasPlaceCard]);

  useEffect(() => {
    heightRef.current = height;
  }, [height]);

  useLayoutEffect(() => {
    const openChanged = prevOpen.current !== open;
    const tokenChanged = prevToken.current !== resetToken;
    prevOpen.current = open;
    prevToken.current = resetToken;
    if (!openChanged && !tokenChanged) return;

    const s = snapsRef.current;
    const target = open && hasPlaceCard ? s.peek : s.peek;
    setHeight(target);
    heightRef.current = target;
  }, [open, resetToken, hasPlaceCard]);

  useEffect(() => {
    if (dragging) return;
    const list = detents(snapsRef.current);
    setHeight((h) => {
      const next = nearest(h, list);
      heightRef.current = next;
      return next;
    });
  }, [snaps.peek, snaps.mid, snaps.full, dragging]);

  const setLive = useCallback((value: number) => {
    const s = snapsRef.current;
    let next = value;
    if (value < s.peek) {
      next = s.peek - (s.peek - value) * 0.22;
    }
    next = clamp(next, s.peek * 0.82, s.full);
    heightRef.current = next;
    setHeight(next);
  }, []);

  const endDrag = useCallback(() => {
    const drag = dragRef.current;
    dragRef.current = null;
    setDragging(false);
    if (!drag) return;

    const s = snapsRef.current;
    const h = heightRef.current;
    const list = detents(s);

    if (drag.moved < TAP_SLOP_PX && hasCardRef.current) {
      const idx = indexOf(h, list);
      const next = list[(idx + 1) % list.length]!;
      setHeight(next);
      heightRef.current = next;
      return;
    }

    const nearPeek = h <= s.peek + 14;
    const dismissPlace =
      hasCardRef.current &&
      onDismiss &&
      (nearPeek &&
        (drag.velocity >= FLING_DOWN || h < s.peek * 0.94));

    if (dismissPlace) {
      onDismiss();
      setHeight(s.peek);
      heightRef.current = s.peek;
      return;
    }

    const target = resolveSnap(h, drag.velocity, s);
    setHeight(target);
    heightRef.current = target;
  }, [onDismiss]);

  const onPointerMove = useCallback(
    (e: ReactPointerEvent | PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;
      e.preventDefault();
      const now = performance.now();
      const dt = now - drag.lastT;
      if (dt > 0) {
        const v = (e.clientY - drag.lastY) / dt;
        drag.velocity = drag.velocity * 0.5 + v * 0.5;
      }
      drag.lastY = e.clientY;
      drag.lastT = now;
      drag.moved = Math.max(drag.moved, Math.abs(e.clientY - drag.startY));
      setLive(drag.startHeight + (drag.startY - e.clientY));
    },
    [setLive],
  );

  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => onPointerMove(e);
    const up = () => endDrag();
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [dragging, endDrag, onPointerMove]);

  const beginDrag = useCallback((e: ReactPointerEvent) => {
    e.preventDefault();
    const now = performance.now();
    dragRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      startHeight: heightRef.current,
      lastY: e.clientY,
      lastT: now,
      velocity: 0,
      moved: 0,
    };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }, []);

  const atOrAboveMid = height >= snaps.mid - 10;
  const bodyVisible =
    height - headerHeightPx - bodyPaddingPx - footerZonePx;
  const canScrollBody =
    hasPlaceCard &&
    atOrAboveMid &&
    contentHeight > bodyVisible + 4;

  const sheetPhase: "peek" | "mid" | "full" = useMemo(() => {
    const list = detents(snaps);
    const cur = nearest(height, list);
    if (cur >= snaps.full - 10) return "full";
    if (cur <= snaps.peek + 10) return "peek";
    return "mid";
  }, [height, snaps]);

  return {
    height,
    dragging,
    snaps,
    sheetPhase,
    canScrollBody,
    bindBodyRef: useCallback((el: HTMLElement | null) => {
      bodyRef.current = el;
    }, []),
    onHeaderPointerDown: beginDrag,
    onHeaderPointerMove: onPointerMove,
    onHeaderPointerUp: endDrag,
    onHeaderPointerCancel: endDrag,
    onBodyPointerDown: useCallback((e: ReactPointerEvent) => {
      if (e.button !== 0) return;
      scrollPendingRef.current = {
        pointerId: e.pointerId,
        startY: e.clientY,
      };
    }, []),
    onBodyPointerMove: useCallback(
      (e: ReactPointerEvent) => {
        if (dragRef.current) {
          onPointerMove(e);
          return;
        }
        const pending = scrollPendingRef.current;
        if (!pending || pending.pointerId !== e.pointerId) return;
        const scrollTop = bodyRef.current?.scrollTop ?? 0;
        if (canScrollBody && scrollTop > 0) return;
        const pullDown = e.clientY - pending.startY;
        if (pullDown > 8 && heightRef.current > snapsRef.current.peek + 4) {
          scrollPendingRef.current = null;
          beginDrag(e);
        }
      },
      [beginDrag, canScrollBody, onPointerMove],
    ),
    onBodyPointerEnd: useCallback(() => {
      scrollPendingRef.current = null;
      endDrag();
    }, [endDrag]),
  };
}