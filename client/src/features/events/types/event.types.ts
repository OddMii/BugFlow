export interface ProjectEvent {
  id: string;
  projectId: string;
  type: string;
  message: string;
  environment?: string;
  service?: string;
  incidentId?: string;
  incidentNumber?: number;
  timestamp: string;
  receivedAt: string;
}

export type ConnectionStatus = 'offline' | 'awaiting_first_event' | 'connected';

export interface EventStats {
  totalEvents: number;
  lastEventReceivedAt: string | null;
  activeApiKeys: number;
  connectionStatus: ConnectionStatus;
}
