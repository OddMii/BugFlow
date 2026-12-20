import { format } from 'date-fns/format';
import { isValid } from 'date-fns/isValid';

export const formatResolvedDate = (isoDate: string) => {
  const date = new Date(isoDate);
  return isValid(date) ? format(date, "MMM d, yyyy '·' h:mm a") : undefined;
};
