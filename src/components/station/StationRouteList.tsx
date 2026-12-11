import {
  stationRouteLines,
  type StationRouteLine,
} from "@/lib/station-callout";
import type { RailRoute } from "@/types/rail";

type StationRouteListProps = {
  routes: RailRoute[];
  max?: number;
  className?: string;
};

export function StationRouteList({
  routes,
  max = 10,
  className = "",
}: StationRouteListProps) {
  const lines = stationRouteLines(routes);
  const shown = lines.slice(0, max);
  const extra = lines.length - shown.length;

  if (shown.length === 0) {
    return (
      <p className={`station-callout__routes-empty ${className}`.trim()}>
        연결 노선 정보 없음
      </p>
    );
  }

  return (
    <div className={`station-callout__routes-block ${className}`.trim()}>
      <p className="station-callout__routes-label">경유 노선</p>
      <ul className="station-callout__routes">
        {shown.map((line) => (
          <StationRouteRow key={line.id} line={line} />
        ))}
      </ul>
      {extra > 0 ? (
        <p className="station-callout__routes-more">외 {extra}개 노선</p>
      ) : null}
    </div>
  );
}

function StationRouteRow({ line }: { line: StationRouteLine }) {
  return (
    <li className="station-callout__route-item">
      <span
        className="station-callout__route-swatch"
        style={{ backgroundColor: line.color }}
        aria-hidden
      />
      <span className="station-callout__route-name">{line.label}</span>
    </li>
  );
}