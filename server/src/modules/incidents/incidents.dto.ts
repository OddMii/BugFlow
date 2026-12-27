// The latest event as the details answer sends it; the events module builds it.
export interface LatestEvent {
  id: string;
  type: string;
  message: string;
  errorName?: string;
  stackTrace?: string;
  environment?: string;
  service?: string;
  endpoint?: string;
  method?: string;
  statusCode?: number;
  responseTime?: number;
  appVersion?: string;
  timestamp: string;
  receivedAt: string;
}

// latestEvent exists only in this answer; it is never saved in the incident.
export const toIncidentDetails = <T extends object>(incident: T, latestEvent: LatestEvent | null) => ({
  ...incident,
  latestEvent,
});
