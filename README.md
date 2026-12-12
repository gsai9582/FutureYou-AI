# FutureYou AI

[Open FutureYou](https://futureyou-gowtham.embarko.app/) | [Full-stack host](https://futureyou-gowtham-api.embarko.app/) | [Watch the demo](https://www.youtube.com/shorts/F5YzQfGJZd8)

FutureYou helps students explore how the skills they already have and the time they can commit each week shape a five-year learning plan.

[API examples](API.md) · [Deployment and backups](DEPLOYMENT.md) · [Contributing](CONTRIBUTING.md)

## Try it

1. Edit the sample profile to choose your education level and interests.
2. Choose ML Engineer, Full Stack Developer, Data Analyst, Cloud Engineer or Product Designer.
3. Select the skills you already know and adjust your weekly practice hours.
4. Compare paths, explore each year and download a PNG roadmap card.
5. Save a plan, refresh the page and choose **Restore plan** in the same browser on the same site.

## How the estimate works

Each role has six foundational skills. The planner assumes 36 hours of practice per missing skill and rounds up to the nearest full week. For example, four missing skills at six hours per week give 24 weeks of practice.

The app uses fixed paths and a transparent calculation. It was built with AI assistance and uses a shared JavaScript calculation module in the browser and on the server without an AI service. The estimates are illustrative and do not predict employment outcomes.

## Run the full app

Use Node.js 24 LTS. No external dependencies or API keys are needed.

```sh
git clone https://github.com/gsai9582/FutureYou-AI.git
cd FutureYou-AI
node server.js
```

Open http://localhost:3000 and choose **Save plan**. After reloading, use **Restore plan** to bring it back or **Delete saved plan** to remove it. Reset only clears the current view. To run the automated checks, use `node --test`.

You can also run `docker compose up --build --wait` from the project directory. The container uses a named SQLite volume.

## Architecture

```mermaid
flowchart LR
  UI["Browser · index.html"] -->|Instant estimate| Rules["Shared planner.js"]
  UI -->|Preview or saved plan| API["Node.js · server.js"]
  API -->|Validate and calculate| Rules
  API -->|Save, restore, delete| DB[("SQLite")]
```

The frontend renders a roadmap even when the API is offline. A preview validates the same settings on the server. Saving is optional. The [test suite](contract.test.js) covers the HTTP contract and expiry. [Integration tests](server.test.js) cover database restarts and saved plan updates.

## Backend

The Node HTTP server serves the frontend and uses built-in SQLite. The browser computes instant estimates using `planner.js` and asks the API for a validated preview. Opening the HTML with planner.js alongside it still supports local calculation without saving.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | /api/health | Health check |
| POST | /api/preview | Return five milestones, missing skills and practice estimates without saving |
| PUT | /api/plan | Save or replace one browser's plan |
| GET | /api/plan | Retrieve the current browser's plan or null |
| DELETE | /api/plan | Remove the plan and expire its cookie |

Send `X-Planner: 1` on planner requests. POST and PUT accept JSON up to 4 KB. Example using zero-based role, year and topic indexes:

```json
{"role":0,"hours":6,"known":["Python","SQL"],"year":0,"topic":0,"level":"Undergraduate"}
```

The first name stays in the tab. Saving writes the other settings to SQLite for 30 days from the last save. An HTTP-only cookie identifies the browser. The competition site uses a partitioned cookie, so saved plans may be separate on the two sites. Clearing cookies loses access. Anyone using that browser profile can restore the plan. There is no account or cross-device sync.

## Deployment

Run `npm start` on a Node 24 host with HTTPS, set `NODE_ENV=production` and mount a persistent writable directory at `DATA_DIR` (default ./data). The server uses `PORT` or 3000. Use one instance with local SQLite storage. Set request limits at the hosting proxy before opening the save API to public traffic. The competition URL serves index.html and planner.js. It connects to the full-stack host with credentialed requests. The server allows cross-origin access only from that competition URL. Other deployments use relative API paths. If saving is blocked by browser settings, open the full-stack host directly. Storage on an ephemeral host can reset on redeployment.

Built by Gowtham Sai Garnepudi for the Embarko Student Challenge.
