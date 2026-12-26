import { format } from 'date-fns/format';
import { isSameYear } from 'date-fns/isSameYear';

export const formatSeenDate = (isoDate: string, now = new Date()) => {
  const date = new Date(isoDate);
  return format(date, isSameYear(date, now) ? 'MMM d, HH:mm' : 'MMM d, yyyy, HH:mm');
};
