import { useMemo } from "react";
import { MapContainer, TileLayer, GeoJSON } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import * as topojson from "topojson-client";
import nigeriaTopoJSON from "../../public/nigeria-states.json";
import { buildScale, colorFor, EMPTY_COLOR } from "../lib/mapScale";
import { toState } from "../lib/states";

const nigeria = topojson.feature(
  nigeriaTopoJSON,
  nigeriaTopoJSON.objects.NGA_adm1
);
// The file also has a "Water body" shape (Lake Chad), which isn't a state.
nigeria.features = nigeria.features.filter((f) => toState(f.properties.NAME_1));

const plural = (n) => `${n} ${n === 1 ? "report" : "reports"}`;

export default function NigeriaMap({ counts, selectedState, onStateClick }) {
  const scale = useMemo(() => buildScale(counts), [counts]);

  const style = (feature) => {
    const state = toState(feature.properties.NAME_1);
    const selected = state === selectedState;
    return {
      fillColor: colorFor(scale, counts[state] || 0),
      fillOpacity: 0.85,
      color: selected ? "#047857" : "#6b7280",
      weight: selected ? 4 : 1,
    };
  };

  const onEachFeature = (feature, layer) => {
    const state = toState(feature.properties.NAME_1);
    layer.on({ click: () => onStateClick(state) });
    layer.bindTooltip(
      `<strong>${state}</strong><br/>${plural(counts[state] || 0)}`,
      { sticky: true }
    );
    if (state === selectedState) layer.on("add", () => layer.bringToFront());
  };

  return (
    <div className="text-black dark:text-white">
      <h3 className="text-lg font-semibold">Lassa fever reports by state</h3>
      <div className="mt-2 mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <LegendItem color={EMPTY_COLOR} label="None" />
        {scale.map((b) => (
          <LegendItem
            key={b.from}
            color={b.color}
            label={b.from === b.to ? `${b.from}` : `${b.from} to ${b.to}`}
          />
        ))}
      </div>
      <MapContainer
        className="z-0"
        style={{ height: "450px", width: "100%", borderRadius: "0.5rem" }}
        center={[9.082, 8.6753]}
        zoom={6}
        scrollWheelZoom={false}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        {/* Leaflet binds tooltips once, so redraw when the numbers change */}
        <GeoJSON
          key={`${selectedState}|${JSON.stringify(counts)}`}
          data={nigeria}
          style={style}
          onEachFeature={onEachFeature}
        />
      </MapContainer>
    </div>
  );
}

function LegendItem({ color, label }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        className="h-4 w-4 rounded border border-gray-400"
        style={{ backgroundColor: color }}
      />
      {label}
    </span>
  );
}
