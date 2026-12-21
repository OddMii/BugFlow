# BugFlow

BugFlow is a central system for developers to detect, document, manage and analyze bugs in software projects. The goal is to shorten the time it takes to find and fix bugs, using automated monitoring and AI.

## Current features

- **Projects:** create, edit, delete, search by name and sort. Deleting a project also deletes its incidents.
- **Project settings:** name, description, website and up to 5 environments.
- **Manual bug reports:** title, description, category, severity, environment, reproduction details and affected URL.
- **Incidents:** a list per project and a details page for each incident, with editing and deletion.

Automated monitoring, AI and server-side persistence are not built yet. Data is seeded from local JSON files, and changes are kept in the browser's `localStorage`, so they stay in that browser only.

## Tech stack

- **Client:** React 19, TypeScript, React Router 7, styled-components, Create React App
- **Server:** Node.js, Express 5 (only a health check so far)
- **Tests:** Vitest, React Testing Library, Playwright

## Getting started

You need Node.js 22.22.2 or a later 22.x release, 24.15 or a later 24.x release, or 26 and above.

There is no root `package.json`, so install and run each part from its own folder.

### Client

```bash
cd client
npm install
npm run dev:client
```

The app opens on http://localhost:3000.

### Server

The client does not depend on the server yet, so this step is optional.

```bash
cd server
npm install
npm run dev:server
```

For a compiled run, use `npm run build` and then `npm start`. Run the server tests with `npm test`.

The server runs on http://localhost:5000. `GET /api/health` returns `{ "ok": true }`.

To change the settings, copy `server/.env.example` to `server/.env` and edit it. Set `MONGODB_URI` to your own MongoDB (Atlas or local); the server will not start without it. Restart the server after a change.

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
    features/    Domain code: projects, incidents
    components/  Shared layout components
    routes/      Route paths and definitions
  test/
    unit/        Vitest tests, in the same folder layout as src/
    e2e/         Playwright tests
server/          Express app
```

The app version shown in the footer comes from `version` in `client/package.json`.

For architecture rules and coding conventions, see [CLAUDE.md](CLAUDE.md).
