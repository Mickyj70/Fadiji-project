import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, ChevronDown, Moon, Search, Sun } from "lucide-react";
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

const NAV = [
  { label: "Check a tweet", href: "#check" },
  { label: "Reports", href: "#reports" },
];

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
  const stats = [
    { label: `Related reports, ${period}`, value: filtered.length.toLocaleString() },
    { label: "States mentioned", value: Object.keys(counts).length },
    {
      label: topState ? `Most mentioned, ${topState[1]} reports` : "Most mentioned",
      value: topState?.[0] ?? "None",
    },
    {
      label: "Latest report",
      value: filtered[0] ? formatDate(filtered[0].date) : "None",
    },
  ];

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

  // Profile menu
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target))
        setMenuOpen(false);
    };
    if (menuOpen) document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [menuOpen]);

  // Supabase sign out (unchanged)
  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/signin");
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* HEADER */}
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur dark:border-gray-800 dark:bg-gray-900/90">
        <div className="w-full px-3 py-2 sm:px-4">
          <div className="flex items-center justify-between gap-2">
            {/* Left: logo + search */}
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex items-center gap-2 shrink-0">
                <img
                  src="/lassa-icon.png"
                  alt="Lassa Lens"
                  className="w-6 h-6"
                />
                <span className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  <a href="/">LassaLens</a>
                </span>
              </div>
              <div className="relative hidden min-w-[180px] max-w-[300px] flex-1 sm:block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-2.5 -translate-y-1/2 text-gray-400" />
                <input
                  type="search"
                  aria-label="Search reports"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search reports"
                  className="w-full rounded-lg border border-gray-300 bg-white pl-9 pr-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                />
              </div>
            </div>

            {/* Middle tabs (desktop) — force light bg to be transparent */}
            <nav className="hidden md:flex flex-nowrap items-center gap-5 whitespace-nowrap text-sm">
              {NAV.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="text-black hover:text-emerald-600 dark:text-gray-300 dark:hover:text-emerald-400"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            {/* Right cluster */}
            <div className="flex items-center gap-1">
              {/* Icons-only theme toggle */}
              <div className="flex items-center gap-1 rounded-full border border-gray-300 bg-transparent p-1 dark:border-gray-700 ">
                <button
                  title="Light"
                  aria-label="Light"
                  onClick={() => {
                    document.documentElement.classList.remove("dark");
                    localStorage.setItem("theme", "light");
                    setDark(false);
                  }}
                  className={`rounded-full p-1.5 transition ${
                    !dark
                      ? "bg-white text-emerald-600 shadow-sm dark:bg-gray-900 dark:text-emerald-400"
                      : "bg-transparent text-gray-600 hover:text-gray-800 dark:text-gray-300"
                  }`}
                >
                  <Sun className="h-4 w-4" />
                </button>
                <button
                  title="Dark"
                  aria-label="Dark"
                  onClick={() => {
                    document.documentElement.classList.add("dark");
                    localStorage.setItem("theme", "dark");
                    setDark(true);
                  }}
                  className={`rounded-full p-1.5 transition ${
                    dark
                      ? "bg-dark text-emerald-600 shadow-sm dark:bg-black dark:text-emerald-400"
                      : "bg-transparent text-gray-600 hover:text-gray-800 dark:text-gray-300"
                  }`}
                >
                  <Moon className="h-4 w-4" />
                </button>
              </div>

              <button
                className="relative rounded-full p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                title="Notifications"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-gray-900" />
              </button>

              {/* Avatar dropdown (includes mobile nav + Sign Out) */}
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen((s) => !s)}
                  className="flex items-center gap-2 rounded-full bg-transparent  p-1"
                >
                  <img
                    src="/profile-img.png"
                    alt="user"
                    className="h-7 w-7 rounded-full"
                  />
                  <ChevronDown className="hidden h-4 w-4 text-gray-500 sm:block" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 z-40 mt-2 w-52 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-800 dark:bg-gray-900">
                    {/* Mobile-only nav inside dropdown */}
                    <div className="md:hidden">
                      <div className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Navigation
                      </div>
                      {NAV.map((item) => (
                        <a
                          key={item.href}
                          href={item.href}
                          onClick={() => setMenuOpen(false)}
                          className="block w-full bg-transparent px-4 py-2 text-left text-sm text-black hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800"
                        >
                          {item.label}
                        </a>
                      ))}
                      <div className="my-1 h-px bg-gray-200 dark:bg-gray-800" />
                    </div>

                    <button className="block w-full bg-transparent px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800">
                      Profile
                    </button>
                    <button className="block w-full bg-transparent px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800">
                      Settings
                    </button>
                    <div className="my-1 h-px bg-gray-200 dark:bg-gray-800" />
                    <button
                      onClick={handleSignOut}
                      className="block w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mobile search */}
          <div className="mt-2 block sm:hidden">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                aria-label="Search reports"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search reports"
                className="w-full rounded-lg border border-gray-300 bg-white pl-9 pr-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              />
            </div>
          </div>
        </div>
      </header>

      {/* PAGE */}
      <main className="mx-auto max-w-[1200px] gap-5 px-3 py-5 lg:grid lg:grid-cols-3">
        <Filters
          years={years}
          year={activeYear}
          onYear={setYear}
          topic={topic}
          onTopic={setTopic}
          state={selectedState}
          onState={setSelectedState}
        />

        {/* LEFT: figures, map and trend */}
        <section className="min-w-0 lg:col-span-2">
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s) => (
              <div
                key={s.label}
                className="rounded-lg border border-emerald-200 bg-white p-4 shadow-sm dark:border-emerald-800/40 dark:bg-gray-900"
              >
                <div className="text-xl font-bold text-gray-900 dark:text-gray-100">
                  {status === "ready" ? s.value : "…"}
                </div>
                <div className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                  {s.label}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <NigeriaMap
              counts={counts}
              selectedState={selectedState}
              onStateClick={toggleState}
            />
            <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">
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

          <TrendChart
            title={`Reports per ${activeYear === "all" ? "year" : "month"}, ${place}, ${period}`}
            points={countOverTime(inState, activeYear, years)}
          />
        </section>

        {/* RIGHT: model and report list */}
        <aside className="mt-6 min-w-0 space-y-6 lg:mt-0">
          <TweetChecker onStateSelect={setSelectedState} />

          <section
            id="reports"
            className="scroll-mt-20 rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900"
          >
            <div className="flex items-center justify-between gap-2 border-b border-gray-200 px-4 py-3 dark:border-gray-800">
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                {selectedState ? `${selectedState} reports` : "Reports"}
              </h3>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {status === "ready" && inState.length.toLocaleString()}
              </span>
            </div>
            <ReportList
              key={`${selectedState}|${activeYear}|${topic}|${query}`}
              reports={inState}
              status={status}
            />
          </section>
        </aside>
      </main>
    </div>
  );
}

/* helpers */
const SELECT_CLASS =
  "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100";

function Filters({ years, year, onYear, topic, onTopic, state, onState }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 lg:col-span-3 lg:mb-0">
      <select
        aria-label="Year"
        value={year}
        onChange={(e) => onYear(e.target.value)}
        className={SELECT_CLASS}
      >
        {years.map((y) => (
          <option key={y}>{y}</option>
        ))}
        <option value="all">All years</option>
      </select>
      <select
        aria-label="State"
        value={state ?? ""}
        onChange={(e) => onState(e.target.value || null)}
        className={SELECT_CLASS}
      >
        <option value="">All states</option>
        {STATES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <div role="group" aria-label="What the report mentions" className="flex flex-wrap gap-2">
        {TOPICS.map((t) => (
          <button
            key={t.id}
            aria-pressed={topic === t.id}
            onClick={() => onTopic(t.id)}
            className={`rounded-lg border px-3 py-2 text-sm ${
              topic === t.id
                ? "border-emerald-700 bg-emerald-700 text-white"
                : "border-gray-300 bg-white text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}
