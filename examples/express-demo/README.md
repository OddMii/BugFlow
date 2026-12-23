# Express demo

A small app that acts like a developer's own project. It is **not** part of the BugFlow server: it only talks to BugFlow over HTTP (`POST /api/events`).

## Run

1. Start BugFlow (`server`, port 5000) and create an API key on the project's Integration page.
2. Put the key in `.env` as `BUGFLOW_API_KEY`.
3. `npm install`, then `npm run dev` (port 5001).
4. Open one of the scenarios below in the browser.
5. The event appears in Recent Events on the Integration page.

## Scenarios

| Endpoint | Behavior | HTTP status | Reported |
|---|---|---|---|
| `/api/demo/success` | Normal request | 200 | no |
| `/api/demo/database-error` | Simulated database error | 500 | yes |
| `/api/demo/timeout` | Simulated timeout (no real waiting) | 504 | yes |
| `/api/demo/server-error` | General server error | 500 | yes |

## Test

`npm test` calls `reportError()` once and checks that BugFlow saved exactly one new event. BugFlow must be running and `.env` needs a real key. The test writes one event to that project.
