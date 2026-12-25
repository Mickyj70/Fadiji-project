import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, X, XCircle } from "lucide-react";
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
    <section className="px-5 py-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-gray-900 dark:text-gray-100">
          Check a tweet
        </h2>
        <span className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
          <span
            className={`h-1.5 w-1.5 rounded-full ${awake ? "bg-emerald-500" : "bg-gray-400"}`}
          />
          {awake ? "Model ready" : "Model waking up"}
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-2.5 rounded-lg border border-gray-300 bg-white focus-within:border-emerald-600 focus-within:ring-1 focus-within:ring-emerald-600 dark:border-gray-700 dark:bg-gray-900"
      >
        <textarea
          aria-label="Tweet or headline to check"
          rows={2}
          maxLength={MAX_LENGTH}
          value={tweet}
          onChange={(e) => setTweet(e.target.value)}
          placeholder="Paste a tweet or headline to see if it reports Lassa fever activity, and where"
          className="block w-full resize-none bg-transparent px-3 pt-2.5 text-sm text-gray-900 placeholder:text-gray-500 focus-visible:outline-none! dark:text-gray-100 dark:placeholder:text-gray-400"
        />
        <div className="flex justify-end p-2">
          <button
            type="submit"
            disabled={checking || !tweet.trim()}
            className="flex cursor-pointer items-center gap-1.5 rounded-md bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500 dark:disabled:bg-gray-800 dark:disabled:text-gray-400"
          >
            {checking && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {checking ? "Checking" : "Check"}
          </button>
        </div>
      </form>

      <div aria-live="polite" className="text-sm">
        {checking && (
          <p className="mt-2.5 text-gray-600 dark:text-gray-400">
            {awake
              ? "This usually takes about 10 seconds."
              : "The model is waking up, so this can take up to a minute."}
          </p>
        )}

        {error && <p className="mt-2.5 text-red-700 dark:text-red-400">{error}</p>}

        {result && (
          <div className="mt-2.5 flex items-start gap-2">
            {result.is_relevant ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-gray-500 dark:text-gray-400" />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-medium text-gray-900 dark:text-gray-100">
                {result.is_relevant
                  ? "Related to Lassa fever activity"
                  : "Unrelated to Lassa fever activity"}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Probability that it is related: {(result.score * 100).toFixed(1)}%
              </p>
              {result.is_relevant &&
                (states.length ? (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
                    Show on map:
                    {states.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => onStateSelect(s)}
                        className="cursor-pointer rounded-md bg-emerald-50 px-2 py-1 font-medium text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300 dark:hover:bg-emerald-900"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    {result.location
                      ? `Location: ${result.location}. No Nigerian state named.`
                      : "No Nigerian state named."}
                  </p>
                ))}
            </div>
            <button
              type="button"
              aria-label="Clear result"
              onClick={() => setResult(null)}
              className="cursor-pointer rounded-md p-1 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
