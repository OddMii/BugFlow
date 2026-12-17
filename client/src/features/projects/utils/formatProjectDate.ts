import { format } from 'date-fns/format';

const formatProjectDate = (date: string): string => format(new Date(date), 'MMM d, yyyy');

export default formatProjectDate;
