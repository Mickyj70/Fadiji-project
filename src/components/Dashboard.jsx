import { useEffect, useMemo, useState } from "react";
import { LogOut, Moon, Search, Sun, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import {
  TOPICS,
  countByState,
  countOverTime,
  filterReports,
  formatDate,
  useReports,
} from "../lib/reports";
import { STATES } from "../lib/states";
import NigeriaMap from "./NigeriaMap";
import ReportList from "./ReportList";
import TrendChart from "./TrendChart";
import TweetChecker from "./TweetChecker";

export default function DashboardPage() {
  const navigate = useNavigate();
  const { reports, status } = useReports();

  const [selectedState, setSelectedState] = useState(null);
  const [year, setYear] = useState(null);
  const [topic, setTopic] = useState("all");
  const [query, setQuery] = useState("");

  // Newest year first. The dashboard opens on the most recent one.
  const years = useMemo(
    () => [...new Set(reports.map((r) => r.date.slice(0, 4)))].sort().reverse(),
    [reports]
  );
  const activeYear = year ?? years[0] ?? "all";

  // The map and figures cover every state. The list and trend follow the selected one.
  const filtered = useMemo(
    () => filterReports(reports, { year: activeYear, topic, query }),
    [reports, activeYear, topic, query]
  );
  const counts = useMemo(() => countByState(filtered), [filtered]);
  const inState = useMemo(
    () =>
      selectedState
        ? filtered.filter((r) => r.states.includes(selectedState))
        : filtered,
    [filtered, selectedState]
  );
  const topState = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];

  const toggleState = (state) =>
    setSelectedState((current) => (current === state ? null : state));

  const period = activeYear === "all" ? "all years" : activeYear;
  const place = selectedState ?? "Nigeria";
  // Theme state (persist + toggle <html>.dark)
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem("theme");
    if (saved) return saved === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/signin");
  };

  return (
    <div className="dash flex min-h-dvh flex-col bg-white text-gray-900 fit:h-dvh fit:overflow-hidden dark:bg-gray-950 dark:text-gray-100">
      <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-gray-200 px-4 py-2.5 lg:px-6 dark:border-gray-800">
        <a href="/" className="mr-2 flex items-center gap-2">
          <img src="/lassa-icon.png" alt="" className="h-6 w-6" />
          <h1 className="text-base font-semibold">LassaLens</h1>
        </a>

        <div className="order-last flex w-full flex-wrap items-center gap-2 lg:order-none lg:w-auto lg:flex-1">
          <div className="relative w-full sm:w-auto sm:flex-1 lg:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-gray-500 dark:text-gray-400" />
            <input
              type="search"
              aria-label="Search reports"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search reports"
              className={`${CONTROL} w-full pr-2 pl-8 placeholder:text-gray-500 dark:placeholder:text-gray-400`}
            />
          </div>
          <select
            aria-label="Year"
            value={activeYear}
            onChange={(e) => setYear(e.target.value)}
            className={`${CONTROL} px-2`}
          >
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
            <option value="all">All years</option>
          </select>
          <select
            aria-label="State"
            value={selectedState ?? ""}
            onChange={(e) => setSelectedState(e.target.value || null)}
            className={`${CONTROL} px-2`}
          >
            <option value="">All states</option>
            {STATES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <div
            role="group"
            aria-label="What the report mentions"
            className="flex rounded-lg bg-gray-100 p-0.5 dark:bg-gray-900"
          >
            {TOPICS.map((t) => (
              <button
                key={t.id}
                aria-pressed={topic === t.id}
                onClick={() => setTopic(t.id)}
                className={`cursor-pointer rounded-md px-2.5 py-1.5 text-sm ${
                  topic === t.id
                    ? "bg-white font-medium text-emerald-800 shadow-sm dark:bg-gray-700 dark:text-white"
                    : "text-gray-700 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={() => setDark((d) => !d)}
            aria-label={dark ? "Use light mode" : "Use dark mode"}
            title={dark ? "Use light mode" : "Use dark mode"}
            className={ICON_BUTTON}
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            onClick={handleSignOut}
            aria-label="Sign out"
            title="Sign out"
            className={ICON_BUTTON}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_380px] fit:min-h-0 fit:grid-rows-[minmax(0,1fr)]">
        {/* Figures, map and trend */}
        <div className="flex min-w-0 flex-col gap-4 p-4 lg:px-6 fit:min-h-0">
          <div className="flex min-h-7 flex-wrap items-center gap-x-5 gap-y-1 text-sm text-gray-600 dark:text-gray-400">
            {status === "ready" && (
              <>
                <Figure value={filtered.length.toLocaleString()}>
                  {filtered.length === 1 ? "report" : "reports"}, {period}
                </Figure>
                <Figure value={Object.keys(counts).length}>states mentioned</Figure>
                {topState && (
                  <Figure value={topState[0]}>
                    most mentioned ({topState[1].toLocaleString()})
                  </Figure>
                )}
                {filtered[0] && (
                  <Figure value={formatDate(filtered[0].date)}>latest</Figure>
                )}
              </>
            )}
          </div>

          <div className="fit:min-h-0 fit:flex-1">
            <NigeriaMap
              counts={counts}
              selectedState={selectedState}
              onStateClick={toggleState}
            />
          </div>

          <TrendChart
            title={`Reports per ${activeYear === "all" ? "year" : "month"}, ${place}, ${period}`}
            points={countOverTime(inState, activeYear, years)}
          />

          <p className="text-xs text-gray-600 dark:text-gray-400">
            Counts are tweets that report Lassa fever activity, not confirmed
            cases. For official case figures, see the{" "}
            <a
              href="https://ncdc.gov.ng/diseases/sitreps"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-emerald-700 underline dark:text-emerald-400"
            >
              NCDC situation reports
            </a>
            .
          </p>
        </div>

        {/* Model and report list. On big screens, only the list scrolls. */}
        <aside className="flex min-w-0 flex-col border-t border-gray-200 lg:border-t-0 lg:border-l fit:min-h-0 dark:border-gray-800">
          <TweetChecker onStateSelect={setSelectedState} />

          <div className="flex shrink-0 items-center justify-between gap-2 border-y border-gray-200 px-5 py-2.5 text-sm dark:border-gray-800">
            <h2 className="font-medium">
              {selectedState ? `${selectedState} reports` : "Reports"}
            </h2>
            <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
              {selectedState && (
                <button
                  onClick={() => setSelectedState(null)}
                  className="flex cursor-pointer items-center gap-1 text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  <X className="h-3.5 w-3.5" />
                  Show all states
                </button>
              )}
              {status === "ready" && inState.length.toLocaleString()}
            </div>
          </div>
          {/* A new key starts the list at the top whenever the filters change */}
          <div
            key={`${selectedState}|${activeYear}|${topic}|${query}`}
            role="region"
            aria-label="Reports"
            tabIndex={0}
            className="-outline-offset-2! fit:min-h-0 fit:flex-1 fit:overflow-y-auto fit:overscroll-contain"
          >
            <ReportList reports={inState} status={status} />
          </div>
        </aside>
      </main>
    </div>
  );
}

const CONTROL =
  "h-9 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";
const ICON_BUTTON =
  "cursor-pointer rounded-lg p-2.5 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800";

function Figure({ value, children }) {
  return (
    <span>
      <span className="font-semibold text-gray-900 dark:text-gray-100">{value}</span>{" "}
      {children}
    </span>
  );
}
