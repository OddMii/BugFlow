// The result is never saved: the event keeps the message the developer needs to read.
const UUID = /\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi;

// A number is an id only right after one of these words, so "status 404" stays. Add words here when needed.
const RESOURCE_NAMES = ["user", "order", "product"];
const RESOURCE_ID = new RegExp(`\\b(${RESOURCE_NAMES.join("|")})(\\s+)\\d+(?![\\w-]|\\.\\d)`, "gi");

export const normalizeMessage = (message: string): string =>
  message.replace(UUID, ":uuid").replace(RESOURCE_ID, "$1$2:id").replace(/\s+/g, " ").trim();

const isIdSegment = (segment: string) => /^(?:\d+|[0-9a-f]{24}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.test(segment);

// Keeps the path only: no host, query or hash, and ids become ":id".
export const normalizeEndpoint = (endpoint: string): string => {
  const path = endpoint
    .trim()
    .replace(/^[a-z][a-z\d+.-]*:\/\/[^/?#]*/i, "")
    .replace(/[?#].*$/, "");
  return `/${path
    .split("/")
    .filter(Boolean)
    .map((segment) => (isIdSegment(segment) ? ":id" : segment))
    .join("/")}`;
};
