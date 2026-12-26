import { format } from 'date-fns/format';
import { isSameYear } from 'date-fns/isSameYear';
import { formatRelativeTime } from '../../../utils/formatRelativeTime';

export const formatSeenTime = (isoDate: string) => format(new Date(isoDate), 'h:mm a');

export const formatSeenDay = (isoDate: string) => format(new Date(isoDate), 'MMM d, yyyy');

export const formatSeenAgo = (isoDate: string) => formatRelativeTime(isoDate).replace(/minutes?/, 'min');

export const formatEventDate = (isoDate: string, now = new Date()) => {
  const date = new Date(isoDate);
  return format(date, isSameYear(date, now) ? 'MMM d, HH:mm:ss' : 'MMM d, yyyy, HH:mm:ss');
};

export const formatEventRowDate = (isoDate: string, now = new Date()) => {
  const date = new Date(isoDate);
  return format(date, isSameYear(date, now) ? 'MMM d, HH:mm' : 'MMM d, yyyy, HH:mm');
};

export const formatReportedDate = (isoDate: string, now = new Date()) => {
  const date = new Date(isoDate);
  return format(date, isSameYear(date, now) ? 'MMM d, h:mm a' : 'MMM d, yyyy, h:mm a');
};
