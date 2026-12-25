import { useState } from "react";
import { formatDate } from "../lib/reports";

const PAGE = 8;

export default function ReportList({ reports, status }) {
  const [shown, setShown] = useState(PAGE);

  if (status !== "ready" || !reports.length) {
    const message = {
      loading: "Loading reports",
      error: "The reports couldn't be loaded. Refresh the page to try again.",
      ready: "No reports match. Try another year, state or search.",
    }[status];
    return (
      <p className="px-4 py-8 text-center text-sm text-gray-600 dark:text-gray-400">
        {message}
      </p>
    );
  }

  return (
    <>
      <ul className="divide-y divide-gray-200 dark:divide-gray-800">
        {reports.slice(0, shown).map((r) => (
          <li key={r.id} className="px-4 py-3">
            <div className="flex items-center justify-between gap-2 text-xs text-gray-600 dark:text-gray-400">
              <span className="truncate font-medium text-gray-800 dark:text-gray-200">
                {r.user ? `@${r.user}` : "Account not recorded"}
              </span>
              <span className="shrink-0">{formatDate(r.date)}</span>
            </div>
            <p className="mt-1 line-clamp-4 text-sm break-words text-gray-800 dark:text-gray-200">
              {r.text}
            </p>
            <div className="mt-2 flex items-center justify-between gap-2 text-xs">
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
      {shown < reports.length && (
        <div className="border-t border-gray-200 p-3 dark:border-gray-800">
          <button
            onClick={() => setShown((n) => n + PAGE)}
            className="w-full rounded-lg border border-gray-300 text-sm text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Show more
          </button>
        </div>
      )}
    </>
  );
}
