# BugFlow

BugFlow is a central system for developers to detect, document, manage and analyze bugs in software projects. The goal is to shorten the time it takes to find and fix bugs, using automated monitoring and AI.

## Current features

- **Project & Environment Management:** create, edit, delete, search by name and sort projects. Settings hold the name, description, website and up to 5 environments. Deleting a project also deletes its incidents, events and API keys.
- **Manual Bug Reporting:** a side form with title, description, category, severity, environment, reproduction details and affected URL.
- **Incident Lifecycle Management:** open, investigating and resolved, with a resolution note, reopening, editing and deletion.
- **Incident Activity History:** every status change is recorded and shown on the incident details page.
- **Global Incident Search & Filtering:** search by title, filters (status, severity, category, environment), counts and sorting.
- **REST API & MongoDB Persistence:** a REST API ([documented here](docs/API.md)) stores everything in MongoDB. The browser keeps no data.
- **API Key Management:** create keys (shown in full only once), see when they were last used, and revoke them. Only a hash of the key is stored.
- **External Application Integration:** an Integration tab with an integration guide and examples (Node.js, cURL, Python). An external app sends events to `POST /api/events` with its API key. See [examples/express-demo](examples/express-demo/README.md).
- **Automatic Error Event Reporting:** an app can report its errors as events, with no user action. A new error opens an incident automatically.
- **Integration Monitoring:** the connection status (Offline, Awaiting first event, Connected), counts and the most recent events, refreshed every few seconds.
- **Rate Limiting & Payload Validation:** limits per IP and per API key, a 64 KB body limit and input validation.
- **Sensitive Data Sanitization:** passwords and tokens are removed from event text before it is saved.
- **Automated Testing:** unit, component, API, integration and end-to-end tests (Vitest, Supertest, Playwright) and a Postman collection.
- **Loading and errors:** skeletons while data loads, spinners on buttons, and error dialogs with Try again.

Not built yet: counting repeated events in their incident, AI and authentication. Until authentication exists, run the dashboard and the management API only on a private network; an API key can only send events. See [Access in the API docs](docs/API.md#conventions).

## Screenshots

| Projects | Incidents |
|---|---|
| ![Projects](docs/screenshots/projects.png) | ![Incidents](docs/screenshots/incidents.png) |

| Incident details | Report a bug |
|---|---|
| ![Incident details](docs/screenshots/incident-details.png) | ![Report a bug](docs/screenshots/report-bug.png) |

## Tech stack

- **Client:** React 19, TypeScript, React Router 7, styled-components, TanStack Query, Create React App
- **Server:** Node.js, Express 5, TypeScript, Mongoose, Zod
- **Database:** MongoDB
- **Tests:** Vitest, React Testing Library, Supertest, Playwright

## Getting started

You need:

- Node.js 22.22.2 or a later 22.x release, 24.15 or a later 24.x release, or 26 and above
- MongoDB: a free [Atlas](https://www.mongodb.com/atlas) cluster, or a local install

There is no root `package.json`, so install and run each part from its own folder.

### 1. MongoDB

Pick one:

- **Atlas (cloud):** create a free cluster, add a database user, allow your IP address, and copy the connection string (it starts with `mongodb+srv://`).
- **Local:** install MongoDB Community and start it. The connection string is then `mongodb://127.0.0.1:27017/bugflow`.

Atlas supports transactions, so deleting a project and its incidents is all-or-nothing. A plain local MongoDB has no transactions: the server still works, but a failure while deleting a project could leave some incidents behind, and a failure while saving an event could leave its incident counting one event too many.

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

The app opens on http://localhost:3000. In development it forwards `/api` calls to the server on port 5000, so start the server first.

## REST API

The full list of endpoints, with methods, URLs, request bodies, query parameters, responses and error codes, is in [docs/API.md](docs/API.md).

To send events from your own app, see the [Integration guide](docs/INTEGRATION.md). Every event needs an active API key, and the key decides the project, so you never send a `projectId`.

A [Postman collection](server/postman/BugFlow.postman_collection.json) with tests for every endpoint is included. It holds no secrets. To use it:

1. Start the server.
2. Import the file into Postman. The `baseUrl` variable is `http://localhost:5000`; change it if your server uses another port.
3. Run the whole collection in order with the Collection Runner (or `newman`). Later requests use ids saved by earlier ones.

The collection writes to the database in your `MONGODB_URI` and deletes what it created at the end. Use a development database.

## Commands

Run the client commands inside `client/`.

| Command | Purpose |
|---|---|
| `npm run dev:client` | Development server |
| `npm run build` | Production build |
| `npm run typecheck` | Type check, including the tests |
| `npm test` | Run the unit and component tests once |
| `npm run test:watch` | Same tests in watch mode |
| `npm run test:e2e` | End-to-end tests |

Before the first end-to-end run, download the test browser:

```bash
npx playwright install chromium
```

Run the Vitest tests with `npm test` and not with `npx vitest`, which fails on Windows when the path starts with a lowercase drive letter.

## Project structure

```
client/
  src/
    pages/       Screens, composed from features
    features/    Domain code: projects, incidents, API keys, integration, events
    components/  Shared layout components
    routes/      Route paths and definitions
  test/
    unit/        Vitest tests, in the same folder layout as src/
    e2e/         Playwright tests
server/          Express app
examples/        express-demo: a small app that sends its errors to BugFlow
```

The app version shown in the footer comes from `version` in `client/package.json`.

For the architecture, data model, status rules and the split between client and server, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

For coding rules and conventions, see [CLAUDE.md](CLAUDE.md). Cursor reads [.cursor/rules/bugflow.mdc](.cursor/rules/bugflow.mdc), a short version of the same rules.
