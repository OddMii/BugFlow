import type { ConnectionStatus } from '../types/event.types';

export const CONNECTION_LABELS: Record<ConnectionStatus, string> = {
  offline: 'Offline',
  awaiting_first_event: 'Awaiting first event',
  connected: 'Connected',
};
