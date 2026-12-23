export const REDACTED = "[REDACTED]";

const SENSITIVE_NAMES =
  "password|passwd|pwd|passphrase|secret|token|api[_-]?key|apikey|authorization|credential|cookie|session[_-]?id|private[_-]?key|access[_-]?key|card[_-]?number|cvv|ssn";

// The value is a quoted text, a scheme + token ("Bearer abc"), or a single word.
const NAMED_VALUE = new RegExp(
  `(["']?[\\w-]*(?:${SENSITIVE_NAMES})[\\w-]*["']?\\s*[:=]\\s*)("[^"]*"|'[^']*'|(?:Bearer|Basic|Token)\\s+[^\\s&,;"'}]+|[^\\s&,;"'}]+)`,
  "gi",
);
const AUTH_SCHEME = /\b(Bearer|Basic)\s+[A-Za-z0-9\-._~+/]+=*/gi;
const JWT = /\beyJ[\w-]+\.[\w-]+\.[\w-]+/g;
const BUGFLOW_KEY = /\bbf_[A-Za-z0-9_-]{20,}/g;
const URL_CREDENTIALS = /(\b[a-z][a-z0-9+.-]*:\/\/)[^\s/:@]+:[^\s/@]+@/gi;

// Replaces passwords, tokens and other credentials in free text with a marker, before the text is saved.
export const redactSecrets = (text: string): string =>
  text
    .replace(URL_CREDENTIALS, `$1${REDACTED}@`)
    .replace(NAMED_VALUE, (_match, name: string) => `${name}${REDACTED}`)
    .replace(AUTH_SCHEME, `$1 ${REDACTED}`)
    .replace(JWT, REDACTED)
    .replace(BUGFLOW_KEY, REDACTED);
