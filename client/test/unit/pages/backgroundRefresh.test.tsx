import { act, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { renderApp } from '../../renderApp';
import { installFakeApi, seedIncidents } from '../../fakeApi';
import type { IncidentDetails } from '../../../src/features/incidents/types/incident.types';

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  vi.useRealTimers();
});

const NOTICE = 'Could not refresh. Showing the last loaded data.';
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const automatic = (): IncidentDetails => ({
  ...seedIncidents()[0], source: 'automatic', occurrenceCount: 1, stepsToReproduce: 'Open the page',
  firstSeenAt: '2026-12-26T10:00:00.000Z', lastSeenAt: '2026-12-26T10:00:00.000Z', latestEventId: 'event-1', latestEvent: null,
});

// The number of notices: every card that refreshes by itself has its own.
test.each([
  ['incident details', '/project-001/incidents/incident-001', 'Event History', 2],
  ['incidents list', '/project-001/incidents', 'Incidents', 1],
  ['integration', '/project-001/integration', 'Recent Events', 2],
])('%s: a failed refresh keeps the page with a small notice, which goes away after a success', async (_name, path, region, notices) => {
  const api = installFakeApi({ incidents: [automatic()] });
  renderApp(path);
  await screen.findByRole('region', { name: region });
  await waitFor(() => expect(screen.queryByText('Loading…')).not.toBeInTheDocument());
  await wait(100);

  api.setOffline(true);
  await wait(10_500);
  expect(await screen.findAllByText(NOTICE)).toHaveLength(notices);
  expect(screen.getByRole('region', { name: region })).toBeInTheDocument();
  expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();

  api.setOffline(false);
  await wait(10_500);
  await waitFor(() => expect(screen.queryByText(NOTICE)).not.toBeInTheDocument());
});

test('a refresh in progress shows no loading state', async () => {
  installFakeApi({ incidents: [automatic()] });
  renderApp('/project-001/incidents/incident-001');
  await screen.findByText('No events yet');

  // The next answers never arrive, so the refresh stays in progress.
  const fetchMock = vi.fn(() => new Promise<Response>(() => {}));
  vi.stubGlobal('fetch', fetchMock);
  await wait(5_500);

  expect(fetchMock).toHaveBeenCalled();
  expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
  expect(screen.getByText('No events yet')).toBeInTheDocument();
  expect(screen.queryByText(NOTICE)).not.toBeInTheDocument();
});

test('integration: a failed first load stays an error with Try again until the user asks', async () => {
  const api = installFakeApi();
  const answer = fetch;
  let failed = 0;
  vi.stubGlobal('fetch', vi.fn(async (...args: Parameters<typeof fetch>) => {
    if (!String(args[0]).includes('/events')) return answer(...args);
    failed += 1;
    throw new TypeError('Failed to fetch');
  }));
  renderApp('/project-001/integration');
  await waitFor(() => expect(screen.getAllByRole('button', { name: 'Try again' })).toHaveLength(2));
  const failedAtFirst = failed;

  await wait(20_000);

  expect(failed).toBe(failedAtFirst);
  expect(screen.getAllByRole('alert')).toHaveLength(2);
  expect(api.requests.some((request) => request.path.includes('/events'))).toBe(false);
});

test('the first load of an incident shows a skeleton', async () => {
  installFakeApi();
  const { container } = renderApp('/project-001/incidents/incident-001');

  expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
  expect(container.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
  expect(await screen.findByRole('region', { name: 'Description' })).toBeInTheDocument();
});

test('reproduction details of an automatic incident sit between the description and the error context', async () => {
  installFakeApi({ incidents: [automatic()] });
  renderApp('/project-001/incidents/incident-001');
  await screen.findByRole('region', { name: 'Description' });

  const headings = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);
  expect(headings.slice(0, 3)).toEqual(['Description', 'Reproduction details', 'Error Context']);
});
