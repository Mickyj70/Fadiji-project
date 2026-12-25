import { useState } from "react";

/** One bar per month (or per year). Hover or focus a bar to read its count. */
export default function TrendChart({ title, points }) {
  const [active, setActive] = useState(null);
  const max = Math.max(...points.map((p) => p.count), 1);
  const peak = points.findIndex((p) => p.count === max);

  return (
    <section>
      <h2 className="text-sm font-medium text-gray-900 dark:text-gray-100">{title}</h2>
      <div className="mt-1 flex h-28 items-end gap-1.5 border-b border-gray-200 fit:h-20 dark:border-gray-800">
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
              <span className="mb-0.5 text-xs font-medium text-gray-800 dark:text-gray-200">
                {p.count}
              </span>
            )}
            <div
              className={`w-full max-w-10 rounded-t-sm ${
                active === i
                  ? "bg-emerald-800 dark:bg-emerald-300"
                  : "bg-emerald-600 dark:bg-emerald-500"
              }`}
              style={{ height: `${(p.count / max) * 74}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1.5" aria-hidden="true">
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
