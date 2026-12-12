"use client";

/**
 * 모바일 역 카드 시트 — 역 선택 시 중간 높이 이상 단일 패널만 표시.
 */
import { useMemo } from "react";

const MID_OF_REMAINING = 0.5;

export type UseGoogleMapsBottomSheetOptions = {
  hasPlaceCard: boolean;
  topChromeInsetPx: number;
  headerHeightPx: number;
  footerZonePx: number;
  contentHeight: number;
  bodyPaddingPx: number;
};

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function computeMobileSheetHeight({
  topChromeInsetPx,
  headerHeightPx,
  footerZonePx,
  contentHeight,
  bodyPaddingPx,
  hasPlaceCard,
}: UseGoogleMapsBottomSheetOptions): number {
  const viewH = typeof window !== "undefined" ? window.innerHeight : 740;
  const maxH = viewH - topChromeInsetPx - 8;
  const header = clamp(headerHeightPx, 52, maxH);

  if (!hasPlaceCard) {
    return Math.min(header + footerZonePx, maxH);
  }

  const available = maxH - header;
  const midMin = clamp(
    header + available * MID_OF_REMAINING,
    header + 64,
    maxH * 0.58,
  );
  const intrinsic = header + contentHeight + bodyPaddingPx + footerZonePx;

  return clamp(intrinsic, midMin, maxH);
}

export function useGoogleMapsBottomSheet({
  hasPlaceCard,
  topChromeInsetPx,
  headerHeightPx,
  footerZonePx,
  contentHeight,
  bodyPaddingPx,
}: UseGoogleMapsBottomSheetOptions) {
  const height = useMemo(
    () =>
      computeMobileSheetHeight({
        hasPlaceCard,
        topChromeInsetPx,
        headerHeightPx,
        footerZonePx,
        contentHeight,
        bodyPaddingPx,
      }),
    [
      hasPlaceCard,
      topChromeInsetPx,
      headerHeightPx,
      footerZonePx,
      contentHeight,
      bodyPaddingPx,
    ],
  );

  const bodyVisible =
    height - headerHeightPx - bodyPaddingPx - footerZonePx;
  const canScrollBody =
    hasPlaceCard && contentHeight > bodyVisible + 4;

  return {
    height,
    canScrollBody,
  };
}