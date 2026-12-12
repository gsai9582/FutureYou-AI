# Planner API

Use the [full-stack host](https://futureyou-gowtham-api.embarko.app/) or a local Node process. All planner calls require `X-Planner: 1`. Send JSON bodies with `Content-Type: application/json`. The maximum body is 4096 bytes.

## Try a local preview

```sh
curl -sS http://localhost:3000/api/preview -H "Content-Type: application/json" -H "X-Planner: 1" --data @example-plan.json
```

In PowerShell use `curl.exe` with `--data "@example-plan.json"`. The [sample](example-plan.json) selects ML Engineer with Python and SQL. Four skills remain, giving 24 weeks at six hours a week and 18 weeks at eight hours.

## Required fields

| Key | Accepted values |
| --- | --- |
| role | 0 ML Engineer, 1 Full Stack Developer, 2 Data Analyst, 3 Cloud Engineer, 4 Product Designer |
| hours | Integer from 2 to 20 inclusive |
| known | Array of exact skill names from [planner.js](planner.js). Duplicates are removed |
| year | 0 through 4 for years one through five |
| topic | 0 campus events, 1 sports matches, 2 live concerts, 3 local tours |
| level | Undergraduate, School student, Postgraduate or Graduate |

POST /api/preview and PUT /api/plan return the normalized plan, five task strings in `tasks`, the `missing` skills, `weeks` and `alternativeWeeks`. The alternative adds two hours unless the current budget exceeds 18, when it subtracts two.

PUT creates or replaces the browser's record and sends an HTTP-only fyplan cookie. Keep cookies enabled on subsequent calls. GET /api/plan returns `{"plan":null}` when absent or expired, otherwise the saved settings under plan. DELETE /api/plan expires the cookie and returns `{"plan":null}`. GET /api/health requires no planner header and returns `{"ok":true}`.

## Errors

JSON failures contain an error message. Handle 400 for invalid settings or malformed JSON, 403 for a missing planner header, 404 for an unknown route, 405 for an unsupported planner method, 413 for an oversized body, 415 for the wrong media type and 500 for a server error.

## Storage

The plans table holds a SHA-256 digest of a random browser token as its primary key, normalized settings as JSON and an expiry in epoch milliseconds. A save renews the 30-day period. Reads exclude expired rows immediately. Startup and hourly cleanup remove expired rows. Anyone with the browser cookie can access its plan. The planner header does not authenticate a user.
