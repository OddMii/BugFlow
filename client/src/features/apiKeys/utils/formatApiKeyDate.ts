import { format } from 'date-fns/format';

const formatApiKeyDate = (date: string): string => format(new Date(date), 'MMM d, yyyy');

export default formatApiKeyDate;
