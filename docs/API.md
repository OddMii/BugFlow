# BugFlow REST API

Base URL in development: `http://localhost:5000` (the client reaches it through the dev proxy at `/api`).
All requests and responses are JSON (`Content-Type: application/json`). There is no user login. Only `POST /api/events` and `GET /api/api-keys/verify` need an API key (reading events and stats needs none yet).

You can try every endpoint with the [Postman collection](../server/postman/BugFlow.postman_collection.json).

## Contents

- [What changed in v1.4](#what-changed-in-v14)
- [Conventions](#conventions)
- [Health](#health)
- [Projects](#projects)
- [Environments](#environments)
- [Incidents](#incidents)
- [API keys](#api-keys)
- [Events](#events)
- [Error codes](#error-codes)

## What changed in v1.4

Errors sent by an app are now grouped into incidents automatically.

| Method | Endpoint | Change |
|---|---|---|
| `POST` | [`/api/events`](#post-apievents) | Opens, counts or reopens an incident. The receipt also has `receivedAt` and `incidentId` |
| `GET` | [`/api/incidents`](#get-apiincidents) | Automatic incidents have `occurrenceCount`, `firstSeenAt`, `lastSeenAt`, `latestEventId` and `fingerprint` |
| `GET` | [`/api/incidents/:id`](#get-apiincidentsid) | The same fields, plus `latestEvent` |
| `GET` | [`/api/incidents/:incidentId/events`](#get-apiincidentsincidentidevents) | New: the events of one incident, in pages |
| `GET` | [`/api/projects/:projectId/events`](#get-apiprojectsprojectidevents) | Each event has `incidentId` and `incidentNumber` when it belongs to an incident |

An app that already sends events does not need to change its request.

## Conventions

- **Ids** are 24-character hex strings (MongoDB ObjectIds). Anything else in an id position gives `400`.
- **Dates** are ISO 8601 strings in UTC.
- **Text fields** are trimmed before they are checked. An empty text for an optional field means "not filled in".
- **PATCH** changes only the fields you send. Send at least one.
- **Unknown fields** in a body (for example `status` or `number` when creating an incident) are ignored.
- **Access:** an API key is for sending events only: `requireApiKey` guards just `POST /api/events` and `GET /api/api-keys/verify`, and a key grants nothing else. There is no user authentication yet, so the management API (every other route: projects, keys, incidents, events reading) has no check at all and must stay on a private network. Before a public deployment, add authentication, permissions and HTTPS.
- **Errors** always have the same shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": [{ "field": "body.name", "message": "Too small: expected string to have >=2 characters" }]
  }
}
```

`details` appears only when specific fields are at fault. It never contains the values you sent.

## Health

### GET /api/health

Checks that the server is running.

- **Response 200:** `{ "ok": true }`

---

## Projects

### The Project object

```json
{
  "id": "665f1c2e8b3a4d0012a1b2c3",
  "name": "ShopSphere",
  "description": "Online store",
  "technologies": ["React", "Node.js"],
  "websiteUrl": "https://example.com",
  "icon": "cart",
  "environments": [{ "id": "665f1c2e8b3a4d0012a1b2c4", "name": "Production" }],
  "incidentCounter": 3,
  "createdAt": "2026-12-01T10:00:00.000Z",
  "updatedAt": "2026-12-01T10:00:00.000Z"
}
```

`incidentCounter` is the last BUG number given out in the project. It only goes up.

| Field | Rules |
|---|---|
| `name` | 2–50 characters, unique (capital letters do not count) |
| `description` | 2–200 characters |
| `technologies` | up to 30 items, 1–50 characters each. Default `[]` |
| `websiteUrl` | an `http` or `https` URL, up to 2048 characters, or `""` for none |
| `icon` | `cart`, `cloud`, `cpu`, `database`, `dollar`, `folder`, `globe`, `graph`, `mobile`, `server`, `shield` |
| `environments` | up to 5. Each: `name` (1–50 characters, unique inside the project, not `unknown`, `not specified` or `unknown / not specified`), and an optional `id` |

### GET /api/projects

Lists projects.

| Query parameter | Required | Description |
|---|---|---|
| `search` | no | Part of the name, not case sensitive (max 50 characters) |
| `sort` | no | `updated` (default), `newest`, `oldest`, `name-asc`, `name-desc` |

- **Response 200:** an array of Project objects.
- **Errors:** `400` for a bad query.

### POST /api/projects

Creates a project.

- **Body:** `name` and `description` are required. `technologies`, `websiteUrl`, `icon` and `environments` are optional.

```json
{
  "name": "ShopSphere",
  "description": "Online store",
  "technologies": ["React"],
  "websiteUrl": "https://example.com",
  "icon": "cart",
  "environments": [{ "name": "Production" }]
}
```

- **Response 201:** the new Project object.
- **Errors:** `400` invalid data, `409` the name is already used.

### GET /api/projects/:id

- **Response 200:** the Project object.
- **Errors:** `400` bad id, `404` unknown project.

### PATCH /api/projects/:id

Changes the fields you send. To keep an existing environment, send it with its `id`. To add one, send it without an `id`. An environment you leave out is removed, and the incidents that used it become "unknown environment".

```json
{ "description": "Updated text", "environments": [{ "id": "665f1c2e8b3a4d0012a1b2c4", "name": "Prod" }, { "name": "Staging" }] }
```

- **Response 200:** the updated Project object.
- **Errors:** `400` invalid data or no field sent, `404` unknown project, `409` the name is already used.

### DELETE /api/projects/:id

Deletes the project with its incidents, API keys and events.

- **Response 204:** no body.
- **Errors:** `400` bad id, `404` unknown project.

---

## Environments

An environment belongs to one project. Renaming keeps its id, so incidents keep pointing to it.

### GET /api/projects/:id/environments

- **Response 200:** `[{ "id": "...", "name": "Production" }]`
- **Errors:** `400`, `404` unknown project.

### POST /api/projects/:id/environments

- **Body:** `{ "name": "Staging" }` (1–50 characters)
- **Response 201:** the new environment `{ "id", "name" }`.
- **Errors:** `400` invalid name (or a reserved name), `404` unknown project, `409` the name is already used or the project already has 5 environments.

### PATCH /api/projects/:id/environments/:environmentId

- **Body:** `{ "name": "Pre-production" }`
- **Response 200:** the renamed environment `{ "id", "name" }`.
- **Errors:** `400`, `404` unknown project or environment, `409` the name is already used.

### DELETE /api/projects/:id/environments/:environmentId

Incidents that used it become "unknown environment" (`environmentId` is `null`).

- **Response 204:** no body.
- **Errors:** `400`, `404` unknown project or environment.

---

## Incidents

### The Incident object

```json
{
  "id": "665f1d008b3a4d0012a1b300",
  "projectId": "665f1c2e8b3a4d0012a1b2c3",
  "number": 1,
  "title": "Checkout button not responding",
  "description": "Nothing happens after clicking Place Order.",
  "category": "Functional",
  "severity": "High",
  "status": "resolved",
  "environmentId": "665f1c2e8b3a4d0012a1b2c4",
  "source": "manual",
  "stepsToReproduce": "1. Open checkout\n2. Click Place Order",
  "expectedBehavior": "The order is placed.",
  "actualBehavior": "The page does not change.",
  "affectedUrl": "https://example.com/checkout",
  "resolvedAt": "2026-12-02T09:00:00.000Z",
  "resolutionNote": "Fixed in release 1.4",
  "statusHistory": [
    {
      "id": "665f1d708b3a4d0012a1b301",
      "previousStatus": "open",
      "newStatus": "resolved",
      "changedAt": "2026-12-02T09:00:00.000Z",
      "note": "Fixed in release 1.4",
      "triggeredBy": "user"
    }
  ],
  "createdAt": "2026-12-01T10:30:00.000Z",
  "updatedAt": "2026-12-02T09:00:00.000Z"
}
```

`number` is the BUG number inside the project (BUG-001 is `1`). It is never reused. Optional fields that are empty are left out of the answer. `resolvedAt` and `resolutionNote` exist only while the status is `resolved`.

**An automatic incident** has five more fields. This one was opened by `User 123 not found`, and `User 456 not found` was counted on it:

```json
{
  "id": "6b30fa6d522a0b3bfb924476",
  "projectId": "6b30fa6d211167df4350bf83",
  "number": 1,
  "title": "User :id not found",
  "description": "User 123 not found",
  "category": "Backend",
  "severity": "Medium",
  "status": "open",
  "environmentId": "6b30fa6d211167df4350bf84",
  "source": "automatic",
  "fingerprint": "5aae53ed20abb4316dbf01777a0a29c9aa843bc59b1826e5c9fcc2e952cb2074",
  "occurrenceCount": 2,
  "firstSeenAt": "2026-12-27T11:45:49.276Z",
  "lastSeenAt": "2026-12-27T11:45:49.315Z",
  "latestEventId": "6b30fa6d211167df4350bf91",
  "statusHistory": [],
  "createdAt": "2026-12-27T11:45:49.286Z",
  "updatedAt": "2026-12-27T11:45:49.315Z"
}
```

The `title` is the message without its changing values; the `description` is the message of the first event. How errors are grouped is explained in [FINGERPRINTING.md](FINGERPRINTING.md).

`triggeredBy` in a history record says who changed the status: `user` (a person) or `system` (BugFlow itself, when it reopens a resolved incident because its error came back; the record's `note` is then `A new matching error was received.`). The server sets it. Older records do not have it.

| Field | Rules |
|---|---|
| `title` | 2–120 characters |
| `description` | 2–2000 characters |
| `category` | `Functional`, `UI / Visual`, `Responsive`, `Logic`, `Performance`, `Frontend`, `Backend`, `Security`, `Other` |
| `severity` | `Low`, `Medium`, `High`, `Critical` |
| `status` | `open`, `investigating`, `resolved`. Set by the server (`open` at creation) |
| `environmentId` | the id of an environment of the same project, or `null` for unknown |
| `source` | `manual` or `automatic`. Set by the server (`manual` for `POST /api/incidents`, `automatic` when an event opened it) |
| `fingerprint` | Identifies the group of errors. Only on `automatic` incidents, like the four fields below |
| `occurrenceCount` | How many events belong to the incident, at least 1 |
| `firstSeenAt`, `lastSeenAt` | When the server received the error for the first and the last time (`receivedAt`, never the `timestamp` the app sent) |
| `latestEventId` | The id of the event with the latest `receivedAt`, the same event as `lastSeenAt` |
| `stepsToReproduce` | up to 2000 characters |
| `expectedBehavior`, `actualBehavior` | up to 1000 characters each |
| `affectedUrl` | a valid URL, up to 2048 characters |
| `resolutionNote` | up to 500 characters |

### GET /api/incidents

Lists the incidents of one project.

| Query parameter | Required | Description |
|---|---|---|
| `projectId` | **yes** | The project's id |
| `search` | no | Part of the title, not case sensitive |
| `status` | no | `open`, `investigating`, `resolved` |
| `severity` | no | `Low`, `Medium`, `High`, `Critical` |
| `category` | no | One of the categories above |
| `environment` | no | An environment id, or `unknown` for incidents with no environment |
| `sort` | no | `updated` (default), `newest`, `oldest`, `severity-desc`, `severity-asc` |

- **Response 200:** an array of Incident objects. Automatic incidents include `occurrenceCount`, `firstSeenAt`, `lastSeenAt`, `latestEventId` and `fingerprint`; manual ones have none of them. Events and stack traces are never in the list; read them from [`GET /api/incidents/:incidentId/events`](#get-apiincidentsincidentidevents).
- **Errors:** `400` missing or invalid parameter.

### POST /api/incidents

Creates an incident. The server sets `number`, `status` (`open`), `source` (`manual`) and the dates.

- **Body:** `projectId`, `title`, `description`, `category` and `severity` are required. The rest is optional.

```json
{
  "projectId": "665f1c2e8b3a4d0012a1b2c3",
  "title": "Checkout button not responding",
  "description": "Nothing happens after clicking Place Order.",
  "category": "Functional",
  "severity": "High",
  "environmentId": "665f1c2e8b3a4d0012a1b2c4",
  "stepsToReproduce": "1. Open checkout\n2. Click Place Order",
  "expectedBehavior": "The order is placed.",
  "actualBehavior": "The page does not change.",
  "affectedUrl": "https://example.com/checkout"
}
```

- **Response 201:** the new Incident object.
- **Errors:** `400` invalid data, or `environmentId` is not an environment of this project; `404` unknown project.

### GET /api/incidents/:id

- **Response 200:** the Incident object, plus `latestEvent`: the event named by `latestEventId`, with the same fields as an event in [`GET /api/incidents/:incidentId/events`](#get-apiincidentsincidentidevents) (error context and `stackTrace`). It is `null` for a manual incident, and when that event is missing (for example, its save failed). Only this answer has `latestEvent`; the list and the answers to changes do not, and it is not stored in the incident.
- **Errors:** `400` bad id, `404` unknown incident.

Shortened example (the other Incident fields and the rest of the event are left out here):

```json
{
  "id": "6b30fa6d522a0b3bfb924476",
  "title": "User :id not found",
  "occurrenceCount": 2,
  "latestEventId": "6b30fa6d211167df4350bf91",
  "latestEvent": {
    "id": "6b30fa6d211167df4350bf91",
    "incidentId": "6b30fa6d522a0b3bfb924476",
    "message": "User 456 not found",
    "method": "GET",
    "endpoint": "/api/users/:id",
    "statusCode": 404,
    "receivedAt": "2026-12-27T11:45:49.315Z"
  }
}
```

### PATCH /api/incidents/:id

Edits fields. It never changes `projectId`, `number`, `status` or `source`. Send `""` for an optional text to clear it, or `null` for `environmentId`.

```json
{ "severity": "Critical", "affectedUrl": "" }
```

- **Response 200:** the updated Incident object.
- **Errors:** `400` invalid data, no field sent, or an environment of another project; `404` unknown incident; `409` the incident is resolved (reopen it first).

### POST /api/incidents/:id/status

The only way to change a status. The server writes the new status, the history record, `resolvedAt` and `resolutionNote` in one step.

| From | Allowed to |
|---|---|
| `open` | `investigating`, `resolved` |
| `investigating` | `open`, `resolved` |
| `resolved` | `open` (reopen: clears `resolvedAt` and `resolutionNote`) |

A `resolved` request can answer with `status: "open"`: a matching error arrived while the change was being saved, so the incident was reopened at once. The history has both records.

- **Body:** `status` is required. `resolutionNote` is allowed only with `resolved`.

```json
{ "status": "resolved", "resolutionNote": "Fixed in release 1.4" }
```

- **Response 200:** the updated Incident object, with a new `statusHistory` record.
- **Errors:** `400` invalid status, or a note with a status other than `resolved`; `404` unknown incident; `409` the change is not allowed, or someone else changed the status at the same time.

### GET /api/incidents/:incidentId/events

The events that belong to one incident, one page at a time.

- **Query:** `page`, a whole number from 1 to 100000 (default 1), `limit`, from 1 to 50 (default 10), and `sort`: `newest` (default) or `oldest`. Anything else is a `400`; a field name is not accepted as `sort`.
- **Order:** by `receivedAt`. Events received in the same millisecond are ordered by their id, in the same direction, so the order is always the same.
- **Response 200:** `data` (the events) and `pagination`. A manual incident, and a page after the last one, give an empty `data`.
- **Errors:** `400` bad id, page, limit or sort; `404` unknown incident.

```http
GET /api/incidents/6b30fa6d522a0b3bfb924476/events?page=1&limit=10&sort=newest
```

```json
{
  "data": [
    {
      "id": "6b30fa6d211167df4350bf91",
      "incidentId": "6b30fa6d522a0b3bfb924476",
      "projectId": "6b30fa6d211167df4350bf83",
      "type": "error",
      "message": "User 456 not found",
      "errorName": "NotFoundError",
      "environment": "production",
      "service": "shop-api",
      "endpoint": "/api/users/:id",
      "method": "GET",
      "statusCode": 404,
      "responseTime": 20,
      "appVersion": "1.4.0",
      "stackTrace": "NotFoundError: User 456 not found\n    at getUser (users.js:10:9)",
      "timestamp": "2026-12-27T11:45:49.315Z",
      "receivedAt": "2026-12-27T11:45:49.315Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 2,
    "totalPages": 1,
    "hasNextPage": false
  }
}
```

The example shows only the first of the two events.

| Event field | Notes |
|---|---|
| `id`, `incidentId`, `projectId`, `type`, `message`, `timestamp`, `receivedAt` | Always there |
| `errorName`, `environment`, `service`, `endpoint`, `method`, `statusCode`, `responseTime`, `appVersion`, `stackTrace` | Only when the app sent them |

`apiKeyId`, `environmentId` and `fingerprint` are not sent.

| Pagination field | Notes |
|---|---|
| `page`, `limit` | The page and page size that were used |
| `total` | Events on all pages |
| `totalPages` | `0` when there are no events |
| `hasNextPage` | `true` when there is a page after this one |

### DELETE /api/incidents/:id

The incident's events are kept; they only lose their link to it. If the same error arrives again, a new incident is opened.

- **Response 204:** no body.
- **Errors:** `400` bad id, `404` unknown incident.

---

## API keys

### GET /api/api-keys?projectId=

Lists the API keys of a project, newest first.

- **Query:** `projectId` (valid id, required).
- **Response 200:** a list of `id`, `projectId`, `name`, `keyPrefix`, `createdAt` and, when set, `lastUsedAt` and `revokedAt`. Never the full key or its hash: the database read leaves `keyHash` out (projection) and the answer is built field by field (`toApiKeyResponse`).
- **Errors:** `400` missing or bad `projectId`; `404` unknown project.

### POST /api/api-keys

Creates an API key for an existing project.

- **Body:** `projectId` (valid id), `name` (trimmed, 2–50 characters).
- **Response 201:** `id`, `projectId`, `name`, `keyPrefix`, `createdAt` and `key`, the full key. **The key is shown only here.** The server saves only its hash and cannot show it again.
- **Errors:** `400` bad `projectId` or `name`; `404` unknown project.
- Deleting a project (`DELETE /api/projects/:id`) also deletes its API keys.

### POST /api/api-keys/:id/revoke?projectId=

Revokes one API key. The key stays in the database with `revokedAt` set; it is not deleted.

- **Query:** `projectId` (valid id, required). The key must belong to this project.
- **Response 200:** the public data of the key (same fields as in the list) with `revokedAt`.
- **Rules:** a revoked key cannot be activated again. Revoking never touches other keys. A second revoke of the same key answers 200 and keeps the first `revokedAt`. Events already sent with the key stay.
- **Errors:** `400` bad `id` or `projectId`; `404` unknown key, or a key of another project.

### POST /api/projects/:projectId/api-keys/:keyId/revoke

Same as the revoke above, with both ids in the path (no query). The client uses this one. **Response 200** and rules are the same; `400` bad `projectId` or `keyId`; `404` unknown key, or a key of another project.

### GET /api/api-keys/verify

Checks an API key. It is also the pattern for any route that must be called with a key (`requireApiKey` in the apiKeys module).

- **Header:** `Authorization: Bearer <key>` or `X-API-Key: <key>`.
- **Response 200:** `id`, `projectId`, `name` of the key. Sets `lastUsedAt`.
- **Errors:** `401` (`INVALID_API_KEY`, message "Invalid or missing API key") when the key is missing, unknown or revoked. All three get the identical answer, so nobody can tell whether a key ever existed or was revoked. A revoked key is not counted as used.

## Events

An event is one occurrence of an error in an external app. The first event of a new error opens an incident; later events of the same error are counted on it.

### POST /api/events

Saves one event. The external app calls it with its API key.

- **Header:** `Authorization: Bearer <key>` or `X-API-Key: <key>`. The key is checked first, so a bad key gets `401` before the body is read. A valid key also sets its `lastUsedAt`.
- **Body, required:** `type` (only `error` for now) and `message` (trimmed, 1–2000 characters).
- **Body, optional:** `errorName` (100), `stackTrace` (20000), `environment` (a name, 50), `service` (100), `endpoint` (500), `method` (an HTTP method, any letter case; saved in upper case), `statusCode` (whole number 100–599), `responseTime` (milliseconds, 0 or more), `appVersion` (50) and `timestamp` (ISO date with time, when it happened; default: now).
- **Set by the server, never by the body:** `id`, `projectId` and `apiKeyId` (both from the key, so a key can only write to its own project), `receivedAt` and `environmentId`. Sending `projectId` or `apiKeyId` in the body is a `400`; the other keys are ignored. If the key's project no longer exists, the answer is `404` and nothing is saved.
- **`environmentId`:** the id of the environment of the project whose name equals `environment` (any letter case), or `null` when no name was sent or none matches.
- **Response 201:** only a receipt (example below). `receivedAt` is when the server got the event. `incidentId` is the incident the event belongs to, or `null` when adding it to an incident failed. The saved event is not sent back.
- **Incident:** when no automatic incident of the project has the event's fingerprint, the server opens one; otherwise it updates `occurrenceCount`, `lastSeenAt` and `latestEventId` of the existing one, and reopens it if it was resolved before the event was received (see [Automatic incidents](ARCHITECTURE.md#automatic-incidents)). The event is then saved with the id of that incident. If the incident part fails, the event is still saved, without an incident, and the answer is still `201`. If saving the event fails, the answer is an error, and with MongoDB transactions the incident is unchanged (see [Event processing pipeline](ARCHITECTURE.md#event-processing-pipeline)).
- **Sending the same event twice** saves and counts it twice.
- **Size:** the body may be at most 64KB; a bigger one gets `413` (`PAYLOAD_TOO_LARGE`).
- **Secrets:** in the text fields, passwords, tokens, API keys, `Authorization` values, JWTs and `user:password@` in URLs are replaced with `[REDACTED]` before saving (for example `password=hunter2` becomes `password=[REDACTED]`).
- **Rate limits:** per IP address 300 requests a minute (checked before the key, so wrong keys count too) and per API key 100 requests a minute (checked after it). Over the limit gets `429` (`RATE_LIMIT_EXCEEDED`, "Too many requests") with `Retry-After` and `RateLimit-*` headers. The counts are in memory: they reset when the server restarts and are not shared between server instances. Behind a proxy the IP is the proxy's unless Express `trust proxy` is set.
- **Errors:** `400` bad body; `401` (`INVALID_API_KEY`) key missing, unknown or revoked (one identical answer); `413` body over 64KB; `429` rate limit.
- Events are stored in their own collection `events`, not inside the project or an incident. Deleting a project deletes its events. Revoking a key keeps the events it already sent.

Request body:

```json
{
  "type": "error",
  "message": "User 456 not found",
  "errorName": "NotFoundError",
  "environment": "production",
  "service": "shop-api",
  "endpoint": "/api/users/:id",
  "method": "GET",
  "statusCode": 404
}
```

Response `201`:

```json
{
  "id": "6b30fa6d211167df4350bf91",
  "status": "received",
  "receivedAt": "2026-12-27T11:45:49.315Z",
  "incidentId": "6b30fa6d522a0b3bfb924476"
}
```

### GET /api/projects/:projectId/events

The most recent events of one project, newest first (by `receivedAt`, then id).

- **Query:** `limit`, a whole number from 1 to 100. Default 5. Anything else (`0`, `101`, `abc`, `2.5`, empty) is a `400` naming `query.limit`.
- **Response 200:** an array of events (empty when there are none): `id`, `projectId`, `apiKeyId`, `type`, `message`, `environmentId` (or `null`), `timestamp`, `receivedAt`, plus the optional fields that were sent (`errorName`, `stackTrace`, `environment`, `service`, `endpoint`, `method`, `statusCode`, `responseTime`, `appVersion`) and, when the event belongs to an incident, `incidentId` and `incidentNumber` (`1` for `BUG-001`; both are left out when there is none, for example after the incident was deleted).
- **Errors:** `400` bad project id or limit; `404` unknown project.

Shortened example (other fields are left out here):

```json
[
  {
    "id": "6b30fa6d211167df4350bf91",
    "projectId": "6b30fa6d211167df4350bf83",
    "apiKeyId": "6b30fa6d211167df4350bf86",
    "type": "error",
    "message": "User 456 not found",
    "environmentId": "6b30fa6d211167df4350bf84",
    "environment": "production",
    "timestamp": "2026-12-27T11:45:49.315Z",
    "receivedAt": "2026-12-27T11:45:49.315Z",
    "incidentId": "6b30fa6d522a0b3bfb924476",
    "incidentNumber": 1
  }
]
```

### GET /api/projects/:projectId/events/stats

```json
{ "totalEvents": 24, "lastEventReceivedAt": "2026-12-22T14:00:01.000Z", "activeApiKeys": 2, "connectionStatus": "connected" }
```

- `totalEvents`: all events of the project.
- `lastEventReceivedAt`: `receivedAt` of the newest event, or `null` when there is none.
- `activeApiKeys`: keys of the project that are not revoked.
- `connectionStatus`: `offline` (no active key), `awaiting_first_event` (an active key, but no event has come through an active key) or `connected` (an event came through a key that is still active, however long ago). `connected` says the integration worked before with a key that is still active; it does not say the external app is running now.
- **Errors:** `400` bad project id; `404` unknown project.

---

## Error codes

| HTTP status | `error.code` | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | A body, a query parameter or an id is invalid. `details` names the fields (`body.name`, `query.projectId`, `params.id`) |
| 400 | `BAD_REQUEST` | The body is not valid JSON |
| 401 | `INVALID_API_KEY` | The API key is missing, unknown or revoked |
| 404 | `NOT_FOUND` | Unknown route, project, environment or incident |
| 409 | `CONFLICT` | A used name, a sixth environment, an incident that cannot be edited or moved to that status, or a status changed at the same time |
| 413 | `PAYLOAD_TOO_LARGE` | The body is too large |
| 429 | `RATE_LIMIT_EXCEEDED` | Too many events from one IP address or one API key (see `POST /api/events`) |
| 503 | `DATABASE_UNAVAILABLE` | The server cannot reach MongoDB |
| 500 | `INTERNAL_ERROR` | Anything else. The message is always "Internal server error" |
