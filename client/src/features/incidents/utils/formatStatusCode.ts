const STATUS_TEXTS: Partial<Record<number, string>> = {
  200: 'OK',
  201: 'Created',
  204: 'No Content',
  301: 'Moved Permanently',
  302: 'Found',
  304: 'Not Modified',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
  408: 'Request Timeout',
  409: 'Conflict',
  413: 'Payload Too Large',
  415: 'Unsupported Media Type',
  422: 'Unprocessable Entity',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  501: 'Not Implemented',
  502: 'Bad Gateway',
  503: 'Service Unavailable',
  504: 'Gateway Timeout',
};

export const getStatusCodeKind = (code: number) => {
  if (code >= 500) return 'serverError';
  if (code >= 400) return 'clientError';
  if (code >= 300) return 'redirect';
  return code >= 200 ? 'success' : undefined;
};

export const formatStatusCode = (code: number) => {
  const text = STATUS_TEXTS[code];
  return text ? `${code} \u2014 ${text}` : String(code);
};
