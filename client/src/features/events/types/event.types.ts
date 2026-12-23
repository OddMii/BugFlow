export interface ProjectEvent {
  id: string;
  projectId: string;
  type: string;
  message: string;
  environment?: string;
  timestamp: string;
  receivedAt: string;
}

export type ConnectionStatus = 'waiting' | 'connected' | 'inactive';

export interface EventStats {
  totalEvents: number;
  lastEventReceivedAt: string | null;
  activeApiKeys: number;
  connectionStatus: ConnectionStatus;
}
