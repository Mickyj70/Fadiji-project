import { useState } from "react";

/** One bar per month (or per year). Hover or focus a bar to read its count. */
export default function TrendChart({ title, points }) {
  const [active, setActive] = useState(null);
  const max = Math.max(...points.map((p) => p.count), 1);
  const peak = points.findIndex((p) => p.count === max);

  return (
    <section className="mt-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <h3 className="font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
      <div className="mt-6 flex h-36 items-end gap-0.5 border-b border-gray-300 dark:border-gray-700">
        {points.map((p, i) => (
          <div
            key={p.label}
            role="img"
            tabIndex={0}
            aria-label={`${p.label}: ${p.count} reports`}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            className="flex h-full flex-1 flex-col items-center justify-end"
          >
            {(active === i || (active === null && peak === i && p.count > 0)) && (
              <span className="mb-1 text-xs font-medium text-gray-800 dark:text-gray-200">
                {p.count}
              </span>
            )}
            <div
              className={`w-full max-w-6 rounded-t ${
                active === i ? "bg-emerald-700 dark:bg-emerald-400" : "bg-emerald-600"
              }`}
              style={{ height: `${(p.count / max) * 82}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-0.5" aria-hidden="true">
        {points.map((p) => (
          <span
            key={p.label}
            className="flex-1 text-center text-xs text-gray-600 dark:text-gray-400"
          >
            {p.label}
          </span>
        ))}
      </div>
    </section>
  );
}
