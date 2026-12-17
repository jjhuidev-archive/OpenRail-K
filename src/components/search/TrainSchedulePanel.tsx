"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { nodeMap } from "@/data/network";
import {
  allTagoStations,
  searchTagoStations,
  type TagoStationRow,
} from "@/lib/tago/stations-data";
import { resolveJourneyTagoStation } from "@/lib/journey-tago";
import { stationDisplayName } from "@/lib/station-callout";

export type TrainScheduleResult = {
  dep: TagoStationRow;
  arr: TagoStationRow;
  date: string;
  trains: TrainRow[];
  /** 조회 시작 시점 generation — 초기화 이후 stale 결과 무시용 */
  scheduleGeneration?: number;
  /** 조회 시작 시점 resetToken — 초기화 직후 stale 결과 무시용 */
  scheduleResetToken?: number;
};

function openRailStationLabel(stationId: string | null | undefined): string {
  if (!stationId) return "";
  const node = nodeMap().get(stationId);
  return node ? stationDisplayName(node) : "";
}

export type TrainSchedulePanelProps = {
  initialDepNodeId?: string | null;
  initialArrNodeId?: string | null;
  /** 지도 출발·도착 (OpenRail stationId) */
  initialDepStationId?: string | null;
  initialArrStationId?: string | null;
  initialDate?: string | null;
  autoSearch?: boolean;
  onJourneyResult?: (result: TrainScheduleResult) => void;
  resetToken?: number;
  onReset?: () => void;
  /** 지도 출발·도착 핀·경로 강조만 있는 경우 */
  mapJourneyActive?: boolean;
  /** 지도 경로 불가 등 — 출발·도착 초기화 후 패널 상단 안내 */
  panelNotice?: string | null;
  /** 출발·도착 TAGO 역이 모두 잡혀 자동 조회 가능 */
  scheduleReady?: boolean;
  /** 지도 출발·도착 지정 등 새 조회 시마다 증가 — 자동 조회 dedupe 초기화 */
  autoSearchToken?: number;
  /** 출발·도착 인풋에서 역 선택을 비울 때 지도 journey 엔드포인트 동기화 */
  onEndpointClear?: (role: "dep" | "arr") => void;
  /** 모바일 하단 시트 — 시트 본문이 통째로 스크롤 (내부 flex 스크롤 영역 축소 방지) */
  variant?: "default" | "mobileSheet";
};

export type TrainRow = {
  grade: string;
  trainNo: string;
  depPlace: string;
  arrPlace: string;
  depTime: string;
  arrTime: string;
  durationMin?: number;
};

function todayYmd(): string {
  return new Date()
    .toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" })
    .replace(/-/g, "");
}

function durationMinutes(dep: string, arr: string): number | undefined {
  if (!dep.includes(":") || !arr.includes(":")) return undefined;
  const [dh, dm] = dep.split(":").map(Number);
  const [ah, am] = arr.split(":").map(Number);
  let end = ah * 60 + am;
  const start = dh * 60 + dm;
  if (end < start) end += 24 * 60;
  return end - start;
}

function normStationQuery(s: string): string {
  return s.replace(/\s/g, "").toLowerCase();
}

function StationPicker({
  label,
  value,
  displayName,
  onChange,
  onClear,
}: {
  label: string;
  value: TagoStationRow | null;
  /** TAGO 미연결 등 — 인풋에 보여 줄 지도 역명 */
  displayName?: string;
  onChange: (row: TagoStationRow | null) => void;
  onClear?: () => void;
}) {
  const id = useId();
  const listId = `${id}-listbox`;
  const committedName = value?.name ?? displayName ?? "";
  const [q, setQ] = useState(committedName);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const editingRef = useRef(false);
  const hits = useMemo(() => searchTagoStations(q, 12), [q]);

  useEffect(() => {
    if (!editingRef.current) {
      setQ(committedName);
    }
  }, [committedName]);

  const pick = useCallback(
    (row: TagoStationRow) => {
      editingRef.current = false;
      onChange(row);
      setQ(row.name);
      setOpen(false);
    },
    [onChange],
  );

  const clearSelection = useCallback(() => {
    onChange(null);
    onClear?.();
  }, [onChange, onClear]);

  const commitBlur = useCallback(() => {
    editingRef.current = false;
    const trimmed = q.trim();
    if (!trimmed) {
      if (value || displayName) {
        clearSelection();
      }
      setQ("");
      return;
    }
    if (value && trimmed === value.name) {
      setQ(value.name);
      return;
    }
    const exact = hits.find(
      (row) => normStationQuery(row.name) === normStationQuery(trimmed),
    );
    if (exact) {
      pick(exact);
      return;
    }
    setQ(value?.name ?? "");
  }, [clearSelection, displayName, hits, pick, q, value]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;

    if (e.key === "ArrowDown") {
      if (hits.length === 0) return;
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => Math.min(i + 1, hits.length - 1));
      return;
    }
    if (e.key === "ArrowUp") {
      if (hits.length === 0) return;
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => Math.max(i - 1, 0));
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (hits.length > 0) {
        const row = hits[activeIndex] ?? hits[0];
        if (row) pick(row);
        return;
      }
      const trimmed = q.trim();
      if (!trimmed) return;
      const exact = searchTagoStations(trimmed, 8).find(
        (row) => normStationQuery(row.name) === normStationQuery(trimmed),
      );
      if (exact) pick(exact);
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      editingRef.current = false;
      setQ(committedName);
      setOpen(false);
    }
  };

  return (
    <div className="ork-field relative" data-station-picker>
      <label className="ork-field-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type="search"
        enterKeyHint="search"
        className="ork-field-input w-full"
        value={q}
        role="combobox"
        aria-expanded={open && hits.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        onChange={(e) => {
          const next = e.target.value;
          editingRef.current = true;
          setQ(next);
          setActiveIndex(0);
          setOpen(true);
          if (!next.trim()) {
            clearSelection();
            return;
          }
          if (value && next !== value.name) {
            onChange(null);
          } else if (
            !value &&
            displayName &&
            normStationQuery(next) !== normStationQuery(displayName)
          ) {
            onClear?.();
          }
        }}
        onFocus={() => {
          editingRef.current = true;
          setOpen(true);
        }}
        onBlur={(e) => {
          const root = e.currentTarget.closest("[data-station-picker]");
          const next = e.relatedTarget;
          if (next instanceof Node && root?.contains(next)) return;
          window.setTimeout(() => {
            setOpen(false);
            commitBlur();
          }, 150);
        }}
        onKeyDown={onKeyDown}
        placeholder="역명 검색"
        autoComplete="off"
      />
      {open && q.trim().length > 0 ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-md border border-ork-border bg-white shadow-md"
          onPointerDown={(e) => e.preventDefault()}
        >
          {hits.length === 0 ? (
            <li className="px-3 py-2 text-sm text-ork-muted">검색 결과 없음</li>
          ) : (
            hits.map((row, i) => (
              <li key={row.nodeId} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={i === activeIndex}
                  className={`block w-full px-3 py-2 text-left text-sm ${
                    i === activeIndex
                      ? "bg-ork-land text-[#1b2430]"
                      : "hover:bg-ork-land"
                  }`}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    e.preventDefault();
                    pick(row);
                  }}
                >
                  {row.name}
                  {row.stationId ? null : (
                    <span className="ml-1 text-xs text-ork-muted">
                      (지도 미연결)
                    </span>
                  )}
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}

export function TrainSchedulePanel({
  initialDepNodeId,
  initialArrNodeId,
  initialDepStationId,
  initialArrStationId,
  initialDate,
  autoSearch = true,
  onJourneyResult,
  resetToken = 0,
  onReset,
  mapJourneyActive = false,
  panelNotice = null,
  variant = "default",
  autoSearchToken = 0,
  onEndpointClear,
  scheduleReady = false,
}: TrainSchedulePanelProps) {
  const mobileSheet = variant === "mobileSheet";
  const [dep, setDep] = useState<TagoStationRow | null>(() =>
    resolveJourneyTagoStation(initialDepNodeId, initialDepStationId),
  );
  const [arr, setArr] = useState<TagoStationRow | null>(() =>
    resolveJourneyTagoStation(initialArrNodeId, initialArrStationId),
  );
  const [date, setDate] = useState(() => initialDate ?? todayYmd());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trains, setTrains] = useState<TrainRow[]>([]);
  const lastAutoSearchKeyRef = useRef<string | null>(null);
  const mobileResultsAnchorRef = useRef<HTMLDivElement>(null);
  const resetTokenRef = useRef(resetToken);
  const scheduleGenerationRef = useRef(0);
  const scheduleFetchAbortRef = useRef<AbortController | null>(null);
  const lastHandledResetTokenRef = useRef(0);

  const invalidateScheduleFetches = useCallback(() => {
    scheduleGenerationRef.current += 1;
    scheduleFetchAbortRef.current?.abort();
    scheduleFetchAbortRef.current = null;
  }, []);

  const clearPanelJourneyState = useCallback(() => {
    setDep(null);
    setArr(null);
    setDate(todayYmd());
    setTrains([]);
    setError(null);
    setLoading(false);
    lastAutoSearchKeyRef.current = null;
  }, []);

  useEffect(() => {
    resetTokenRef.current = resetToken;
  }, [resetToken]);

  const handleReset = useCallback(() => {
    invalidateScheduleFetches();
    onReset?.();
  }, [invalidateScheduleFetches, onReset]);

  useEffect(
    () => () => {
      invalidateScheduleFetches();
    },
    [invalidateScheduleFetches],
  );

  const search = useCallback(
    async (depRow?: TagoStationRow | null, arrRow?: TagoStationRow | null) => {
      const d = depRow ?? dep;
      const a = arrRow ?? arr;
      if (!date) return;
      if (!d || !a) {
        setError("출발역과 도착역을 선택하세요.");
        return;
      }
      if (d.nodeId === a.nodeId) {
        setError("출발역과 도착역이 같습니다.");
        return;
      }
      const generationAtStart = scheduleGenerationRef.current;
      const resetTokenAtStart = resetToken;
      const ac = new AbortController();
      scheduleFetchAbortRef.current = ac;
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          depPlaceId: d.nodeId,
          arrPlaceId: a.nodeId,
          date,
        });
        const res = await fetch(`/api/tago/schedules?${params}`, {
          signal: ac.signal,
        });
        if (generationAtStart !== scheduleGenerationRef.current) return;
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "조회 실패");
        if (generationAtStart !== scheduleGenerationRef.current) return;
        const list: TrainRow[] = (data.trains ?? []).map((t: TrainRow) => ({
          ...t,
          durationMin: durationMinutes(t.depTime, t.arrTime),
        }));
        setTrains(list);
        onJourneyResult?.({
          dep: d,
          arr: a,
          date,
          trains: list,
          scheduleGeneration: generationAtStart,
          scheduleResetToken: resetTokenAtStart,
        });
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        if (generationAtStart !== scheduleGenerationRef.current) return;
        setTrains([]);
        setError(e instanceof Error ? e.message : "조회 실패");
        lastAutoSearchKeyRef.current = null;
      } finally {
        if (scheduleFetchAbortRef.current === ac) {
          scheduleFetchAbortRef.current = null;
        }
        if (generationAtStart === scheduleGenerationRef.current) {
          setLoading(false);
        }
      }
    },
    [dep, arr, date, onJourneyResult, resetToken],
  );

  useEffect(() => {
    if (resetToken === 0 || resetToken === lastHandledResetTokenRef.current) {
      return;
    }
    lastHandledResetTokenRef.current = resetToken;
    invalidateScheduleFetches();
    clearPanelJourneyState();
  }, [resetToken, clearPanelJourneyState, invalidateScheduleFetches]);

  useEffect(() => {
    lastAutoSearchKeyRef.current = null;
    if (autoSearchToken > 0) {
      setTrains([]);
      setError(null);
    }
  }, [autoSearchToken]);

  useEffect(() => {
    const next = resolveJourneyTagoStation(
      initialDepNodeId,
      initialDepStationId,
    );
    setDep((current) =>
      current?.nodeId === next?.nodeId && current?.name === next?.name
        ? current
        : next,
    );
  }, [initialDepNodeId, initialDepStationId]);

  useEffect(() => {
    const next = resolveJourneyTagoStation(
      initialArrNodeId,
      initialArrStationId,
    );
    setArr((current) =>
      current?.nodeId === next?.nodeId && current?.name === next?.name
        ? current
        : next,
    );
  }, [initialArrNodeId, initialArrStationId]);

  useEffect(() => {
    setDate(initialDate ?? todayYmd());
  }, [initialDate]);

  useEffect(() => {
    if (panelNotice) lastAutoSearchKeyRef.current = null;
  }, [panelNotice]);

  useEffect(() => {
    if (scheduleReady) {
      lastAutoSearchKeyRef.current = null;
    }
  }, [scheduleReady]);

  useEffect(() => {
    if (!dep || !arr) return;
    if (!date) return;
    if (dep.nodeId === arr.nodeId) return;

    const shouldAuto = autoSearch !== false;
    if (!shouldAuto) return;

    const key = `${dep.nodeId}\u0000${arr.nodeId}\u0000${date}\u0000${autoSearchToken}`;
    if (lastAutoSearchKeyRef.current === key) return;
    lastAutoSearchKeyRef.current = key;
    void search(dep, arr);
  }, [autoSearch, autoSearchToken, dep, arr, date, search, scheduleReady]);

  useEffect(() => {
    if (!mobileSheet || loading || trains.length === 0) return;
    mobileResultsAnchorRef.current?.scrollIntoView({
      block: "start",
      behavior: "smooth",
    });
  }, [loading, mobileSheet, trains.length, dep?.nodeId, arr?.nodeId]);

  const swap = () => {
    setDep(arr);
    setArr(dep);
    setTrains([]);
    setError(null);
    lastAutoSearchKeyRef.current = null;
  };

  const dateInputValue =
    date.length === 8
      ? `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`
      : "";

  const showReset = Boolean(
    dep || arr || trains.length > 0 || mapJourneyActive || panelNotice,
  );

  const depMapLabel =
    mapJourneyActive && initialDepStationId
      ? openRailStationLabel(initialDepStationId)
      : undefined;
  const arrMapLabel =
    mapJourneyActive && initialArrStationId
      ? openRailStationLabel(initialArrStationId)
      : undefined;

  return (
    <div
      className={
        mobileSheet
          ? "flex flex-col gap-3"
          : "flex h-full min-h-0 flex-col gap-3"
      }
    >
      <p className="shrink-0 text-xs text-ork-muted">
        출발 · 도착 조회 (TAGO · 전국 {allTagoStations().length}역)
      </p>

      {panelNotice ? (
        <p
          className="ork-desktop-panel__placeholder shrink-0 rounded-lg border border-ork-border bg-ork-land px-3 py-3 text-sm leading-relaxed text-[#1b2430]"
          role="status"
        >
          {panelNotice}
        </p>
      ) : null}

      <div className="relative shrink-0 space-y-2">
        <StationPicker
          label="출발역"
          value={dep}
          displayName={depMapLabel}
          onChange={setDep}
          onClear={() => onEndpointClear?.("dep")}
        />
        <button
          type="button"
          className="absolute right-0 top-[2.35rem] z-10 flex h-9 w-9 items-center justify-center rounded-full border border-ork-border bg-white text-ork-korail shadow-sm"
          aria-label="출발과 도착 바꾸기"
          onClick={swap}
        >
          ⇅
        </button>
        <StationPicker
          label="도착역"
          value={arr}
          displayName={arrMapLabel}
          onChange={setArr}
          onClear={() => onEndpointClear?.("arr")}
        />
      </div>

      <div className="ork-field shrink-0">
        <label className="ork-field-label" htmlFor="tago-date">
          출발일
        </label>
        <input
          id="tago-date"
          type="date"
          className="ork-field-input w-full"
          value={dateInputValue}
          suppressHydrationWarning
          onChange={(e) =>
            setDate(e.target.value.replace(/-/g, "") || todayYmd())
          }
        />
      </div>

      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          className="min-w-0 flex-1 rounded-lg border border-ork-korail bg-ork-korail px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          disabled={loading}
          onClick={() => {
            lastAutoSearchKeyRef.current = null;
            void search();
          }}
        >
          {loading ? "조회 중…" : trains.length > 0 ? "다시 조회" : "열차 시간표 조회"}
        </button>
        {showReset && onReset ? (
          <button
            type="button"
            className="shrink-0 rounded-lg border border-ork-border bg-white px-3 py-2.5 text-sm font-semibold text-[#1b2430] hover:bg-[#f8fafc]"
            onClick={handleReset}
          >
            초기화
          </button>
        ) : null}
      </div>

      {error ? (
        <p className="shrink-0 text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}

      {dep && arr && trains.length > 0 ? (
        <div
          ref={mobileResultsAnchorRef}
          className="sticky top-0 z-[2] shrink-0 border-b border-ork-border/80 bg-white py-2"
        >
          <p className="min-w-0 text-sm font-medium text-[#1b2430]">
            {dep.name} → {arr.name} · {trains.length}편
          </p>
        </div>
      ) : null}

      <div
        className={
          mobileSheet ? undefined : "min-h-0 flex-1 overflow-y-auto"
        }
      >
        {trains.length > 0 ? (
          <ul className="divide-y divide-ork-border text-sm">
            {trains.map((t) => (
              <li key={`${t.trainNo}-${t.depTime}`} className="py-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-[#1b2430]">
                    {t.grade} {t.trainNo}
                  </span>
                  {t.durationMin != null ? (
                    <span className="text-xs text-ork-muted">{t.durationMin}분</span>
                  ) : null}
                </div>
                <div className="mt-0.5 tabular-nums text-ork-muted">
                  {t.depTime} 출발 → {t.arrTime} 도착
                </div>
              </li>
            ))}
          </ul>
        ) : loading && dep && arr ? (
          <p className="text-sm text-ork-muted">열차 시간표 조회 중…</p>
        ) : null}
      </div>
    </div>
  );
}