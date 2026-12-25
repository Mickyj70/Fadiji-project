# LassaLens

A dashboard of tweets that report Lassa fever activity in Nigeria, by state and over time. It also has a checker that sends a tweet to the Lassa fever model and shows whether it is related, and where.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env` and fill in your Supabase URL and anon key.
3. `npm run dev`

## Deploy to Vercel

Add the three variables from `.env.example` under Project Settings > Environment Variables, then deploy.

## How it fits together

| Part | What it does |
| --- | --- |
| `api/predict.js` | Passes tweets from the app to the model API. Runs on Vercel, and locally through `vite.config.js`. |
| `public/reports.json` | The labelled tweets that the dashboard shows. |
| `public/report-summary.json` | The figures on the landing page. |
| `scripts/build-reports.mjs` | Makes both files from the labelled spreadsheet. |
| `src/lib/states.js` | One spelling for each state. |

## Update the data

Save the labelled spreadsheet as CSV, then run:

```
npm run build:reports -- path/to/labelled.csv
```

It needs the columns `url`, `created_at`, `text`, `user_screen_name`, `Suggestion` and `States`, and keeps the rows marked `related?` that name a state.
