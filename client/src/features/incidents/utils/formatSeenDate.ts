import { format } from 'date-fns/format';
import { isSameYear } from 'date-fns/isSameYear';

export const formatSeenDay = (isoDate: string, now = new Date()) => {
  const date = new Date(isoDate);
  return format(date, isSameYear(date, now) ? 'MMM d' : 'MMM d, yyyy');
};

export const formatSeenTime = (isoDate: string) => format(new Date(isoDate), 'hh:mm a');
