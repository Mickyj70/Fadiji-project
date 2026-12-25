// Turns the labelled tweet spreadsheet (saved as CSV) into the files the web app reads.
//
//   npm run build:reports -- path/to/labelled.csv
//
// Columns it needs: url, created_at, text, user_screen_name, Suggestion, States.
// Only rows with Suggestion "related?" and at least one Nigerian state are kept.
import { readFileSync, writeFileSync } from "node:fs";
import { toState } from "../src/lib/states.js";

const input = process.argv[2];
if (!input) {
  console.error("Usage: npm run build:reports -- path/to/labelled.csv");
  process.exit(1);
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') cell += text[i++];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n") {
      row.push(cell.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return rows;
}

const decode = (s) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

// Long round-ups mention Lassa halfway down, so start those near the mention.
function excerpt(text) {
  const at = text.search(/lassa/i);
  if (at <= 200) return text.slice(0, 600);
  const start = text.indexOf(" ", at - 80) + 1;
  return `… ${text.slice(start, start + 600)}`;
}

const [header, ...rows] = parseCsv(readFileSync(input, "utf8").replace(/^\uFEFF/, ""));
const column = Object.fromEntries(header.map((name, i) => [name.trim(), i]));
const needed = ["url", "created_at", "text", "user_screen_name", "Suggestion", "States"];
const missing = needed.filter((name) => !(name in column));
if (missing.length) {
  console.error(`The CSV is missing these columns: ${missing.join(", ")}`);
  process.exit(1);
}

const reports = [];
for (const r of rows) {
  if (r[column.Suggestion]?.trim().toLowerCase() !== "related?") continue;
  const states = [...new Set(r[column.States].split(/[;,]/).map(toState).filter(Boolean))];
  if (!states.length) continue;
  // Taken from the link, because spreadsheets turn long IDs into 9.48451E+17.
  const id = r[column.url].match(/\/status\/(\d+)/)?.[1];
  if (!id) continue;
  reports.push({
    id,
    date: r[column.created_at].slice(0, 10),
    user: r[column.user_screen_name],
    states,
    text: excerpt(decode(r[column.text]).trim()),
  });
}
reports.sort((a, b) => b.date.localeCompare(a.date));

if (!reports.length) {
  console.error('No rows have Suggestion "related?" and a Nigerian state. Nothing was written.');
  process.exit(1);
}

const latest = reports[0].date;
const earliest = reports.at(-1).date;
const perState = {};
for (const s of reports.flatMap((r) => r.states)) perState[s] = (perState[s] || 0) + 1;

const save = (name, data) =>
  writeFileSync(new URL(`../public/${name}`, import.meta.url), JSON.stringify(data));
save("reports.json", reports);
save("report-summary.json", {
  total: reports.length,
  latestYear: reports.filter((r) => r.date.startsWith(latest.slice(0, 4))).length,
  states: Object.keys(perState).length,
  topState: Object.entries(perState).sort((a, b) => b[1] - a[1])[0][0],
  earliest,
  latest,
});
console.log(`Wrote ${reports.length} reports, ${earliest} to ${latest}.`);
