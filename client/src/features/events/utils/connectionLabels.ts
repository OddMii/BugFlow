import type { ConnectionStatus } from '../types/event.types';

export const CONNECTION_LABELS: Record<ConnectionStatus, string> = {
  waiting: 'Waiting for first event',
  connected: 'Connected',
  inactive: 'Inactive',
};
