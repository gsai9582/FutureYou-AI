# Running FutureYou

Use a single Node.js process per SQLite volume. No credentials, external database or model service are required.

## Local container

With Docker Compose v2 installed, run these commands from the repository root.

```sh
docker compose up --build -d --wait
docker compose ps
docker compose logs --tail 40 planner
```

Open http://localhost:3000 and save a fictional plan. Run `docker compose up --force-recreate -d --wait`, refresh the page and choose **Restore plan**. The named volume persists when you run `docker compose down`. Removing that volume erases saved plans.

## Configuration

| Variable | Default | Scope |
| --- | --- | --- |
| PORT | 3000 | Native Node HTTP listener |
| DATA_DIR | ./data beside server.js | Native SQLite directory. Compose mounts its plans volume at /data |
| HOST_PORT | 3000 | Compose loopback port on the host |
| NODE_ENV | development in Compose | Set to production when accessed over HTTPS to require secure cookies |

Set variables in the shell or hosting panel. Native Node can load a local file with `node --env-file=.env server.js`. Keep .env out of Git. On a production host, terminate HTTPS at a reverse proxy, forward the original protocol, limit request rates and keep the application port private. The native server listens on all interfaces. Compose binds the host port to loopback.

## Release and recovery

1. Run the tests. Record the working commit and back up the SQLite volume while the service is stopped. Store backups privately and limit retention.
2. For an all-in-one host deploy package.json, server.js, planner.js and index.html together with Node 24. Start with `node server.js`. Mount writable persistent storage at DATA_DIR. The schema is created on first start.
3. Check `GET /api/health` for HTTP 200 and then exercise save, restore and delete with a test browser. The health route checks the process only.
4. For the existing split Embarko deployment publish the API first, then index.html and planner.js at the competition site. Keep the existing app types. The matching hostnames live in index.html and server.js. For a new single-host deployment the client uses relative API URLs. Review the trusted companion origin before reusing this code.
5. If checks fail, restore the previous code version. Restore a database backup only after checking schema compatibility and accounting for newer writes.

The current public deployment has been tested across browser refreshes. Verify the host's disk retention separately before relying on saved plans across deployments.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Save controls missing | Open the full-stack URL and check /api/health. File-only mode supports estimates only. |
| Restore unavailable | Use the same browser profile and hostname. Check cookies, the 30-day expiry and the mounted directory. |
| SQLite cannot open the database | Ensure the service user can write to the directory and the volume has space. |
| Port occupied | Change HOST_PORT in Compose or PORT for native Node. |
