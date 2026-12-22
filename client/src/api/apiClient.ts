// The browser calls /api/... on its own origin; the dev server proxy (package.json) forwards it to the API.
const API_BASE_PATH = '/api';

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

interface RequestOptions {
  method?: Method;
  body?: unknown;
  query?: Record<string, string | undefined>;
}

const NETWORK_MESSAGE = 'Cannot reach the server. Check your connection and try again.';
const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

// The server sends { error: { message } } and only client-safe texts, so the message can be shown as it is.
const getErrorMessage = (body: unknown): string => {
  if (typeof body !== 'object' || body === null || !('error' in body)) return GENERIC_MESSAGE;
  const { error } = body;
  if (typeof error !== 'object' || error === null || !('message' in error)) return GENERIC_MESSAGE;
  return typeof error.message === 'string' && error.message ? error.message : GENERIC_MESSAGE;
};

const readJson = async (response: Response): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
};

const buildUrl = (path: string, query: RequestOptions['query']) => {
  const params = new URLSearchParams();
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined) params.set(key, value);
  });
  const text = params.toString();
  return `${API_BASE_PATH}${path}${text ? `?${text}` : ''}`;
};

// Returns the parsed JSON as `unknown` (undefined for an empty answer). The caller narrows it.
export const request = async (path: string, { method = 'GET', body, query }: RequestOptions = {}): Promise<unknown> => {
  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(NETWORK_MESSAGE, 0);
  }

  const data = await readJson(response);
  if (!response.ok) throw new ApiError(getErrorMessage(data), response.status);
  return data;
};

// Used when the answer does not have the shape the client expects, for example after a server change.
export const expectShape = <T>(value: unknown, isValid: (value: unknown) => value is T): T => {
  if (!isValid(value)) throw new ApiError('The server sent data the app cannot read.', 502);
  return value;
};

export const isRetryableError = (error: unknown): boolean => error instanceof ApiError && (error.status === 0 || error.status >= 500);

export const isStaleDataError = (error: unknown): boolean => error instanceof ApiError && (error.status === 409 || error.status === 404);

export const getErrorText = (error: unknown): string => (error instanceof ApiError ? error.message : GENERIC_MESSAGE);
