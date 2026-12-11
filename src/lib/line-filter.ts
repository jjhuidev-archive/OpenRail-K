/**
 * 지도 노선 유형 칩 사이클
 * 1) 처음 전체(세 칩 ON) → 클릭: 해당 탭만 활성
 * 2) custom에서 체크 토글 → 세 개 모두 ON이면 다시 전체
 * 3) 복귀한 전체에서 클릭: 해당 탭만 비활성(나머지 유지)
 * 4) 이후 계속 체크 토글 · 전부 OFF 가능
 */

export type LineFilterKey = "ktx" | "srt" | "conventional";

export type LineFilterSelection = {
  korailHighSpeed: boolean;
  sr: boolean;
  conventional: boolean;
};

export type LineFilterState =
  | { mode: "all"; allPick: "first" | "subtract" }
  | { mode: "custom"; selection: LineFilterSelection };

/** 앱 로드 직후 — 첫 선택은 해당 탭만 활성 */
export const DEFAULT_LINE_FILTER_STATE: LineFilterState = {
  mode: "all",
  allPick: "first",
};

export type LineFilterVisibility = {
  showKorailHighSpeed: boolean;
  showSr: boolean;
  showConventional: boolean;
};

const ALL_VISIBLE: LineFilterVisibility = {
  showKorailHighSpeed: true,
  showSr: true,
  showConventional: true,
};

export function visibilityForLineFilter(
  state: LineFilterState,
): LineFilterVisibility {
  if (state.mode === "all") return ALL_VISIBLE;
  return {
    showKorailHighSpeed: state.selection.korailHighSpeed,
    showSr: state.selection.sr,
    showConventional: state.selection.conventional,
  };
}

function selectionOnly(key: LineFilterKey): LineFilterSelection {
  return {
    korailHighSpeed: key === "ktx",
    sr: key === "srt",
    conventional: key === "conventional",
  };
}

function selectionAllExcept(key: LineFilterKey): LineFilterSelection {
  return {
    korailHighSpeed: key !== "ktx",
    sr: key !== "srt",
    conventional: key !== "conventional",
  };
}

function isAllSelected(selection: LineFilterSelection): boolean {
  return (
    selection.korailHighSpeed && selection.sr && selection.conventional
  );
}

function toggleInSelection(
  current: LineFilterSelection,
  key: LineFilterKey,
): LineFilterSelection {
  if (key === "ktx") {
    return { ...current, korailHighSpeed: !current.korailHighSpeed };
  }
  if (key === "srt") {
    return { ...current, sr: !current.sr };
  }
  return { ...current, conventional: !current.conventional };
}

const ALL_SUBTRACT: LineFilterState = { mode: "all", allPick: "subtract" };

export function toggleLineFilter(
  state: LineFilterState,
  key: LineFilterKey,
): LineFilterState {
  if (state.mode === "all") {
    return {
      mode: "custom",
      selection:
        state.allPick === "first"
          ? selectionOnly(key)
          : selectionAllExcept(key),
    };
  }
  const next = toggleInSelection(state.selection, key);
  if (isAllSelected(next)) {
    return ALL_SUBTRACT;
  }
  return { mode: "custom", selection: next };
}

export function lineFilterPressed(
  state: LineFilterState,
  key: LineFilterKey,
): boolean {
  if (state.mode === "all") return true;
  const s = state.selection;
  if (key === "ktx") return s.korailHighSpeed;
  if (key === "srt") return s.sr;
  return s.conventional;
}

/** 포커스한 노선이 숨겨져 있으면 해당 유형만 켬 */
export function ensureLineFilterForRoute(
  state: LineFilterState,
  key: LineFilterKey,
): LineFilterState {
  if (state.mode === "all") return state;
  const s = state.selection;
  const on =
    key === "ktx"
      ? s.korailHighSpeed
      : key === "srt"
        ? s.sr
        : s.conventional;
  if (on) return state;
  const next = toggleInSelection(s, key);
  if (isAllSelected(next)) return ALL_SUBTRACT;
  return { mode: "custom", selection: next };
}