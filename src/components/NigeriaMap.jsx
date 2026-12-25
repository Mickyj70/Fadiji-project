import { useMemo, useState } from "react";
import * as topojson from "topojson-client";
import nigeriaTopoJSON from "../../public/nigeria-states.json";
import { buildScale, colorFor, EMPTY_COLOR } from "../lib/mapScale";
import { toState } from "../lib/states";

// Web Mercator, scaled so the country is about 1,200 units wide.
const project = ([lon, lat]) => [
  lon * 100,
  -Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * (18000 / Math.PI),
];

const { shapes, viewBox } = (() => {
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
  const ringPath = (ring) =>
    `M${ring
      .map((point) => {
        const [x, y] = project(point);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join("L")}Z`;

  const shapes = topojson
    .feature(nigeriaTopoJSON, nigeriaTopoJSON.objects.NGA_adm1)
    .features.map(({ properties, geometry }) => ({
      state: toState(properties.NAME_1),
      geometry,
    }))
    // The file also has a "Water body" shape (Lake Chad), which isn't a state.
    .filter(({ state }) => state)
    .map(({ state, geometry }) => {
      const polygons =
        geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
      return { state, d: polygons.flat().map(ringPath).join("") };
    });

  const pad = 8;
  return {
    shapes,
    viewBox: [
      minX - pad,
      minY - pad,
      maxX - minX + pad * 2,
      maxY - minY + pad * 2,
    ].join(" "),
  };
})();

const plural = (n) => `${n} ${n === 1 ? "report" : "reports"}`;

/** Click a state to select it. The State menu does the same for keyboard users. */
export default function NigeriaMap({ counts, selectedState, onStateClick }) {
  const scale = useMemo(() => buildScale(counts), [counts]);
  const [hover, setHover] = useState(null);

  const selected = shapes.find((s) => s.state === selectedState);

  const handleMove = (e) => {
    const state = e.target.dataset?.state;
    if (!state || e.pointerType === "touch") return setHover(null);
    const box = e.currentTarget.getBoundingClientRect();
    setHover({ state, x: e.clientX - box.left, y: e.clientY - box.top });
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className="relative min-h-0 flex-1"
        onPointerMove={handleMove}
        onPointerLeave={() => setHover(null)}
      >
        <svg
          viewBox={viewBox}
          role="img"
          aria-label="Map of Nigeria, shaded by the number of reports that name each state"
          className="h-auto w-full fit:absolute fit:inset-0 fit:h-full"
        >
          {shapes.map(({ state, d }) => (
            <path
              key={state}
              d={d}
              data-state={state}
              onClick={() => onStateClick(state)}
              className="cursor-pointer transition-opacity hover:opacity-80"
              style={{
                fill: colorFor(scale, counts[state] || 0),
                stroke: "var(--map-line)",
                strokeWidth: 1,
              }}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {/* Drawn last so its neighbours don't cover the outline */}
          {selected && (
            <path
              d={selected.d}
              className="pointer-events-none"
              style={{ fill: "none", stroke: "var(--map-selected)", strokeWidth: 2 }}
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
        {hover && (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md bg-gray-900 px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lg dark:bg-white dark:text-gray-900"
            style={{ left: hover.x, top: hover.y - 10 }}
          >
            <span className="font-semibold">{hover.state}</span>{" "}
            {plural(counts[hover.state] || 0)}
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-gray-400">
        <LegendItem color={EMPTY_COLOR} label="None" />
        {scale.map((b) => (
          <LegendItem
            key={b.from}
            color={b.color}
            label={b.from === b.to ? `${b.from}` : `${b.from} to ${b.to}`}
          />
        ))}
      </div>
    </div>
  );
}

function LegendItem({ color, label }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}
