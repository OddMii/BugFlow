# BugFlow Integration API

How an external application sends its errors to BugFlow.

## Contents

1. [Introduction](#1-introduction)
2. [Authentication](#2-authentication)
3. [Quick Start](#3-quick-start)
4. [Event Ingestion API](#4-event-ingestion-api)
5. [Event Payload Reference](#5-event-payload-reference)
6. [Response Codes](#6-response-codes)
7. [Rate Limits](#7-rate-limits)
8. [Security Guidelines](#8-security-guidelines)
9. [Express Integration Example](#9-express-integration-example)
10. [Troubleshooting](#10-troubleshooting)

---

## 1. Introduction

Your app can report its errors to BugFlow with one HTTP request. Each report is called an **event**: one error that happened once.

- You send events to `POST /api/events`.
- Events are saved in the project that owns your API key.
- You see them on the project's **Integration** tab, under Recent Events.
- The first event of a new error opens an incident on the **Incidents** tab. Repeats of the same error do not open another one; they are counted in it. If the incident was already resolved, a new repeat reopens it.

This page covers sending events. For every other endpoint, see [API.md](API.md).

## 2. Authentication

**Every event request needs an active API key.** A request without one is rejected.

The key tells BugFlow which project the event belongs to. This means:

- **You do not send a `projectId`.** The project comes from the key.
- A key can only write to its own project.
- Sending `projectId` or `apiKeyId` in the body is an error (`400`). This stops a payload from claiming another project.

### Get a key

1. Open the project in BugFlow, then the **Integration** tab.
2. Click **Create API Key** and give it a name.
3. Copy the key now. BugFlow shows the full key **only once**. It stores only a hash, so it cannot show the key again.

A key looks like `bf_` followed by random characters.

### Send the key

Use either header:

```
Authorization: Bearer <your key>
```

```
X-API-Key: <your key>
```

### Active and revoked keys

A key is **active** until someone revokes it on the Integration tab. A revoked key is rejected, and it cannot be turned on again. Create a new one instead. Events the key sent before it was revoked stay.

A missing, unknown or revoked key all get the same `401` answer, so nobody can tell if a key ever existed.

You can test a key without sending an event: `GET /api/api-keys/verify` with the key in a header returns `200` for an active key.

## 3. Quick Start

1. Create an API key (see above).
2. Keep it in an environment variable, not in your code:

   ```
   BUGFLOW_URL=http://localhost:5000
   BUGFLOW_API_KEY=bf_your_key_here
   ```

   `BUGFLOW_URL` is the address of the BugFlow **server** (not the dashboard page). Locally it is `http://localhost:5000`. For a hosted BugFlow, use the address of its server. The Integration tab shows it in its guide.

3. Send a test event. The commands below are for a Bash shell (Mac, Linux, Git Bash). In Windows PowerShell, use `$env:BUGFLOW_URL` instead of `$BUGFLOW_URL`, and `curl.exe` instead of `curl`:

   ```bash
   curl -X POST "$BUGFLOW_URL/api/events" \
     -H "Authorization: Bearer $BUGFLOW_API_KEY" \
     -H "Content-Type: application/json" \
     -d '{"type":"error","message":"Test error from curl"}'
   ```

4. You get `201` and a receipt:

   ```json
   { "id": "665f1c2e8b3a4d0012a1b2c3", "status": "received", "receivedAt": "2026-12-25T11:00:00.000Z", "incidentId": "665f1c2e8b3a4d0012a1b2d4" }
   ```

5. Open the Integration tab. The event shows in Recent Events, and the status changes to **Connected**.

Only `type` and `message` are required.

The same request in Python (needs `pip install requests`):

```python
import os, requests

response = requests.post(
    f"{os.environ['BUGFLOW_URL']}/api/events",
    headers={"X-API-Key": os.environ["BUGFLOW_API_KEY"]},
    json={"type": "error", "message": "Test error from Python"},
    timeout=3,
)
print(response.status_code, response.json())  # 201 {'id': '...', 'status': 'received', ...}
```

## 4. Event Ingestion API

### POST /api/events

Saves one event.

| | |
|---|---|
| **URL** | `{BUGFLOW_URL}/api/events` |
| **Headers** | `Content-Type: application/json` and one of `Authorization: Bearer <key>` or `X-API-Key: <key>` |
| **Body** | One JSON object, up to 64 KB (see the next section) |
| **Success** | `201` with `{ "id": "...", "status": "received", "receivedAt": "...", "incidentId": "..." }` |

Things to know:

- The key is checked **first**. A bad key gets `401` before the body is read.
- BugFlow sets `projectId`, `apiKeyId` and `receivedAt` itself. You cannot send them.
- If you send `environment` with a name that matches one of the project's environments (any letter case), the event is linked to it. Otherwise it is saved without a link, and the name you sent is kept.
- BugFlow answers with a receipt only. It does not send the saved event back. `incidentId` is the incident the event was added to; it can be `null`, and the event is saved then too.
- Sending the same event twice saves and counts it twice.
- Reporting should never break your app. Set a short timeout, ignore failures and do not wait for the answer to continue.

### Reading events

These are not part of the key flow. They are used by the dashboard and need no key yet:

- `GET /api/projects/:projectId/events?limit=5`: latest events, newest first (`limit` 1–100).
- `GET /api/projects/:projectId/events/stats`: totals and the connection status.

The connection status is `offline` (no active key), `awaiting_first_event` (an active key, but no event yet) or `connected` (an event came through a key that is still active). `connected` does not mean your app is running right now.

## 5. Event Payload Reference

### Fields

The limits below are the ones the server checks with Zod. Texts are trimmed first.

| Field | Type | Required | Limits |
|---|---|---|---|
| `type` | `"error"` | Yes | Only `error` for now |
| `message` | string | Yes | 1–2000 characters |
| `errorName` | string | No | Up to 100 characters, for example `TypeError` |
| `stackTrace` | string | No | Up to 20000 characters |
| `environment` | string | No | Up to 50 characters. A name such as `Production` |
| `service` | string | No | Up to 100 characters |
| `endpoint` | string | No | Up to 500 characters. Send the route pattern when you have it (`/api/users/:id`, not `/api/users/123`) |
| `method` | string | No | One of `GET`, `HEAD`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`, `TRACE`, `CONNECT`, in any letter case. Saved in upper case |
| `statusCode` | number | No | Whole number, 100–599 |
| `responseTime` | number | No | Milliseconds, 0 or more |
| `appVersion` | string | No | Up to 50 characters |
| `timestamp` | ISO 8601 string | No | Date with time, for example `2026-12-22T14:00:00.000Z`. When the error happened. Default: now |

Not allowed in the body:

| Field | Why |
|---|---|
| `projectId` | The API key decides the project. Sending it gives `400` |
| `apiKeyId` | The API key decides this. Sending it gives `400` |

Other unknown fields are ignored. The whole body may be at most 64 KB.

### Example request

```json
{
  "type": "error",
  "message": "Database connection failed",
  "errorName": "Error",
  "environment": "development",
  "service": "users-service",
  "endpoint": "/api/users",
  "method": "GET",
  "statusCode": 500
}
```

## 6. Response Codes

| Status | `error.code` | Meaning | What to do |
|---|---|---|---|
| `201` | none | **Created.** The event was successfully received and persisted. Body is `{ "id", "status": "received", "receivedAt", "incidentId" }` | Nothing |
| `400` | `VALIDATION_ERROR` | **Bad Request.** The event payload is invalid: a field is wrong, or `projectId` / `apiKeyId` was sent | Read `error.details`, which names the fields (for example `body.message`) |
| `400` | `BAD_REQUEST` | The body is not valid JSON | Fix the JSON |
| `401` | `INVALID_API_KEY` | **Unauthorized.** The API key is missing, invalid or revoked | Check the header and the key. Create a new key if it was revoked |
| `404` | `NOT_FOUND` | The key's project no longer exists | Create a project and a new key |
| `413` | `PAYLOAD_TOO_LARGE` | **Payload Too Large.** The request exceeds the configured payload size limit (64 KB) | Shorten `stackTrace` or `message` |
| `429` | `RATE_LIMIT_EXCEEDED` | **Too Many Requests.** The request exceeds the configured rate limit | Wait for the time in the `Retry-After` header |
| `503` | `DATABASE_UNAVAILABLE` | BugFlow cannot reach its database | Try again later |
| `500` | `INTERNAL_ERROR` | **Internal Server Error.** An unexpected server error occurred | Try again later |

Every error has this shape. `details` appears only for field errors and never contains the values you sent:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": [{ "field": "body.message", "message": "Too small: expected string to have >=1 characters" }]
  }
}
```

## 7. Rate Limits

| Limit | Value | Checked |
|---|---|---|
| Per IP address | 300 requests a minute | Before the key, so wrong keys count too |
| Per API key | 100 requests a minute | After the key is accepted |

Over a limit you get `429` with `Retry-After` and `RateLimit-*` headers.

- The counts are kept in memory. They reset when the server restarts and are not shared between server instances.
- Behind a proxy, the IP is the proxy's address unless Express `trust proxy` is set.
- Do not send the same error in a loop. Skip repeats, or send at most a few per minute for one error.

## 8. Security Guidelines

- **Keep the key secret.** Put it in an environment variable or a secret manager. Never commit it, and never put it in browser code: anyone who opens the page could read it.
- **Use one key per app or environment.** If one leaks, you revoke only that one.
- **Revoke a leaked key at once** on the Integration tab, then create a new one.
- **Use HTTPS** when BugFlow is not on your own machine. A key sent over plain HTTP can be read on the way.
- **Do not put secrets in events.** BugFlow replaces passwords, tokens, API keys, `Authorization` values, JWTs and `user:password@` in URLs with `[REDACTED]` before saving (so `password=hunter2` becomes `password=[REDACTED]`). This is a safety net and cannot find every secret, so do not send personal data or credentials on purpose.
- **A key can only send events.** It cannot read data or change anything else.
- **BugFlow has no user login yet.** Run the dashboard and the management API on a private network. See [Access in API.md](API.md#conventions).

### Limitations

These are the limits of the system today:

- 100 requests a minute for each API key.
- 300 requests a minute for each IP address.
- The maximum payload size is 64 KB.
- Never keep an API key in frontend code.
- Do not send passwords, tokens or personal data.
- Delivery is best-effort. BugFlow does not guarantee that every event reaches the server (for example, your app may time out or be offline), so do not rely on events as a full log.
- Sanitization does not guarantee that all sensitive data is found. It only looks for known patterns.

## 9. Express Integration Example

A full working app is in [examples/express-demo](../examples/express-demo/README.md). The main idea is a small reporter and an error handler.

**`.env`**

```
BUGFLOW_URL=http://localhost:5000
BUGFLOW_API_KEY=bf_your_key_here
```

**`bugflowReporter.ts`**

```ts
export const reportError = async (error: unknown, context: { endpoint?: string; method?: string; statusCode?: number } = {}) => {
  const err = error instanceof Error ? error : new Error(String(error));
  try {
    const response = await fetch(`${process.env.BUGFLOW_URL}/api/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": process.env.BUGFLOW_API_KEY ?? "" },
      body: JSON.stringify({
        type: "error",
        message: err.message || "Unknown error",
        errorName: err.name,
        environment: process.env.NODE_ENV,
        service: "my-app",
        ...context,
      }),
      signal: AbortSignal.timeout(3000), // do not wait long for BugFlow
    });
    return response.ok;
  } catch {
    return false; // reporting must never break your app
  }
};
```

**Error handler** (put it after all your routes):

```ts
import type { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const statusCode = 500;
  void reportError(err, { endpoint: req.originalUrl, method: req.method, statusCode });
  res.status(statusCode).json({ error: "Internal server error" });
};
```

Notes:

- `void` means the handler does not wait for BugFlow to answer.
- Node.js needs a version with built-in `fetch` (18 or later). The `.env` file is not read by Node by itself: use `node --env-file=.env` or the `dotenv` package.
- `environment` should match an environment name in your project (for example `Production`) so the event is linked to it.
- The demo also has a test that sends one real event and checks that BugFlow saved it.

## 10. Troubleshooting

| Problem | Likely cause | Fix |
|---|---|---|
| `401 INVALID_API_KEY` | Missing header, a typo, an extra space, or a revoked key | Check the header name and the full key. On the Integration tab, check that the key is active. Test it with `GET /api/api-keys/verify` |
| `400 VALIDATION_ERROR` naming `body.projectId` | You sent `projectId` | Remove it. The key already identifies the project |
| `400 VALIDATION_ERROR` naming `body.type` or `body.message` | A required field is missing, or `type` is not `error` | Send `type: "error"` and a non-empty `message` |
| `400 BAD_REQUEST` | The body is not valid JSON, or `Content-Type` is not `application/json` | Check the JSON and the header |
| `404 NOT_FOUND` | The key's project was deleted | Create a new project and key |
| `413 PAYLOAD_TOO_LARGE` | Body over 64 KB | Cut the stack trace |
| `429 RATE_LIMIT_EXCEEDED` | Too many events | Wait for `Retry-After`. Send fewer events |
| The request never arrives | Wrong `BUGFLOW_URL`, BugFlow is not running, or a firewall | Open `{BUGFLOW_URL}/api/health`. It should return `{ "ok": true }` |
| `201`, but no event on the dashboard | You are looking at another project | Events show only in the project that owns the key |
| Status stays **Awaiting first event** | No event has come through an active key | Send a test event (see Quick Start) |
| Event has no environment | The `environment` name matches none in the project | Use a name from the project's settings, or add it there. Any letter case works |
| `[REDACTED]` appears in a message | BugFlow removed something that looked like a secret | This is expected. Do not send secrets |
