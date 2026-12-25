import { useEffect, useState } from "react";

/** Loads the labelled tweets that public/reports.json holds. */
export function useReports() {
  const [reports, setReports] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let active = true;
    fetch("/reports.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setReports(data);
        setStatus("ready");
      })
      .catch((error) => {
        console.error("Could not load reports:", error);
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, []);

  return { reports, status };
}

export const TOPICS = [
  { id: "all", label: "All" },
  { id: "cases", label: "Cases", pattern: /\bcases?\b|confirm|infected|tested positive/i },
  { id: "suspected", label: "Suspected", pattern: /suspect/i },
  { id: "deaths", label: "Deaths", pattern: /\bdeaths?\b|\bdie[sd]?\b|\bdead\b|\bkill(s|ed)?\b|claims? .{0,25}li(fe|ves)|fatalit/i },
];

export function filterReports(reports, { year, topic, query }) {
  const pattern = TOPICS.find((t) => t.id === topic)?.pattern;
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return reports.filter((r) => {
    if (year !== "all" && !r.date.startsWith(year)) return false;
    // NFKC turns the bold "maths" letters some news accounts use into plain ones
    const text = r.text.normalize("NFKC");
    if (pattern && !pattern.test(text)) return false;
    if (!words.length) return true;
    const haystack = `${text} @${r.user} ${r.states.join(" ")}`.toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}

export function countByState(reports) {
  const counts = {};
  for (const r of reports) {
    for (const s of r.states) counts[s] = (counts[s] || 0) + 1;
  }
  return counts;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Reports per month for one year, or per year when every year is shown. */
export function countOverTime(reports, year, years) {
  if (year === "all") {
    return [...years].reverse().map((y) => ({
      label: y,
      count: reports.filter((r) => r.date.startsWith(y)).length,
    }));
  }
  return MONTHS.map((label, i) => ({
    label,
    count: reports.filter((r) => Number(r.date.slice(5, 7)) === i + 1).length,
  }));
}

export const formatDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
