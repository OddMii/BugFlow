import { afterEach, expect, test, vi } from 'vitest';
import { ApiError, expectShape, getErrorText, request } from '../../../src/api/apiClient';

const answer = (status: number, body?: unknown) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(body === undefined ? null : JSON.stringify(body), { status })));

afterEach(() => vi.unstubAllGlobals());

test('calls /api on the same origin and returns the parsed answer', async () => {
  answer(200, [{ id: 'a' }]);

  expect(await request('/projects')).toEqual([{ id: 'a' }]);
  expect(fetch).toHaveBeenCalledWith('/api/projects', { method: 'GET', headers: undefined, body: undefined });
});

test('sends a JSON body with its header, and the query without empty values', async () => {
  answer(201, { id: 'a' });

  await request('/incidents', { method: 'POST', body: { title: 'x' }, query: { projectId: 'p 1', search: undefined } });

  expect(fetch).toHaveBeenCalledWith('/api/incidents?projectId=p+1', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"title":"x"}',
  });
});

test('an empty answer (204) gives undefined', async () => {
  answer(204);

  expect(await request('/projects/1', { method: 'DELETE' })).toBeUndefined();
});

test('an error answer throws an ApiError with the message the server sent', async () => {
  answer(409, { error: { code: 'CONFLICT', message: 'A project with this name already exists.' } });

  const error = await request('/projects', { method: 'POST', body: {} }).catch((caught: unknown) => caught);

  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({ status: 409, message: 'A project with this name already exists.' });
});

test('an error answer without the expected shape gets a generic message, not the raw body', async () => {
  answer(500, { stack: 'secret' });

  const error = await request('/projects').catch((caught: unknown) => caught);

  expect(error).toMatchObject({ status: 500, message: 'Something went wrong. Please try again.' });
});

test('an answer that is not JSON still gives an error with the generic message', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>Bad gateway</html>', { status: 502 })));

  const error = await request('/projects').catch((caught: unknown) => caught);

  expect(error).toMatchObject({ status: 502, message: 'Something went wrong. Please try again.' });
});

test('a network failure throws a message about the connection', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))));

  const error = await request('/projects').catch((caught: unknown) => caught);

  expect(error).toMatchObject({ status: 0, message: expect.stringMatching(/Cannot reach the server/) });
});

test('expectShape returns valid data and rejects anything else', () => {
  const isText = (value: unknown): value is string => typeof value === 'string';

  expect(expectShape('ok', isText)).toBe('ok');
  expect(() => expectShape(5, isText)).toThrow(ApiError);
});

test('getErrorText shows an ApiError message and hides anything else', () => {
  expect(getErrorText(new ApiError('Nope', 400))).toBe('Nope');
  expect(getErrorText(new Error('secret details'))).toBe('Something went wrong. Please try again.');
});
