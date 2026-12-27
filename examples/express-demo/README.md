# Express demo

A small Express app that acts like a developer's own project. When one of its routes fails, it sends the error to BugFlow. Use it to see BugFlow work from start to finish.

It is **not** part of the BugFlow server. It only talks to BugFlow over HTTP (`POST /api/events`, with an API key). To learn how that works, read the [Integration guide](../../docs/INTEGRATION.md).

## What you need

- Node.js 22 or later
- MongoDB (see the main [README](../../README.md))
- This repository, cloned on your machine

## Step 1: Start BugFlow

Start MongoDB, the BugFlow server (port 5000) and the BugFlow client (port 3000). The commands are in [Getting started](../../README.md#getting-started) in the main README.

Check that the server answers: open http://localhost:5000/api/health. You should see `{"ok":true}`.

## Step 2: Create an API key

1. Open http://localhost:3000.
2. Create a project. Under **Environments** in its settings, add one named `development` (see the note below).
3. Open the project and go to the **Integration** tab.
4. Click **Create API Key**, give it a name, and **copy the key now**. BugFlow shows it only once.

## Step 3: Set up the demo

From the repository root:

```bash
cd examples/express-demo
npm install
```

Create the `.env` file from the template:

```bash
cp .env.example .env     # on Windows PowerShell: Copy-Item .env.example .env
```

Open `.env` and put your key in `BUGFLOW_API_KEY`:

```env
PORT=5001
NODE_ENV=development
BUGFLOW_URL=http://localhost:5000
BUGFLOW_API_KEY=YOUR_API_KEY
```

| Variable | Meaning |
|---|---|
| `PORT` | Port of the demo app. Default `5001` |
| `NODE_ENV` | Sent to BugFlow as the event's `environment`. Default `development` |
| `BUGFLOW_URL` | Address of the BugFlow **server** (not the client) |
| `BUGFLOW_API_KEY` | The key you copied in Step 2. The demo will not start while it is still `YOUR_API_KEY` |

Never commit `.env`. Git ignores it.

> **Why `development`?** BugFlow links an event to a project environment when the names match (any letter case). If the project has no environment called `development`, the event is still saved, but without a link to an environment. Change `NODE_ENV` if you want to match another name, for example `Production`.

## Step 4: Start the demo

```bash
npm run dev
```

The demo runs on http://localhost:5001. If `.env` is wrong or missing a value, it stops at once and says which one.

## Step 5: Trigger errors

Open these addresses in the browser (or call them with `curl`):

| Endpoint | What it does | HTTP status | Event in BugFlow |
|---|---|---|---|
| `/api/demo/success` | A normal request | 200 | No event |
| `/api/demo/database-error` | Simulated database error | 500 | Database error event |
| `/api/demo/timeout` | Simulated timeout (no real waiting) | 504 | Timeout error event |
| `/api/demo/server-error` | A general server error | 500 | Server error event |
| `/api/demo/users/:id` | A user that does not exist, for example `/api/demo/users/123` | 404 | `User 123 not found` |
| `/api/demo/orders/:id` | An order that does not exist, for example `/api/demo/orders/123` | 404 | `Order 123 not found` |

`http://localhost:5001/api/demo` lists them.

```bash
curl http://localhost:5001/api/demo/database-error
```

In Windows PowerShell, type `curl.exe` instead of `curl`.

The demo answers with an error (`{"error":"Internal server error"}`). That is expected: the error was made on purpose.

### Same error, different ids

Open `/api/demo/users/123`, `/api/demo/users/456` and `/api/demo/users/789`. The messages differ, but it is the same error, so BugFlow shows **one incident with 3 occurrences**. An order error opens a second incident.

- **Message:** BugFlow replaces the number after `User` or `Order` when it compares errors. Use numbers as ids: `/users/abc` counts as a different error.
- **Endpoint:** the demo reports the route template (`/api/demo/users/:id`), not the real address.

### Different errors stay apart

Similar errors must share one incident, and different errors must not. To check both, use a **new project** (with its own key in `.env`; restart the demo after changing it) and send these 7 requests:

```
GET /api/demo/users/123
GET /api/demo/users/456
GET /api/demo/users/789
GET /api/demo/orders/123
GET /api/demo/database-error
GET /api/demo/database-error
GET /api/demo/timeout
```

Or import [the Postman collection](postman/ExpressDemo.postman_collection.json) and run it once. Its `demoUrl` variable is `http://localhost:5001`.

The **Integration** tab should show 7 events received, and the **Incidents** tab 4 incidents:

| Incident | Occurrences |
|---|---|
| `User :id not found` | 3 |
| `Database connection failed` | 2 |
| `Order :id not found` | 1 |
| `Request timeout` | 1 |

What happens when only one thing changes between two errors:

| Same error, but a different... | Result |
|---|---|
| user id, response time or app version | Same incident |
| message, environment, service, project, endpoint or HTTP method | Separate incidents |

In MongoDB, the `events` collection has 7 new documents. Each has a `fingerprint`, an `incidentId` and its original message (`User 123 not found`). The `incidents` collection has 4 new documents. Each has the `fingerprint` of its events, the right `occurrenceCount`, and a `latestEventId` that points to its last event.

### A fixed error comes back (regression)

A regression is an error that was marked as fixed and happens again. BugFlow finds it and opens the incident again. Use a **new project** to get the same numbers:

1. Open `/api/demo/database-error`. In BugFlow, open the new incident: **open**, 1 occurrence.
2. Change its status to **investigating**.
3. Click **Resolve incident** and write a note: `Fixed database connection configuration.`
4. Leave the incident page open, and open `/api/demo/database-error` again.
5. Within a few seconds the page changes without a refresh: the status is **open**, there are 2 occurrences, and the Resolution card is gone. **Activity History** shows "Incident reopened, By System", and still keeps your note from step 3.

Only a resolved incident changes its status this way. An open or investigating one keeps its status, and only the count goes up.

## Step 6: See the events in BugFlow

1. In BugFlow, open your project and the **Integration** tab.
2. Under **Recent Events** you see one event for each failing route you opened. `/api/demo/success` adds none. The list updates by itself every few seconds.
3. Each event shows the message, then the environment and the time (`development · Just now`), then a link to its incident (`BUG-001`). An event without an incident says **Not linked**.
4. At the top of the page, the connection status changes from **Awaiting first event** to **Connected**, and **Events Received** goes up.

If nothing appears, see Troubleshooting.

## Run the test

```bash
npm test
```

`reportError.test.ts` sends one event and checks that BugFlow saved exactly one new event. BugFlow must be running and `.env` needs a real key. The test writes one event to your project.

The other tests need no BugFlow. To run only the dynamic routes test: `npx tsx --test test/dynamicRoutes.test.ts`.

## How it works

- `src/routes/demo.ts`: the routes above. The failing ones throw an error.
- `src/app.ts` and `src/server.ts`: the Express app, and the file that starts it.
- `src/middleware/routeTemplate.ts`: remembers the route template (`/api/demo/users/:id`) of a failed request. It runs inside the router, because outside it Express no longer knows the `/api/demo` prefix.
- `src/middleware/errorHandler.ts`: catches every error and calls `reportError`.
- `src/services/bugflowReporter.ts`: sends the event to BugFlow. It never throws and waits at most 3 seconds, so a problem in BugFlow cannot break the demo app.
- `src/config.ts`: reads and checks `.env`.

## Troubleshooting

| Problem | Fix |
|---|---|
| The demo stops with "Invalid environment variables" | Open `.env`. Set `BUGFLOW_URL` (a full `http://...` address) and a real `BUGFLOW_API_KEY` |
| The demo log shows `[bugflow] Event rejected: 401` | The key is wrong, has an extra space, or was revoked. Create a new key and update `.env`. Restart the demo after changing `.env` |
| The log shows `[bugflow] Reporting failed` | BugFlow server is not running, or `BUGFLOW_URL` is wrong. Open `{BUGFLOW_URL}/api/health` |
| The log shows `Event rejected: 429` | Too many events in one minute. Wait a moment |
| Events do not appear in the project | The key belongs to another project. Events show only in the project that owns the key |
| An event has no environment | The project has no environment named like `NODE_ENV`. Add one in the project settings |
| Port 5001 is busy | Change `PORT` in `.env` |
