# Error fingerprinting

How BugFlow decides that two errors are the same, why it works this way, and where it falls short.

A **fingerprint** is a short, fixed-length value calculated from an error. Errors with the same fingerprint belong to one incident. An **event** is one occurrence of an error; an **incident** is the problem that groups those events.

**In short:** BugFlow removes the changing parts of an error (such as ids), combines seven fields that identify it, and hashes them. The same hash in the same project means the same incident. The rules are fixed and predictable, but they compare text, not meaning.

You do not need to read the source code to follow this document; the code links are for those who want to change something. For the full pipeline and the data model, see [ARCHITECTURE.md](ARCHITECTURE.md).

| Section | Content |
|---|---|
| [Problem statement](#problem-statement) | Why duplicate incidents are a problem |
| [Fingerprint generation](#fingerprint-generation) | How fingerprints are generated, and from which fields |
| [Message normalization](#message-normalization) | Handling dynamic values |
| [Grouping rules](#grouping-rules) | What happens when a fingerprint matches |
| [Concurrency](#concurrency) | Preventing duplicate incidents |
| [Trade-offs](#trade-offs) | Alternatives, design decisions and known limitations |
| [Examples](#examples) | Screenshots and practical grouping scenarios |
| [Future improvements](#future-improvements) | Potential enhancements |
| [Summary](#summary) | The main points in four lines |

## Problem statement

Suppose an app produces 1,000 errors in a day, and all of them come from three problems.

![Without fingerprinting: 1,000 separate incidents. With fingerprinting: 3 incidents with 750, 200 and 50 occurrences](diagrams/fingerprint-problem.svg)

Every event is saved in both cases. Only the number of incidents changes, so the developer works on three problems instead of reading hundreds of duplicate reports. The occurrence count also shows which problem happens most.

Comparing the raw messages is not enough: `User 123 not found` and `User 456 not found` are different texts but the same problem. Comparing too loosely is also bad, because it hides one problem inside another. The strategy below looks for a balance between the two.

## Fingerprint generation

![Fingerprint flow: sanitize, normalize, build the input, hash with SHA-256, then create or update the incident and save the event](diagrams/fingerprint-flow.svg)

The diagram shows the logic only. Step 5 is not an unprotected "find, then create"; see [Concurrency](#concurrency).

The code is `createFingerprint` in [events.fingerprint.ts](../server/src/modules/events/events.fingerprint.ts). The server always calculates the fingerprint itself and ignores one sent by the app.

### A full example

The app sends this error (only the fields that matter here):

```json
{
  "type": "error",
  "message": "User 123 not found",
  "errorName": "NotFoundError",
  "environment": "production",
  "service": "shop-api",
  "endpoint": "/api/users/123?tab=orders",
  "method": "get"
}
```

1. **Sanitize:** recognized secrets are replaced with `[REDACTED]`: passwords, tokens, API keys and similar values. For example, `Login failed: password=abc123` becomes `Login failed: password=[REDACTED]`. This error has none, so nothing changes.
2. **Normalize:** the message becomes `User :id not found` and the endpoint becomes `/api/users/:id`.
3. **Build the input:** the project id comes from the API key, and the environment name is replaced with its id. The fields always have the same order: project, environment, service, error name, message, endpoint, method.

   ```json
   ["665f1c2ab7e4d90012a3b4c5",["id","665f1c2ab7e4d90012a3b4c6"],"shop-api","NotFoundError","User :id not found","/api/users/:id","GET"]
   ```

4. **Hash:** the SHA-256 of that text is the fingerprint.

   ```text
   14a659551c6077a08b97346312b6e9f59c50d36439958cf25dc3f73b6ad37fb8
   ```

5. **Look for the incident:** if this is the first such error, a new incident opens. When `User 456 not found` arrives later from `/api/users/456`, steps 2–4 give the same text and the same hash, so that incident now has 2 occurrences.

### Which fields are used

| Property | Included | Reason |
|---|---|---|
| Project ID | Yes | Keeps projects apart |
| Environment | Yes | Keeps deployment environments apart |
| Service | Yes | Keeps the services of an app apart |
| Error name | Yes | Tells error types apart |
| Normalized message | Yes | Says what went wrong, without the changing values |
| Normalized endpoint | Yes | Says which operation failed |
| HTTP method | Yes | `GET` and `DELETE` on one address are different operations |
| API key | No | Replacing a key must not split an incident |
| Timestamp | No | Changes on every occurrence |
| Response time | No | Changes on every occurrence |
| Stack trace | No | Line numbers can change with every release |
| App version | No | An incident should continue across releases |
| Status code | No | Not part of the current strategy; the other fields identify the error |

The excluded fields matter as much as the included ones: a single field that changes every time would give every event its own incident. They are not lost. Except for the API key, they are shown with each event in the incident's Event History.

### How the fields are combined

- **Environment** is compared by its BugFlow id, so renaming it does not split incidents. If the project does not have that environment, its name is used, ignoring upper and lower case.
- **Missing fields** count as `null`. Only the message is required. An event without a service is therefore not grouped with one that has a service.
- **Case:** the method and an unknown environment name ignore case. The message, error name, service and endpoint do not.
- **The fields are hashed as a JSON array**, not as joined text. With joined text, `ab` + `c` and `a` + `bc` would give the same fingerprint.

## Message normalization

Normalization replaces values that change between occurrences with a fixed placeholder. The code is in [events.normalize.ts](../server/src/modules/events/events.normalize.ts).

| Rule | Original | Normalized |
|---|---|---|
| A UUID becomes `:uuid` | `Job 550e8400-e29b-41d4-a716-446655440000 failed` | `Job :uuid failed` |
| A whole number right after `user`, `order` or `product` becomes `:id` | `Order 789 failed` | `Order :id failed` |
| Repeated spaces become one | `Database   connection failed` | `Database connection failed` |
| Everything else stays | `HTTP 404 error` | `HTTP 404 error` |

**Why not replace every number?** Because numbers often carry meaning. `HTTP 404 error` and `HTTP 500 error` are different problems. A missed rule leaves two incidents, which is easy to see. A rule that is too wide hides one problem inside another, which is not.

**The endpoint** is reduced to its path: the host, query and `#` part are removed, and a part that is a number, a UUID or a 24-character hexadecimal id becomes `:id`. So `/users/123?tab=1` and `/users/456` are both `/users/:id`.

**The original is kept.** The event stores the sanitized message, so the developer still sees which user failed. The normalized text is used only for the fingerprint and for the title of an automatic incident.

## Grouping rules

Two events belong together when all seven included fields are equal after normalization. Then:

| Situation | Result |
|---|---|
| No incident has this fingerprint | A new incident opens |
| The incident is open or investigating | The event is counted; the status stays |
| The incident is resolved, and the event was received after that | The event is counted and the incident reopens |
| The incident was deleted | A new incident opens; the old events do not join it |

If finding or updating the incident fails, the event is still saved, but without an incident. The next event with the same fingerprint tries again.

Manual bug reports have no fingerprint, so errors are never grouped into them.

## Concurrency

A failing app often sends the same new error many times at once. With a simple "find the incident, create it if missing", two requests could both find nothing and both create one. Four mechanisms prevent this:

| Mechanism | What it prevents |
|---|---|
| **Unique index** on project + fingerprint (automatic incidents only) | A second incident for the same error, even with several servers. The refused event is then counted on the existing incident |
| **Atomic update** (`$inc`, `$min`, `$max`) | Lost counts and wrong dates when events are counted at the same moment |
| **Transaction** around the incident and the event: both are saved, or neither is | A counted event that was not saved. Needs a MongoDB that supports transactions; see [Known limitations](#known-limitations) |
| **Waiting inside one server process**, used without transactions | Gaps in the incident numbers (`BUG-001`, `BUG-002`) when many first events arrive together |

The unique index is the final guarantee, so the server builds it before it accepts requests and does not start if that fails. The code is in [incidents.automatic.service.ts](../server/src/modules/incidents/incidents.automatic.service.ts) and [events.service.ts](../server/src/modules/events/events.service.ts).

## Trade-offs

### Why this strategy

| Alternative | Why it was not chosen |
|---|---|
| Compare the raw message | Every user id would open its own incident |
| Compare only the error name | Too wide: every `TypeError` in the app would be one incident |
| Compare the stack trace | Line numbers change between releases, and not every app sends one |
| Compare by similarity or AI | Results are harder to predict, explain and test, and a unique index needs an exact value |

Fixed rules give the same answer every time, a developer can explain any grouping by comparing seven fields, and MongoDB itself can enforce "one incident per error".

### Design decisions

| Decision | Benefit | Trade-off |
|---|---|---|
| SHA-256 of exact fields | Same input, same result; short, and easy to index | Does not understand that two texts mean the same |
| Message normalization | Groups messages that differ only in an id | Limited to the supported patterns |
| Include the endpoint | Fewer wrong groups | One root cause that affects several endpoints gives several incidents |
| Include the environment | Production problems stay separate from development ones | More incidents |
| Exclude the stack trace | A release does not split an incident | Different code paths with the same message are grouped |
| Exclude the app version | The history continues across releases | One incident can hold events of several versions |
| Exclude the status code | Fewer fields that can split an incident | The same error with 404 and with 500 is grouped |
| Unique index | No duplicate incidents | The index must exist before events are accepted |
| Atomic updates | No lost counts | Protect one document only; the incident and event together need a transaction |

### Known limitations

**BugFlow does not know the root cause.** It compares text by fixed rules, so it can be wrong in both directions.

| What can go wrong | When | Example |
|---|---|---|
| One problem becomes several incidents | The text or the place is different | `Database connection failed` and `Unable to connect to database` |
| | A changing value has no rule | `Invoice 55 failed` and `Invoice 56 failed` |
| | An environment is added to the project or removed from it after its errors arrived | The same error before and after |
| | The rules in the code change | A known error opens a new incident |
| Different problems become one incident | The difference is removed as a possible secret | `Invalid token: expired` and `Invalid token: malformed` |
| | The difference is a number in the address | `/errors/404` and `/errors/500` |
| The count is too high | The app sends the same request twice | A retry after a lost answer |
| | MongoDB has no transactions, and saving the event fails | The event was counted but not saved |

- **Transactions** need a replica set or Atlas. A plain local MongoDB does not have them; the [README](../README.md#1-mongodb) explains how to add them.
- **A wrong grouping cannot be fixed in the UI:** incidents cannot be merged or split by hand.

Consider these limits before relying on BugFlow in production.

## Examples

### In the app

The [demo app](../examples/express-demo/README.md) sent seven errors: three missing users (123, 456 and 789), one missing order, two database errors and one timeout. BugFlow opened **four** incidents:

![Four incidents: Request timeout with 1 occurrence, Database connection failed with 2, Order :id not found with 1, User :id not found with 3](screenshots/fingerprint-incidents.png)

The three user errors are one incident, titled `User :id not found`. Its Event History still shows each original message:

![Event History with three events: User 789 not found, User 456 not found, User 123 not found](screenshots/fingerprint-events.png)

### Same incident or not?

All other fields are equal in each row.

| Error A | Error B | Same incident? | Why |
|---|---|---|---|
| `User 123 not found` | `User 456 not found` | Yes | Only the id changed |
| `GET /users/123` | `GET /users/456` | Yes | Only the id changed |
| App version 1.0.0 | App version 2.0.0 | Yes | The version is not compared |
| `User 123 not found` | `Order 123 not found` | No | Different resource |
| `HTTP 404 error` | `HTTP 500 error` | No | These numbers have a meaning |
| `GET /users/123` | `DELETE /users/123` | No | Different method |
| Error in Development | Same error in Production | No | Different environment |

These rules are tested in [errorSeparation.test.ts](../server/test/integration/errorSeparation.test.ts) and [deduplication.test.ts](../server/test/integration/deduplication.test.ts).

## Future improvements

Ideas only; none of them is built.

- **Recognize more changing values**, such as emails, dates and more resource names.
- **Merge or split incidents by hand** when the grouping is wrong.
- **Let the app choose the group** by sending its own key.
- **Remember which rules made a fingerprint**, so the rules can change without opening new incidents.
- **Count a repeated request once.**
- **Suggest related incidents with AI**, and let the developer decide.

## Summary

- **What it does:** turns many repeated errors into one incident with a count.
- **How:** removes ids, then compares seven fields: project, environment, service, error name, message, endpoint and method.
- **Why this way:** the result is always the same and easy to explain.
- **The price:** it compares text, not meaning, so some groups will be wrong.
