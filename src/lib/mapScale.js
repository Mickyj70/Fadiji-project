// Light to dark, so more reports always looks stronger.
const COLORS = ["#fed7aa", "#fb923c", "#ea580c", "#9a3412"];
export const EMPTY_COLOR = "#e5e7eb";

/** Splits 1..max into up to four bands with round edges. */
export function buildScale(counts) {
  const max = Math.max(0, ...Object.values(counts));
  if (!max) return [];
  if (max <= 4) {
    return Array.from({ length: max }, (_, i) => ({
      from: i + 1,
      to: i + 1,
      color: COLORS[i],
    }));
  }
  const round = (n) => {
    const step = n < 10 ? 1 : n < 100 ? 5 : 25;
    return Math.max(1, Math.round(n / step) * step);
  };
  const edges = [...new Set([round(max * 0.08), round(max * 0.25), round(max * 0.55)])]
    .filter((e) => e < max);
  const starts = [1, ...edges.map((e) => e + 1)];
  return starts.map((from, i) => ({
    from,
    to: starts[i + 1] ? starts[i + 1] - 1 : max,
    color: COLORS[i],
  }));
}

export const colorFor = (scale, count) =>
  scale.find((band) => count >= band.from && count <= band.to)?.color ?? EMPTY_COLOR;
