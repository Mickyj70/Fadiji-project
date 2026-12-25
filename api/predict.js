// Server-side bridge between the web app and the Lassa fever model API.
// The browser only ever talks to /api/predict, so there are no CORS problems
// and the model's address (or a key, if one is added later) stays on the server.
//
//   GET  /api/predict                  -> wakes the model up and reports its status
//   POST /api/predict {tweets: [..]}   -> {results: [Prediction, ..]}

const API_URL = (
  process.env.LASSA_API_URL || "https://lassa-fever-api.onrender.com"
).replace(/\/+$/, "");

const MAX_TWEETS = 5; // the model needs roughly 4-8 seconds per tweet
const MAX_LENGTH = 2000;
const TIMEOUT_MS = 55_000;

export const config = { maxDuration: 60 };

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  let path = "/health";
  let options = {};

  if (req.method === "POST") {
    const tweets = req.body?.tweets;
    const valid =
      Array.isArray(tweets) &&
      tweets.length >= 1 &&
      tweets.length <= MAX_TWEETS &&
      tweets.every(
        (t) => typeof t === "string" && t.trim() && t.length <= MAX_LENGTH
      );
    if (!valid) {
      return res.status(400).json({
        error: `Send 1 to ${MAX_TWEETS} tweets, each up to ${MAX_LENGTH} characters.`,
      });
    }
    path = "/predict/batch";
    options = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tweets }),
    };
  }

  try {
    const upstream = await fetch(API_URL + path, {
      ...options,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!upstream.ok) {
      console.error(`Model API answered ${upstream.status} on ${path}`);
      return res.status(502).json({ error: "The model returned an error." });
    }
    return res.status(200).json(await upstream.json());
  } catch (error) {
    console.error("Model API request failed:", error);
    const timedOut = error.name === "TimeoutError";
    return res.status(timedOut ? 504 : 502).json({
      error: timedOut
        ? "The model took too long to answer. It may be waking up, so try again in a minute."
        : "The model can't be reached right now.",
    });
  }
}
