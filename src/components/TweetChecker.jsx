import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { toState } from "../lib/states";

const MAX_LENGTH = 2000;

async function callModel(options) {
  const res = await fetch("/api/predict", options);
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    throw new Error(data?.error || "The model can't be reached right now.");
  }
  return data;
}

/** Lets someone paste a tweet and see what the Lassa fever model makes of it. */
export default function TweetChecker({ onStateSelect }) {
  const [tweet, setTweet] = useState("");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [awake, setAwake] = useState(false);

  // The API sleeps when nobody uses it, so wake it as soon as the page opens.
  useEffect(() => {
    let active = true;
    callModel()
      .then(() => active && setAwake(true))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setChecking(true);
    setResult(null);
    setError(null);
    try {
      const { results } = await callModel({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tweets: [tweet.trim()] }),
      });
      setResult(results[0]);
      setAwake(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setChecking(false);
    }
  };

  const states = result
    ? [...new Set(result.states.map(toState).filter(Boolean))]
    : [];

  return (
    <section
      id="check"
      className="scroll-mt-20 rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900"
    >
      <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
        <h3 className="font-semibold text-gray-900 dark:text-gray-100">
          Check a tweet
        </h3>
        <span className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
          <span
            className={`h-2 w-2 rounded-full ${awake ? "bg-emerald-500" : "bg-gray-400"}`}
          />
          {awake ? "Model ready" : "Model waking up"}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3 p-4">
        <label
          htmlFor="tweet"
          className="block text-sm text-gray-700 dark:text-gray-300"
        >
          Paste a tweet or headline to see if it reports Lassa fever activity,
          and where.
        </label>
        <textarea
          id="tweet"
          rows={4}
          maxLength={MAX_LENGTH}
          value={tweet}
          onChange={(e) => setTweet(e.target.value)}
          placeholder="Lassa fever kills two in Ondo, 15 suspected cases recorded"
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
        />
        <button
          type="submit"
          disabled={checking || !tweet.trim()}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {checking && <Loader2 className="h-4 w-4 animate-spin" />}
          {checking ? "Checking" : "Check tweet"}
        </button>

        <div aria-live="polite">
          {checking && (
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {awake
                ? "This usually takes about 10 seconds."
                : "The model is waking up, so this can take up to a minute."}
            </p>
          )}

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          )}

          {result && (
            <div className="space-y-3 rounded-lg border border-gray-200 p-3 text-sm dark:border-gray-800">
              <p className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                {result.is_relevant ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="h-5 w-5 shrink-0 text-gray-500" />
                )}
                {result.is_relevant
                  ? "Related to Lassa fever activity"
                  : "Unrelated to Lassa fever activity"}
              </p>
              <p className="text-gray-700 dark:text-gray-300">
                Probability that it is related: {(result.score * 100).toFixed(1)}%
              </p>
              {result.is_relevant &&
                (states.length ? (
                  <div className="flex flex-wrap items-center gap-2 text-gray-700 dark:text-gray-300">
                    Show on map:
                    {states.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => onStateSelect(s)}
                        className="rounded-full border border-emerald-600 px-3 py-1 text-sm text-emerald-800 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-700 dark:text-gray-300">
                    {result.location
                      ? `Location: ${result.location}. No Nigerian state named.`
                      : "No Nigerian state named."}
                  </p>
                ))}
            </div>
          )}
        </div>
      </form>
    </section>
  );
}
