"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  allTagoStations,
  searchTagoStations,
  tagoStationByNodeId,
  type TagoStationRow,
} from "@/lib/tago/stations-data";

export type TrainScheduleResult = {
  dep: TagoStationRow;
  arr: TagoStationRow;
  date: string;
  trains: TrainRow[];
};

export type TrainSchedulePanelProps = {
  initialDepNodeId?: string | null;
  initialArrNodeId?: string | null;
  initialDate?: string | null;
  autoSearch?: boolean;
  onJourneyResult?: (result: TrainScheduleResult) => void;
  resetToken?: number;
  onReset?: () => void;
  /** 지도 출발·도착 핀·경로 강조만 있는 경우 */
  mapJourneyActive?: boolean;
  /** 지도 경로 불가 등 — 출발·도착 초기화 후 패널 상단 안내 */
  panelNotice?: string | null;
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

function StationPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: TagoStationRow | null;
  onChange: (row: TagoStationRow | null) => void;
}) {
  const id = useId();
  const [q, setQ] = useState(value?.name ?? "");
  const [open, setOpen] = useState(false);
  const hits = useMemo(() => searchTagoStations(q, 12), [q]);

  useEffect(() => {
    setQ(value?.name ?? "");
  }, [value?.name, value?.nodeId]);

  const pick = (row: TagoStationRow) => {
    onChange(row);
    setQ(row.name);
    setOpen(false);
  };

  return (
    <div className="ork-field relative">
      <label className="ork-field-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type="search"
        className="ork-field-input w-full"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          if (!e.target.value) onChange(null);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="역명 검색"
        autoComplete="off"
      />
      {open && hits.length > 0 ? (
        <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-md border border-ork-border bg-white shadow-md">
          {hits.map((row) => (
            <li key={row.nodeId}>
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-sm hover:bg-ork-land"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(row)}
              >
                {row.name}
                {row.stationId ? null : (
                  <span className="ml-1 text-xs text-ork-muted">(지도 미연결)</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function TrainSchedulePanel({
  initialDepNodeId,
  initialArrNodeId,
  initialDate,
  autoSearch = false,
  onJourneyResult,
  resetToken = 0,
  onReset,
  mapJourneyActive = false,
  panelNotice = null,
}: TrainSchedulePanelProps) {
  const [dep, setDep] = useState<TagoStationRow | null>(() =>
    initialDepNodeId ? tagoStationByNodeId(initialDepNodeId) ?? null : null,
  );
  const [arr, setArr] = useState<TagoStationRow | null>(() =>
    initialArrNodeId ? tagoStationByNodeId(initialArrNodeId) ?? null : null,
  );
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trains, setTrains] = useState<TrainRow[]>([]);
  const autoRan = useRef(false);

  const search = useCallback(async () => {
    if (!date) return;
    if (!dep || !arr) {
      setError("출발역과 도착역을 선택하세요.");
      return;
    }
    if (dep.nodeId === arr.nodeId) {
      setError("출발역과 도착역이 같습니다.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        depPlaceId: dep.nodeId,
        arrPlaceId: arr.nodeId,
        date,
      });
      const res = await fetch(`/api/tago/schedules?${params}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "조회 실패");
      const list: TrainRow[] = (data.trains ?? []).map((t: TrainRow) => ({
        ...t,
        durationMin: durationMinutes(t.depTime, t.arrTime),
      }));
      setTrains(list);
      onJourneyResult?.({ dep, arr, date, trains: list });
    } catch (e) {
      setTrains([]);
      setError(e instanceof Error ? e.message : "조회 실패");
    } finally {
      setLoading(false);
    }
  }, [dep, arr, date, onJourneyResult]);

  useEffect(() => {
    if (!autoSearch || autoRan.current) return;
    if (!dep || !arr) return;
    autoRan.current = true;
    void search();
  }, [autoSearch, dep, arr, search]);

  useEffect(() => {
    if (initialDepNodeId) {
      const row = tagoStationByNodeId(initialDepNodeId);
      if (row) setDep(row);
    } else {
      setDep(null);
    }
  }, [initialDepNodeId]);

  useEffect(() => {
    if (initialArrNodeId) {
      const row = tagoStationByNodeId(initialArrNodeId);
      if (row) setArr(row);
    } else {
      setArr(null);
    }
  }, [initialArrNodeId]);

  useEffect(() => {
    setDate(initialDate ?? todayYmd());
  }, [initialDate]);

  useEffect(() => {
    if (resetToken === 0) return;
    setDep(null);
    setArr(null);
    setDate(todayYmd());
    setTrains([]);
    setError(null);
    setLoading(false);
    autoRan.current = false;
  }, [resetToken]);

  useEffect(() => {
    if (panelNotice) autoRan.current = false;
  }, [panelNotice]);

  const swap = () => {
    setDep(arr);
    setArr(dep);
    setTrains([]);
    setError(null);
  };

  const dateInputValue =
    date.length === 8
      ? `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`
      : "";

  const showReset = Boolean(
    dep || arr || trains.length > 0 || mapJourneyActive || panelNotice,
  );

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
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
        <StationPicker label="출발역" value={dep} onChange={setDep} />
        <button
          type="button"
          className="absolute right-0 top-[2.35rem] z-10 flex h-9 w-9 items-center justify-center rounded-full border border-ork-border bg-white text-ork-korail shadow-sm"
          aria-label="출발과 도착 바꾸기"
          onClick={swap}
        >
          ⇅
        </button>
        <StationPicker label="도착역" value={arr} onChange={setArr} />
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
          onClick={() => void search()}
        >
          {loading ? "조회 중…" : "열차 시간표 조회"}
        </button>
        {showReset && onReset ? (
          <button
            type="button"
            className="shrink-0 rounded-lg border border-ork-border bg-white px-3 py-2.5 text-sm font-semibold text-[#1b2430] hover:bg-[#f8fafc]"
            onClick={onReset}
          >
            경로 리셋
          </button>
        ) : null}
      </div>

      {error ? (
        <p className="shrink-0 text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}

      {dep && arr && trains.length > 0 ? (
        <div className="sticky top-0 z-[2] flex shrink-0 items-center justify-between gap-2 border-b border-ork-border/80 bg-white py-2">
          <p className="min-w-0 text-sm font-medium text-[#1b2430]">
            {dep.name} → {arr.name} · {trains.length}편
          </p>
          {onReset ? (
            <button
              type="button"
              className="shrink-0 rounded-lg border border-ork-border bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1b2430] hover:bg-[#f8fafc]"
              onClick={onReset}
            >
              경로 리셋
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto">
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
        ) : !loading && dep && arr && !error ? (
          <p className="text-sm text-ork-muted">조회 버튼을 눌러 시간표를 불러오세요.</p>
        ) : null}
      </div>
    </div>
  );
}