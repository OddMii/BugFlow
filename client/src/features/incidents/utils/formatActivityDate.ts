import { format } from 'date-fns/format';
import { isSameYear } from 'date-fns/isSameYear';
import { isValid } from 'date-fns/isValid';

export const formatActivityDate = (isoDate: string, now = new Date()) => {
  const date = new Date(isoDate);
  if (!isValid(date)) return undefined;
  return format(date, isSameYear(date, now) ? "MMM d '·' HH:mm" : "MMM d, yyyy '·' HH:mm");
};
