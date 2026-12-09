"use client";

/** 코레일 2026.01.01 노선도 범례 요약 (Phase B) */
export function KorailOfficialLegend() {
  return (
    <details className="ork-korail-legend">
      <summary className="ork-korail-legend__summary">노선도 범례</summary>
      <ul className="ork-korail-legend__list" aria-label="코레일 노선도 범례">
        <LegendLine
          swatchClass="ork-korail-legend__line--hsr"
          label="고속열차 운행구간 (KTX·SRT)"
        />
        <LegendLine
          swatchClass="ork-korail-legend__line--conventional"
          label="일반 여객선"
        />
        <LegendLine
          swatchClass="ork-korail-legend__line--planned"
          label="공사·계획 (점선)"
        />
        <LegendStation kind="major" label="주요·관리역" />
        <LegendStation kind="stop" label="일반 정차역" />
      </ul>
      <p className="ork-korail-legend__foot">
        기준: 코레일 철도노선도 2026.01.01
      </p>
    </details>
  );
}

function LegendLine({
  swatchClass,
  label,
}: {
  swatchClass: string;
  label: string;
}) {
  return (
    <li className="ork-korail-legend__item">
      <span className={`ork-korail-legend__line ${swatchClass}`} aria-hidden />
      <span>{label}</span>
    </li>
  );
}

function LegendStation({
  kind,
  label,
}: {
  kind: "major" | "stop";
  label: string;
}) {
  return (
    <li className="ork-korail-legend__item">
      <span
        className={
          kind === "major"
            ? "ork-korail-legend__station ork-korail-legend__station--major"
            : "ork-korail-legend__station"
        }
        aria-hidden
      />
      <span>{label}</span>
    </li>
  );
}