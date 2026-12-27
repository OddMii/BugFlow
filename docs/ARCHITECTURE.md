# BugFlow architecture

This page explains how BugFlow is built: the big picture, the data, the status rules, and who does what (client or server). For endpoints, see [API.md](API.md). For coding rules, see [CLAUDE.md](../CLAUDE.md).

## Big picture

![External applications send events to the server, which groups them and saves them in MongoDB; the client uses the management REST API](diagrams/system-architecture.svg)

There are two ways in:

- **External applications** send errors to `POST /api/events` with an API key. The server groups them into incidents. See [Event processing pipeline](#event-processing-pipeline).
- **The browser** uses the management API to show and change the data. This API has no user login yet, so keep it on a private network.

- The **client** shows screens and sends what the user does to the server.
- The **server** checks every request, applies the rules and saves the data.
- **MongoDB** holds the projects, API keys, incidents and events. The browser keeps no data of its own (no `localStorage`).
- In development the client forwards `/api` calls to the server on port 5000 (a dev proxy).

## Server: a modular monolith

One process, split into modules. Each module owns one area and lives in `server/src/modules/<name>/`.

Fingerprinting and incident processing are parts of this process, not separate microservices. They run on every event and must save the incident and the event together, which is one database transaction here. Separate services would add network calls and lose that transaction.

| Module | Owns |
|---|---|
| `health` | `GET /api/health` |
| `projects` | Projects and their environments |
| `apiKeys` | API keys: create, list, revoke, and the check of the key an app sends |
| `events` | Receiving events, removing secrets, normalizing, the fingerprint, and reading events |
| `incidents` | Incidents, status changes and the status history; opening, counting and reopening automatic incidents |

Inside a module:

| File | Job |
|---|---|
| `<name>.routes.ts` | HTTP only: read the request, call the service, send the answer |
| `<name>.service.ts` | Business logic and database work |
| `<name>.model.ts` | Mongoose schema and model |
| `<name>.schemas.ts` | Zod checks of the input |
| `index.ts` | The module's public face: the only file other code may import |

Rules (a test, `architecture.test.ts`, fails if one is broken):

- A module imports another module only through that module's `index.ts`.
- A model is used only inside its own module. To read another module's data, call a function it exports.
- `shared/` (database, HTTP helpers, errors) and `config/` never import from modules.
- Only `app.ts` and `index.ts` may use several modules together.

How modules work together without knowing each other:

- **Incident numbers:** `incidents` calls `reserveIncidentNumber` from `projects`. The project's `incidentCounter` goes up by one each time, so a BUG number is never reused.
- **Environment check:** `incidents` calls `assertProjectEnvironment` from `projects`.
- **Sending an event:** `events` uses `requireApiKey` from `apiKeys` (the key gives the project) and `findEnvironmentIdByName` from `projects` (links the environment by name).
- **Reading events:** `events` has a second router (`projectEventsRouter`, mounted at `/api/projects/:projectId/events` in `app.ts`) for the recent events and the stats. It uses `assertProjectExists` from `projects`, `findActiveApiKeyIds` from `apiKeys` and `findIncidentNumbers` from `incidents` (the BUG number of each event's incident). The connection status is `offline` (no active key), `awaiting_first_event` (active key, no event through an active key) or `connected` (an event came through a key that is still active; it does not prove the app is up now).
- **Opening or updating an incident:** before saving an event, `events` calls `upsertAutomaticIncident` from `incidents`. See [Event processing pipeline](#event-processing-pipeline).
- **Event fingerprint:** which events are the same error. See [Event fingerprint rules](#event-fingerprint-rules).
- **Deleting a project:** `projects` announces it (`onProjectDeleted`). `app.ts` connects that to `deleteIncidentsOfProject`, `deleteApiKeysOfProject` and `deleteEventsOfProject`. The project, its incidents, its API keys and its events are deleted in one MongoDB transaction when the database supports it (Atlas does; a plain local MongoDB does not).
- **Events of an incident:** `events` has a third router (`incidentEventsRouter`, mounted at `/api/incidents/:incidentId/events`). Its request is handled by `events.incidentController.ts`. It uses `assertIncidentExists` from `incidents`.
- **Latest event of an incident:** `GET /api/incidents/:id` adds `latestEvent`. `events` already imports `incidents`, so `incidents` cannot import it back; `app.ts` connects `findIncidentEvent` (events) through `setLatestEventFinder` (incidents). The event is read when asked for and never copied into the incident; a missing one gives `null`.
- **Deleting an incident:** `incidents` announces it (`onIncidentDeleted`). `app.ts` connects that to `unlinkEventsOfIncident`. See [Events of an incident](#events-of-an-incident).
- **Deleting an environment:** `projects` announces it (`onEnvironmentsDeleted`). `app.ts` connects that to `clearDeletedEnvironments` (incidents) and `clearEventEnvironments` (events), which set `environmentId` to `null` ("unknown environment"). An event keeps the environment name the app sent.

Every request goes through `validate(...)` (Zod), and every error leaves through `errorHandler` in one shape: `{ "error": { "code", "message", "details?" } }`.

## Data model

Four collections. The links are ids stored in the documents; MongoDB does not enforce them, the server does.

![A project has many API keys, incidents and events; an API key has many events; an incident has many events](diagrams/data-model.svg)

| Relationship | Type | Stored in |
|---|---|---|
| Project → API keys | One-to-many | `projectId` of the key |
| Project → Incidents | One-to-many | `projectId` of the incident |
| Project → Events | One-to-many | `projectId` of the event |
| API key → Events | One-to-many | `apiKeyId` of the event |
| Incident → Events | One-to-many | `incidentId` of the event |

- An **automatic** incident usually has many events. A **manual** incident has none.
- An event can have no incident: it is older than this feature, its incident was deleted, or the incident step failed.
- `environments[]` and `statusHistory[]` are stored inside their project and incident, because they are small and always read with them. Events are not; see [Events of an incident](#events-of-an-incident).

**Project**

| Field | Notes |
|---|---|
| `name`, `description`, `technologies`, `websiteUrl`, `icon` | Basic details |
| `environments[]` | Up to 5. Each has its own `id` and a `name` that is unique in the project. Renaming keeps the `id` |
| `incidentCounter` | The last BUG number given out. It only goes up |

**Incident**

| Field | Notes |
|---|---|
| `projectId` | The project it belongs to (only an id, no link between modules) |
| `number` | BUG number in the project (BUG-001 is `1`). Unique with `projectId` |
| `title`, `description`, `category`, `severity` | Required |
| `status` | `open`, `investigating` or `resolved`. Starts as `open` |
| `environmentId` | An environment id of the same project, or `null` for unknown |
| `source` | `manual` or `automatic` (created from an event). Set by the server |
| `fingerprint` | Identifies the group of errors. Only on `automatic` incidents, like the four fields below. The model requires all five when `source` is `automatic` |
| `occurrenceCount` | How many events belong to the incident, at least 1 |
| `firstSeenAt`, `lastSeenAt` | When the server received the error for the first and the last time (`receivedAt`, never the `timestamp` the app sent) |
| `latestEventId` | The id of the event with the latest `receivedAt`, the same event as `lastSeenAt` |
| `stepsToReproduce`, `expectedBehavior`, `actualBehavior`, `affectedUrl` | Optional |
| `resolvedAt`, `resolutionNote` | Exist only while the status is `resolved` |
| `statusHistory[]` | One record per status change: `previousStatus`, `newStatus`, `changedAt`, optional `note`, `triggeredBy` (`user` or `system`; missing on older records; `system` marks an automatic reopening) |
| `createdAt`, `updatedAt` | Set by the server |

**API key**

| Field | Notes |
|---|---|
| `projectId`, `name` | The project it belongs to, and a name for the user |
| `keyHash`, `keyPrefix` | SHA-256 of the key, and its short readable start. The key itself is never stored |
| `createdAt`, `lastUsedAt`, `revokedAt` | A key is active while `revokedAt` is empty |

**Event**

| Field | Notes |
|---|---|
| `projectId`, `apiKeyId` | Taken from the API key, never from the body |
| `incidentId` | The incident it was counted on; missing when there is none |
| `fingerprint` | See [Event fingerprint rules](#event-fingerprint-rules). Missing on older events |
| `type`, `message` | Required. The message is saved without recognized secrets |
| `environment`, `environmentId` | The name the app sent, and the matching environment of the project or `null` |
| `errorName`, `stackTrace`, `service`, `endpoint`, `method`, `statusCode`, `responseTime`, `appVersion` | Optional |
| `timestamp`, `receivedAt` | The app's time, and the server's time. BugFlow orders events by `receivedAt` |

Things to remember:

- The database calls the id `_id`; the API always sends `id`.
- Creating an incident is **not** a status change, so it adds no history record (`createdAt` marks it). The Activity History in the UI shows creation from `createdAt`, as done by `System` for an automatic incident and by `User` for a manual one. A change shows its `triggeredBy` (`User` when missing). Activity History is the life cycle of the incident only: an occurrence adds no record (occurrences are in Event History).
- Editing fields is not recorded in the history.
- Deleting an environment does not delete incidents; they become "unknown environment".

Field limits (lengths, allowed values) are in [API.md](API.md). The server model and the client form use the same limits. If you change one side, change the other.

## Status rules

![open and investigating can switch, both can become resolved, and resolved can only become open](diagrams/status-rules.svg)

| From | Allowed to |
|---|---|
| `open` | `investigating`, `resolved` |
| `investigating` | `open`, `resolved` |
| `resolved` | `open` |

- A user changes a status **only** through `POST /api/incidents/:id/status`. The one automatic change is reopening a resolved incident when its error comes back (see [Automatic incidents](#automatic-incidents)). `PATCH` never changes it.
- Every change appends one record to `statusHistory`. Old records are never edited or removed.
- **Resolving** sets `resolvedAt` and may carry a `resolutionNote` (the note is also kept in the history record).
- **Reopening** clears `resolvedAt` and `resolutionNote`. The history keeps the old note.
- A `resolutionNote` is allowed only with `resolved`.
- A **resolved incident cannot be edited** (409). Reopen it first.
- The status, the history record, `resolvedAt` and `resolutionNote` are written in one atomic update whose filter repeats the status the server checked. If someone else changed the status in the meantime, the answer is `409` and nothing is half-written.

## Who does what

| Concern | Server | Client |
|---|---|---|
| Source of truth for the data | Yes (MongoDB) | No: it only holds a cache of the server's answers |
| Validation | Always. Final and trusted (Zod + Mongoose) | For fast feedback in forms only. Never trusted |
| Status transitions | Enforces them (409 if not allowed) | Uses `statusTransitions` only to decide which buttons and menu items to show |
| BUG numbers, `status`, `source`, dates | Sets them | Never sends them when creating |
| Status history, `resolvedAt` | Writes them | Only displays them (Activity History, Resolution card) |
| Deleting a project's incidents, clearing deleted environments | Does it | Asks "how many incidents will go?" for the confirmation text |
| Search, filters, sorting of incidents | Supports them as query parameters | Currently filters and sorts the loaded list in the browser |
| Errors | Sends a code and a safe message | Shows them in a dialog (Try again for no connection or a 5xx; reloads data after a 409 or 404) |
| Checking the server's answer | | Type guards (`isProject`, `isIncident`, ...) before using it |

Client layers: a page composes features; a feature has `component/`, `hooks/`, `api/`, `utils/`; network calls live only in `api/` and go through `src/api/apiClient.ts`; TanStack Query caches data by key and is invalidated after each change. A skeleton or "Loading…" shows only while there is no data yet; a refresh keeps the screen as it is, and a failed refresh keeps the old data with a small notice (`RefreshNotice`).

## Frontend data refresh

New errors arrive while a page is open, so open pages ask the server again by themselves. This is called **polling**: the same HTTP request is repeated at a fixed interval. TanStack Query does it.

| Data | Refresh interval |
|---|---|
| Incident details | 5 seconds |
| Incidents list | 10 seconds |
| Event History: page 1, newest first | 5 seconds |
| Event History: any other page, or oldest first | No polling |
| Integration: recent events and connection status | 5 seconds |

Other data, such as the projects list, is not polled.

**Why do the other Event History pages not refresh?** Pages are cut by position. When a new event arrives, every row moves down by one, so the rows would shift while someone reads them. For the same reason, going from page 1 to page 2 can repeat a row when an event arrives in between.

**How it behaves:**

- **Hidden tab:** polling stops, and continues when the tab is visible again.
- **During a refresh:** the old data stays on the screen, with no loading state.
- **A refresh fails:** the old data stays, with a small notice, until a refresh succeeds.
- **The first load fails:** polling does not start. The page shows the error and a button to try again.
- **Besides polling:** data is loaded again after the user changes something. Data that is no longer fresh (30 seconds by default) is also loaded again when the user returns to the tab or the connection comes back.

**Why polling and not WebSockets?**

| | Polling (chosen) | WebSockets |
|---|---|---|
| Server | Uses the existing REST endpoints | Needs open connections and code that sends every change |
| After a lost connection | The next request simply works | Needs reconnecting and catching up on missed changes |
| Tests | Ordinary HTTP requests | Need a live connection |
| New data | Up to one interval late | Almost at once |
| Requests | Repeated, also when nothing changed | Only when something changes |

A delay of 5 to 10 seconds is fine for reading errors, so polling is enough for now. The price is repeated requests and that delay. BugFlow does not have a load problem to solve today, so nothing more complex was built.

The intervals are in `pollIntervals.ts` (incidents) and `pollInterval.ts` (events), in the `constants/` folder of each feature. The shared rules are in `client/src/utils/getPollOptions.ts`.

## Design decisions

The main choices and why we made them. Each one also says what we give up.

| Decision | Why | Trade-off |
|---|---|---|
| SHA-256 hashing of API keys | A key is 32 random bytes, so it cannot be guessed, and a plain fast hash is enough (slow hashes such as bcrypt protect weak passwords). Only the hash is stored, so a leaked database does not leak working keys. The hash is also an exact lookup, so each request finds its key with one indexed query | A lost key cannot be shown again: the user creates a new one. The full key is shown once |
| Separate Events collection | There can be very many events, and a project or an incident should stay small. A separate collection grows on its own, has its own indexes (`projectId + receivedAt`, `apiKeyId + receivedAt`, `projectId + fingerprint`, `incidentId + receivedAt + _id`) and can be cleaned or sharded later without touching projects | Reading events is a second query, not part of the project |
| Project association via the API key | The key proves who is sending, so the body cannot claim another project (sending `projectId` is a 400). The sender has one secret to set up, not two values to keep in step, and a revoked key stops one app without affecting others | Every key belongs to exactly one project |
| Polling instead of WebSockets | Simpler to build, test and maintain, and enough for what BugFlow needs today. See [Frontend data refresh](#frontend-data-refresh) | Repeated HTTP requests, and a short delay before a new event shows |
| Fingerprint of fixed rules | The same error always gives the same value, so MongoDB can refuse a second incident for it. The reasons are in [FINGERPRINTING.md](FINGERPRINTING.md) | Compares text, not meaning, so some errors are grouped wrongly |
| In-memory rate limiting | One server process needs no extra service, and the limits (300 a minute per IP, 100 per key) protect the database from floods and key guessing | Counts reset on restart and are not shared between instances. With several instances, move the store to Redis |
| Modular monolith | One process to build, run and debug, with one database transaction across modules (deleting a project and its incidents, or saving an event with its incident). Modules talk only through their `index.ts`, and an architecture test enforces it, so a module can become its own service later | One deploy and one scale unit for everything |
| Best-effort reporting | The monitoring tool must never break the app it watches. The demo reporter waits at most 3 seconds, never throws and does not block the response | A report can be lost (timeout, BugFlow down, rate limit), so events are not a complete log |

## Tests

Each layer checks what the faster layers below it cannot. Details are tested in the fast layers, and complete flows in the slow ones.

| Layer | What it covers | Tools | Database | Command |
|---|---|---|---|---|
| Server unit | Rules, validation, normalizing, the fingerprint, error answers and the module rules | Vitest, Supertest | Mocked | `npm test` in `server` |
| Server integration | The real API with MongoDB: indexes, transactions, grouping, simultaneous events, reopening and paging | Vitest, Supertest | `bugflow_test` | `npm run test:integration` in `server` |
| Client unit and component | Functions, hooks, components and pages, as the user sees them | Vitest, React Testing Library | None: a fake server in memory | `npm test` in `client` |
| E2E with a fake server | The main user flows in a real browser | Playwright | None: the same fake server | `npm run test:e2e` in `client` |
| E2E with the real server | The whole way: an app sends an error, the server groups it, and the open page shows it | Playwright, the Express demo | `bugflow_e2e_test` | `npm run test:e2e:real` in `client` |

**Before running:**

- The integration tests and `test:e2e:real` need MongoDB running.
- The browser tests need `npx playwright install chromium` once.
- `test:e2e:real` also needs `npm install` once in `examples/express-demo`, and port 5001 must be free.
- Run `npm run typecheck` too: the test tools do not check types.

### Test database isolation

Tests delete data, so they never use the database in `MONGODB_URI`.

- **Integration tests** use `MONGODB_URI_TEST` (default: `bugflow_test` on the local MongoDB). They refuse to run unless `NODE_ENV` is `test` and the database name ends in `_test`. The files run one at a time because they share the database, and it is dropped at the end.
- **E2E with the real server** starts its own server on port 5001 with `bugflow_e2e_test`. A server already running on port 5000, and its data, are not touched. Every test starts by deleting the projects, which also deletes everything in them.

### Things to know

- **The fake server is a copy of the real rules** (`client/test/fakeServer.ts`). When the API changes, change it too, or the client tests will check the old behavior.
- **Transactions:** the tests that check a rolled-back transaction need a replica set. The other integration tests pass on both kinds of MongoDB.
- **Where tests live:** in `client/test/` and `server/test/`, never in `src/`. A bug fix starts with a test that fails.

## Event processing pipeline

What happens in `POST /api/events`, in this order. The external app sees none of it: its request is the same as before, and the `201` answer only gained `receivedAt` and `incidentId`.

| Step | What happens | Where |
|---|---|---|
| 1. Authenticate the API key | Finds the project of the key and applies the rate limits. `401` for a bad key, `429` over a limit | `requireApiKey` (`apiKeys`), `shared/http/rateLimiter.ts` |
| 2. Validate and sanitize | Refuses bad data (`400`, or `413` when too large) and removes recognized secrets | `events.schemas.ts`, `events.sanitize.ts` |
| 3. Resolve the environment | Finds the project's environment by the sent name. An unknown name is not an error | `prepareEvent` in `events.service.ts`, through `projects` |
| 4. Generate the fingerprint | Normalizes the message and endpoint, then hashes the fields that identify the error | `events.fingerprint.ts`, `events.normalize.ts` |
| 5. Create or update the incident | Opens an incident for a new fingerprint, or adds one occurrence to the existing one | `upsertAutomaticIncident` in `incidents.automatic.service.ts` |
| 6. Evaluate the status | Reopens the incident if it was resolved before this event. Part of the same atomic update as the counting | `trackOccurrence` in the same file |
| 7. Save the event | Saves it with its `incidentId` | `storeEvent` in `events.service.ts` |
| 8. Answer | `201` with a receipt | `events.routes.ts` |

`events.service.ts` only runs the steps in order. The incident rules live in the `incidents` module.

- **The event's id is chosen before saving**, because the incident stores it as `latestEventId`.
- **The event is checked before step 5**, so an event that cannot be saved is never counted.
- **Steps 5–7 are one MongoDB transaction** (`storeEvent`, through `runInTransaction`): the incident and the event are both saved, or neither is. Every database call in it gets the same `session`. If saving the event fails, the count, a reopening and a new BUG number are undone too, and the app gets an error.
- **Events of the same error at the same moment:** MongoDB lets one through and the driver runs the others again. When two servers open the same incident together, the unique index refuses one of them, and that event starts one new transaction, which finds the incident.
- **If the incident steps fail**, the transaction is undone, the event is saved without `incidentId`, the failure is logged and the app still gets `201` (with `incidentId: null`).

**Without transactions.** They need a replica set or a sharded cluster (Atlas is one). A plain local MongoDB (standalone) refuses them. BugFlow notices this on the first try, remembers it until it reconnects, and runs the steps one by one (`storeStepByStep`):

- A failed save is tried twice more, after 100 ms and 300 ms (`retry`), with the same event id, so it cannot be saved twice. The counting is never repeated.
- **Known limit:** if every try fails, the incident already counted the event. `occurrenceCount` is then one too high, and `latestEventId` can name an event that was not saved; the details then answer `latestEvent: null`.

**Not covered: the same request sent twice.** If the app sends an event again, for example because it never got the answer, it is saved and counted as a new event. Preventing that needs an idempotency key, which is not built.

## Automatic incidents

When an event arrives and no automatic incident of the project has its fingerprint, the server opens one. The data comes from the event (`toAutomaticIncident` in `server/src/modules/incidents/incidents.automatic.ts`):

| Incident field | Value |
|---|---|
| `projectId`, `environmentId`, `fingerprint` | from the event |
| `number` | the next BUG number of the project |
| `title` | the normalized message, at most 120 characters |
| `description` | the sanitized message, at most 2000 characters |
| `category` | `Backend` |
| `severity` | `High` for status codes 500–599, otherwise `Medium` (also without a code). Never `Critical`: one failed request does not prove the whole system is down |
| `status`, `source` | `open`, `automatic` |
| `occurrenceCount` | `1`, then one more for each repeated event |
| `firstSeenAt`, `lastSeenAt` | the event's `receivedAt` |
| `latestEventId` | the event's id |
| `statusHistory` | empty |

- A longer text is cut and ends with `…`. A one-character message becomes `Error: x`, because an incident text needs 2 characters.
- **Repeated error (upsert):** when the error already has an incident, the event is still saved, and the incident is updated: `occurrenceCount` goes up by one (`$inc`), `lastSeenAt` and `latestEventId` move to the newest event, and `updatedAt` changes. Everything else stays, such as a severity the user chose and the status, unless it is `resolved` (see the next point). No BUG number is used.
- **Reopening:** when the incident is `resolved` and the event was received after `resolvedAt`, the same update also sets the status to `open`, removes `resolvedAt` and `resolutionNote`, and adds a history record with `triggeredBy: "system"` and the note `A new matching error was received.` The old resolution note stays in the history. An `open` or `investigating` incident keeps its status.
- **Reopened only once:** the update matches only a `resolved` incident, so of several events at the same moment one reopens it and the others are only counted. An event received before the resolution but processed late is counted and does not reopen.
- **Resolving while the error comes back:** `resolvedAt` is chosen just before the change is written, so an event received after it can be counted while the incident still looks open. After writing a resolution the server checks `lastSeenAt`, and if it is later than `resolvedAt` it reopens the incident the same way (`reopenIfSeenAfter`). The answer of the status request is then already `open`.
- **No history record per event:** `statusHistory` holds status changes only. The errors themselves are in the `events` collection.
- **Order of events:** only `receivedAt` (the server's clock) counts, never the app's `timestamp`. Events can finish out of order, so `firstSeenAt` uses `$min` and `lastSeenAt` uses `$max`. `latestEventId` changes only when the event's `receivedAt` is not earlier than `lastSeenAt`, so both always describe the same event. An event that finishes late is still counted.
- **No duplicates:** a unique index on `projectId + fingerprint` lets MongoDB refuse a second automatic incident for the same error, also when two events arrive at the same moment. The refused event is then counted on the existing incident. The index is partial (`source: "automatic"`), so manual incidents, which have no fingerprint, are not limited.
- **BUG numbers:** when many events of a new error arrive together, the first one opens the incident and the others wait for it, so only one BUG number is used. In a transaction MongoDB does this, and an undone transaction gives its number back. Without transactions the waiting works inside one server process; with several servers, each may skip one number.
- **The index really exists:** `ensureIndexes` (`server/src/shared/database/db.ts`) builds the indexes of all models before the server starts to listen. If one fails, for example because duplicates are already saved, the server does not start and says why.
- If opening or updating the incident fails, the event is still saved and the app still gets `201`. The failure is logged, and the next event of the same error tries again.

## Events of an incident

An event stores the id of its incident in `incidentId`. The incident does not hold a list of its events.

**Why not an array of events inside the incident?**

- **No upper limit:** one incident can collect thousands of events or more, and a MongoDB document is limited to 16 MB. Stack traces fill it quickly.
- **Slower reads and writes:** the whole document would grow with every error, even when only the title or status is needed.
- **Harder paging:** a page of events would be cut out of a large array. A separate collection reads one page with an index.

The price is a second query to read the events, and links that the server must keep correct.

- **Linking:** `upsertAutomaticIncident` gives back the incident's id, and the event is saved with it, in one write. Failures are described in [Event processing pipeline](#event-processing-pipeline). Events saved before this feature have no link.
- **Reading:** `GET /api/incidents/:incidentId/events` reads one page, with `sort=newest` (default) or `sort=oldest`. The order is by `receivedAt`, then `_id`, because two events can be received in the same millisecond. The index `incidentId + receivedAt + _id` gives the page already in order; MongoDB reads it backwards for oldest first. It replaced the index `incidentId + receivedAt`, which `dropReplacedEventIndex` removes when the server starts.
- **Deleting an incident keeps its events.** Only `incidentId` is removed, so the integration history and the project's event counts stay. The same error can later open a new incident; the old events are not added to it.
- **No broken links:** the links are removed and the incident is deleted in one transaction when the database supports it. Without transactions the links go first, so a failure in between never leaves a link to a missing incident.
- **An event that arrives during the deletion:** the links are removed once more after the deletion, and after saving an event the server checks that the incident still exists, removing the link if not. One of the two always catches it. The second check is needed only without transactions: with them, the deletion and the event change the same incident, so MongoDB makes one wait for the other.

## Event fingerprint rules

Two events are the same error when their fingerprints are equal. The reasons, trade-offs and limits are explained in [FINGERPRINTING.md](FINGERPRINTING.md). The fingerprint is a SHA-256 of the fields below, in this order (`createFingerprint` in `server/src/modules/events/events.fingerprint.ts`). Every new event saves it in `fingerprint`; events saved before this have none. It decides whether an event opens an incident (see [Automatic incidents](#automatic-incidents)), and the event is saved with that incident's id in `incidentId` (see [Events of an incident](#events-of-an-incident)). The index `projectId + fingerprint` finds the events of one error. It is not unique, because many events can share a fingerprint. For events, the API sends `incidentId` but not `fingerprint`; for automatic incidents it sends `fingerprint`.

| Field | Included | How it is compared | Why |
|---|---|---|---|
| `projectId` | yes | as is | keeps projects apart |
| `environmentId` / `environment` | yes | the id; without an id, the sent name (no case); else `null` | keeps environments apart, and a rename changes nothing |
| `service` | yes | trimmed | keeps services apart |
| `errorName` | yes | trimmed | kind of error |
| `message` | yes | normalized (below) | what went wrong |
| `endpoint` | yes | normalized (below) | which operation failed |
| `method` | yes | upper case | HTTP action |
| `apiKeyId` | no | | a new key is not a new error |
| `timestamp`, `responseTime` | no | | change every time |
| `stackTrace`, `appVersion` | no | | can differ between versions |
| `statusCode` | no | | not an identity rule for now |

- A missing or empty optional field is `null`.
- `message`, `errorName`, `service` and `endpoint` are case-sensitive.
- The text is compared after secrets were removed from it (`redactSecrets`).

**Sanitizing and normalizing are two separate steps:**

| Step | File | Purpose | Saved in the event? |
|---|---|---|---|
| Sanitizing | `events.sanitize.ts` | removes secrets | yes, this is the saved message |
| Normalizing | `events.normalize.ts` | makes messages of the same error equal | no, only used for the fingerprint and the incident title |

So the developer still sees which user or resource failed.

**Normalizing `message`** uses only a few rules on purpose:

| Rule | Original | Normalized |
|---|---|---|
| A UUID becomes `:uuid` | `User 550e8400-e29b-41d4-a716-446655440000 not found` | `User :uuid not found` |
| A whole number right after `user`, `order` or `product` (any case) becomes `:id` | `User 123 not found` | `User :id not found` |
| Repeated spaces become one | `Database   connection failed` | `Database connection failed` |
| Everything else stays | `Request failed with status 404` | `Request failed with status 404` |

To support another resource, add its name to `RESOURCE_NAMES`.

**Normalizing `endpoint`:** the host, query and `#` part are removed, extra slashes are dropped, and a part that is a number, UUID or 24-character id becomes `:id`. So `/api/users/123`, `/api/users/456` and `/api/users/:id` are equal. Other changing parts (such as a user name) stay, so it is best when the app sends the route pattern itself (`/api/users/:id`).

**Why a JSON array is hashed:** the field order is fixed, and `JSON.stringify` keeps the fields apart. With plain joined text, `ab` + `c` and `a` + `bc` would be the same.

**Known limits:** other changing values in a message (emails, dates, ids after other words) stay, so they give different fingerprints. An environment name that BugFlow learns later gives a new fingerprint (by id instead of name). Two cases can also group different errors: a word after a sensitive name is removed as a secret, so `Invalid token: expired` and `Invalid token: malformed` are equal; and a number in the address always counts as an id, so `/errors/404` and `/errors/500` are equal. They are grouped only when all the other fields are equal too.
