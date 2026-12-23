import type { Event } from "./events.types";

type Maybe<T> = T | null | undefined;

interface StoredEvent {
  _id: { toString(): string };
  projectId: { toString(): string };
  apiKeyId: { toString(): string };
  type: Event["type"];
  message: string;
  errorName?: Maybe<string>;
  stackTrace?: Maybe<string>;
  environmentId?: Maybe<{ toString(): string }>;
  environment?: Maybe<string>;
  service?: Maybe<string>;
  endpoint?: Maybe<string>;
  method?: Maybe<string>;
  statusCode?: Maybe<number>;
  responseTime?: Maybe<number>;
  appVersion?: Maybe<string>;
  timestamp: Date;
  receivedAt: Date;
}

export const toEventResponse = (stored: StoredEvent): Event => ({
  id: stored._id.toString(),
  projectId: stored.projectId.toString(),
  apiKeyId: stored.apiKeyId.toString(),
  type: stored.type,
  message: stored.message,
  ...(stored.errorName != null && { errorName: stored.errorName }),
  ...(stored.stackTrace != null && { stackTrace: stored.stackTrace }),
  environmentId: stored.environmentId ? stored.environmentId.toString() : null,
  ...(stored.environment != null && { environment: stored.environment }),
  ...(stored.service != null && { service: stored.service }),
  ...(stored.endpoint != null && { endpoint: stored.endpoint }),
  ...(stored.method != null && { method: stored.method }),
  ...(stored.statusCode != null && { statusCode: stored.statusCode }),
  ...(stored.responseTime != null && { responseTime: stored.responseTime }),
  ...(stored.appVersion != null && { appVersion: stored.appVersion }),
  timestamp: stored.timestamp.toISOString(),
  receivedAt: stored.receivedAt.toISOString(),
});
