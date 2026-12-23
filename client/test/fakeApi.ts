import { vi } from 'vitest';
import type { Incident } from '../src/features/incidents/types/incident.types';
import type { ProjectEvent } from '../src/features/events/types/event.types';
import type { ApiKey } from '../src/features/apiKeys/types/apiKey.types';
import type { Project } from '../src/pages/types/project.types';
import { createFakeServer, type Body } from './fakeServer';
import projectSeed from './fixtures/projects.json';
import incidentSeed from './fixtures/incidents.json';

export const seedProjects = (): Project[] => structuredClone(projectSeed) as Project[];
export const seedIncidents = (): Incident[] => structuredClone(incidentSeed) as Incident[];

interface FakeApiOptions {
  projects?: Project[];
  incidents?: Incident[];
  apiKeys?: ApiKey[];
  events?: ProjectEvent[];
}

// Puts the fake server behind fetch for one test. Failures and an offline server can be switched on to test the error messages.
export const installFakeApi = ({ projects = seedProjects(), incidents = seedIncidents(), apiKeys = [], events = [] }: FakeApiOptions = {}) => {
  const server = createFakeServer({ projects, incidents, apiKeys, events });
  const requests: { method: string; path: string; body?: Body }[] = [];
  let failure: { status: number; message: string } | undefined;
  let isOffline = false;

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    if (isOffline) throw new TypeError('Failed to fetch');
    const url = new URL(String(input), 'http://localhost');
    const method = init?.method ?? 'GET';
    const body: Body = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
    requests.push({ method, path: `${url.pathname}${url.search}`, body: init?.body === undefined ? undefined : body });
    const answer =
      failure && method !== 'GET'
        ? { status: failure.status, body: { error: { code: 'ERROR', message: failure.message } } }
        : server.handle(method, url, body);
    failure = method !== 'GET' ? undefined : failure;
    return new Response(answer.body === undefined ? null : JSON.stringify(answer.body), {
      status: answer.status,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', fetchMock);

  return {
    state: server.state,
    requests,
    setOffline: (value: boolean) => {
      isOffline = value;
    },
    failNextChange: (status: number, message: string) => {
      failure = { status, message };
    },
  };
};
