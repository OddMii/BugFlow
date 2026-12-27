import { formatRelativeTime } from '../../../utils/formatRelativeTime';
import type { ProjectEvent } from '../types/event.types';

export const formatEventDetails = ({ environment, receivedAt }: Pick<ProjectEvent, 'environment' | 'receivedAt'>): string => {
  const time = formatRelativeTime(receivedAt).replace(/minutes?/, 'min').replace(/^just/, 'Just');
  return environment ? `${environment} · ${time}` : time;
};
