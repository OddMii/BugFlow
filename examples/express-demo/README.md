# Express demo

A small app that acts like a developer's own project. It is **not** part of the BugFlow server: it only talks to BugFlow over HTTP (`POST /api/events`).

## Run

1. Start BugFlow (`server`, port 5000) and create an API key on the project's Integration page.
2. Put the key in `.env` as `BUGFLOW_API_KEY`.
3. `npm install`, then `npm run dev` (port 5001).
4. Open `http://localhost:5001/demo/sync-error` (also `async-error`, `type-error`, `db-error`).
5. The event appears in Recent Events on the Integration page.
