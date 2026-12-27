# BugFlow

BugFlow helps developers detect, document, manage and investigate bugs in their software projects. External applications send it their errors, and BugFlow turns them into incidents. Bugs can also be reported by hand.

> **🧪 Want to try it? A demo server is included.** [examples/express-demo](examples/express-demo/README.md) is a small app that fails on purpose and reports its errors to BugFlow. Run the steps in [Getting started](#getting-started), then [send your first error](#4-demo-server-send-your-first-error).

## What's new in v1.4

- **Errors become incidents by themselves.** A repeated error is counted on its incident instead of opening a new one.
- **A resolved error that comes back** reopens its incident.
- **Every occurrence is kept** in the incident's Event History, with its error context and stack trace.
- **Open pages refresh by themselves**, so new errors appear without reloading the browser.

Apps that already send events need no change. API changes: [What changed in v1.4](docs/API.md#what-changed-in-v14).

## Features

**From error to incident**

- **Automatic Incident Creation:** a new error opens an incident by itself.
- **Error Fingerprinting:** recognizes which events are the same error ([how and why](docs/FINGERPRINTING.md)).
- **Incident Deduplication:** a repeated error joins its incident instead of opening another.
- **Occurrence Tracking:** occurrence count, first seen and last seen.
- **Automatic Incident Reopening:** a resolved error that comes back reopens its incident.
- **Event History & Stack Trace:** every event, with its error context and stack trace.
- **Automatic Data Refresh:** open pages update without a browser refresh.

**Incident management**

- **Manual Bug Reporting:** category, severity, environment and reproduction details.
- **Lifecycle:** open, investigating, resolved and reopened, with activity history.
- **Search & Filtering:** by title, status, severity, category and environment, with sorting.

**Projects and integration**

- **Projects & Environments:** up to 5 environments per project.
- **API Keys:** create and revoke. Only a hash is stored.
- **Event Ingestion API:** with an integration guide, connection status and recent events.
- **Protection:** rate limits, input validation and removal of passwords and tokens.

There is no user login, so run the dashboard and the management API only on a private network. See [Access in the API docs](docs/API.md#conventions).

## How it works

![An external app sends errors to the BugFlow server, which groups them into incidents and saves them in MongoDB; the React client reads them through the REST API](docs/diagrams/system-architecture.svg)

1. Your app sends an error to `POST /api/events` with its API key.
2. The server removes passwords and tokens it recognizes, and calculates a **fingerprint**: a value that is the same for errors that look the same.
3. A new fingerprint opens an incident. A known one adds an occurrence to the existing incident.

For example, seven errors from the demo app became four incidents. `User 123`, `User 456` and `User 789 not found` are one incident, because only the id is different:

![Four incidents: Request timeout with 1 occurrence, Database connection failed with 2, Order :id not found with 1, User :id not found with 3](docs/screenshots/fingerprint-incidents.png)

More: [how errors are grouped, and the limits](docs/FINGERPRINTING.md) and the [architecture](docs/ARCHITECTURE.md).

## Screenshots

| Projects | Incidents |
|---|---|
| ![Projects](docs/screenshots/projects.png) | ![Incidents](docs/screenshots/incidents.png) |

| Automatic incident | Event history |
|---|---|
| ![Automatic incident](docs/screenshots/incident-details.png) | ![Event history](docs/screenshots/event-history.png) |

| Integration | Report a bug |
|---|---|
| ![Integration](docs/screenshots/integration.png) | ![Report a bug](docs/screenshots/report-bug.png) |

## Tech stack

- **Client:** React 19, TypeScript, React Router 7, styled-components, TanStack Query, Create React App
- **Server:** Node.js, Express 5, TypeScript, Mongoose, Zod
- **Database:** MongoDB
- **Tests:** Vitest, React Testing Library, Supertest, Playwright

## Getting started

You need:

- Git, to clone this repository
- Node.js 22.22.2 or a later 22.x release, 24.15 or a later 24.x release, or 26 and above
- MongoDB: a free [Atlas](https://www.mongodb.com/atlas) cluster, or a local install

Clone this repository and open its folder. There is no root `package.json`, so install and run each part from its own folder. Each part runs in its own terminal, which starts in the repository root.

### 1. MongoDB

Pick one:

- **Atlas (cloud):** create a free cluster, add a database user, allow your IP address, and copy the connection string (it starts with `mongodb+srv://`).
- **Local:** install MongoDB Community and start it. The connection string is then `mongodb://127.0.0.1:27017/bugflow`.

A plain local MongoDB works, but has no transactions: a failure in the middle of a change could leave partial data. Atlas supports them.

**Optional: transactions on a local MongoDB.** Turn it into a replica set with one member. Your data stays.

1. In the MongoDB config file (on Windows `C:\Program Files\MongoDB\Server\<version>\bin\mongod.cfg`), replace `#replication:` with the lines below, then restart MongoDB. Both need administrator rights.

   ```yaml
   replication:
     replSetName: rs0
   ```

2. Connect once with `mongodb://127.0.0.1:27017/?directConnection=true` (in `mongosh` or the shell in Compass) and run:

   ```js
   rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "127.0.0.1:27017" }] })
   ```

3. Restart the BugFlow server. The connection string stays the same.

### 2. Server

```bash
cd server
npm install
cp .env.example .env     # on Windows PowerShell: Copy-Item .env.example .env
```

Open `server/.env` and set `MONGODB_URI` (see the table below). Then start the server:

```bash
npm run dev:server
```

It runs on http://localhost:5000. Check it with `GET /api/health`, which returns `{ "ok": true }`. The database starts empty. For a compiled run, use `npm run build` and then `npm start`.

**Never commit `server/.env`.** It holds your database password and is ignored by git. Only `.env.example` is tracked.

#### Environment variables (`server/.env`)

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `MONGODB_URI` | yes | none | MongoDB connection string. The server will not start without it |
| `PORT` | no | `5000` | Port the server listens on |
| `CLIENT_URL` | no | `http://localhost:3000` | Browser origins allowed by CORS: one, or several separated by commas |
| `NODE_ENV` | no | `development` | `development`, `production` or `test` |
| `MONGODB_URI_TEST` | no | `mongodb://127.0.0.1:27017/bugflow_test` | Database for the integration tests. The name must end in `_test`; it is wiped |

Restart the server after changing `.env`.

### 3. Client

```bash
cd client
npm install
npm run dev:client
```

The app opens on http://localhost:3000. In development it forwards `/api` calls to the server on port 5000, so start the server first. The client needs no setup: `client/.env` is already in the repository.

### 4. Demo server: send your first error

With the server and the client running:

1. Open http://localhost:3000 and create a project. In its **Settings**, add an environment named `development`.
2. In the project's **Integration** tab, click **Create API Key** and copy the key. It is shown only once.
3. In a third terminal, install the demo and create its `.env`:

   ```bash
   cd examples/express-demo
   npm install
   cp .env.example .env     # on Windows PowerShell: Copy-Item .env.example .env
   ```

4. In `examples/express-demo/.env`, replace `YOUR_API_KEY` with your key:

   ```env
   PORT=5001
   NODE_ENV=development
   BUGFLOW_URL=http://localhost:5000
   BUGFLOW_API_KEY=YOUR_API_KEY
   ```

5. Start the demo. It runs on http://localhost:5001:

   ```bash
   npm run dev
   ```

6. In another terminal, send an error a few times:

   ```bash
   curl http://localhost:5001/api/demo/database-error
   ```

   In Windows PowerShell, type `curl.exe` instead of `curl`. The answer `{"error":"Internal server error"}` is expected.

7. Open the project's **Incidents** tab. You see **one** incident, `Database connection failed`, and its occurrence count equals the number of requests you sent.

More errors to try are in the [demo guide](examples/express-demo/README.md#step-5-trigger-errors).

## API

- [API reference](docs/API.md): every endpoint, request, response and error.
- [Integration guide](docs/INTEGRATION.md): send events from your app with an API key.
- [Express demo](examples/express-demo/README.md): every demo route, and troubleshooting.
- [Postman collection](server/postman/BugFlow.postman_collection.json): start the server, import it and run it all in order. It writes to your database, so use a development one.

## Commands

Run these inside `client/` or `server/`.

| Command | Purpose |
|---|---|
| `npm run typecheck` | Type check, including the tests |
| `npm test` | Run the tests once |
| `npm run build` | Production build |
| `npm run test:integration` | Server only: tests against a real MongoDB |
| `npm run test:e2e` | Client only: end-to-end tests with a fake server |
| `npm run test:e2e:real` | Client only: end-to-end tests with the real server and MongoDB |

`test:e2e:real` uses port 5001, so stop the demo server first.

Before the first end-to-end run, download the test browser with `npx playwright install chromium`.

## Project structure

```
client/     React app (src/) and its tests (test/)
server/     Express API (src/) and its tests (test/)
examples/   express-demo
docs/       API, integration, architecture and fingerprinting documents
```

More: [architecture](docs/ARCHITECTURE.md), [error fingerprinting](docs/FINGERPRINTING.md) and [coding rules](CLAUDE.md).
