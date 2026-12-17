import { formatDistanceToNowStrict } from "date-fns/formatDistanceToNowStrict";

export const formatRelativeTime = (date: string): string => {
  const parsedDate = new Date(date);

  const seconds = (Date.now() - parsedDate.getTime()) / 1000;

  if (seconds >= 0 && seconds < 60) {
    return "just now";
  }

  return formatDistanceToNowStrict(parsedDate, {
    addSuffix: true,
    roundingMethod: "floor",
  });
};
