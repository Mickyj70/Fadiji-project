import { useEffect, useRef, useState } from "react";
import { formatDate } from "../lib/reports";

const PAGE = 20;

/** Loads more reports as the reader nears the end of the list. */
export default function ReportList({ reports, status }) {
  const [shown, setShown] = useState(PAGE);
  const nearEnd = useRef(null);
  const hasMore = shown < reports.length;

  useEffect(() => {
    if (!hasMore) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setShown((n) => n + PAGE);
    });
    observer.observe(nearEnd.current);
    return () => observer.disconnect();
  }, [hasMore, shown]);

  if (status !== "ready" || !reports.length) {
    const message = {
      loading: "Loading reports",
      error: "The reports couldn't be loaded. Refresh the page to try again.",
      ready: "No reports match. Try another year, state or search.",
    }[status];
    return (
      <p className="px-5 py-10 text-center text-sm text-gray-600 dark:text-gray-400">
        {message}
      </p>
    );
  }

  return (
    <div className="relative">
      <ul className="divide-y divide-gray-100 dark:divide-gray-800/70">
        {reports.slice(0, shown).map((r) => (
          <li key={r.id} className="px-5 py-3.5">
            <div className="flex items-baseline justify-between gap-2 text-xs text-gray-600 dark:text-gray-400">
              <span className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                {r.user ? `@${r.user}` : "Account not recorded"}
              </span>
              <span className="shrink-0">{formatDate(r.date)}</span>
            </div>
            <p className="mt-1 line-clamp-4 text-sm leading-relaxed break-words text-gray-700 dark:text-gray-300">
              {r.text}
            </p>
            <div className="mt-1.5 flex items-baseline justify-between gap-3 text-xs">
              <span className="text-gray-600 dark:text-gray-400">
                {r.states.join(", ")}
              </span>
              <a
                href={`https://x.com/i/status/${r.id}`}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 font-medium text-emerald-700 hover:underline dark:text-emerald-400"
              >
                View on X
              </a>
            </div>
          </li>
        ))}
      </ul>
      {hasMore && (
        <div
          ref={nearEnd}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 h-[600px] w-px"
        />
      )}
    </div>
  );
}
