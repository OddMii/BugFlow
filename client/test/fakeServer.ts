import { changeIncidentStatus } from '../src/features/incidents/utils/changeIncidentStatus';
import { canChangeStatus } from '../src/features/incidents/utils/statusTransitions';
import type { ApiKey } from '../src/features/apiKeys/types/apiKey.types';
import type { ProjectEvent } from '../src/features/events/types/event.types';
import type { Incident, IncidentDetails, IncidentEvent } from '../src/features/incidents/types/incident.types';
import type { Project } from '../src/pages/types/project.types';

export interface FakeServerData {
  projects: Project[];
  incidents: IncidentDetails[];
  apiKeys?: ApiKey[];
  events?: ProjectEvent[];
  incidentEvents?: IncidentEvent[];
}

export interface FakeResponse {
  status: number;
  body?: unknown;
}

export type Body = Record<string, unknown>;

const json = (status: number, body?: unknown): FakeResponse => ({ status, body });

const apiError = (status: number, message: string) => json(status, { error: { code: 'ERROR', message } });

export const createFakeServer = ({ projects, incidents, apiKeys = [], events = [], incidentEvents = [] }: FakeServerData) => {
  const state = { projects, incidents, apiKeys, events, incidentEvents };
  let nextId = 1;
  const newId = (prefix: string) => `${prefix}-new-${nextId++}`;

  const handle = (method: string, url: URL, body: Body): FakeResponse => {
    const [, , collection, id, sub, keyId, action] = url.pathname.split('/');
    const now = new Date().toISOString();

    if (collection === 'projects') {
      const index = state.projects.findIndex((project) => project.id === id);
      if (method === 'GET' && !id) return json(200, state.projects);
      if (method === 'POST' && !id) {
        const name = String(body.name).toLowerCase();
        if (state.projects.some((project) => project.name.toLowerCase() === name)) return apiError(409, 'A project with this name already exists.');
        const environments = (body.environments as { name: string }[]).map(({ name: envName }) => ({ id: newId('env'), name: envName }));
        const project = { ...body, id: newId('project'), environments, createdAt: now, updatedAt: now } as unknown as Project;
        state.projects.unshift(project);
        return json(201, project);
      }
      if (index < 0) return apiError(404, 'Project not found');
      if (method === 'GET' && !sub) return json(200, state.projects[index]);
      if (method === 'GET' && sub === 'events') {
        const own = state.events.filter((event) => event.projectId === id).sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
        if (keyId !== 'stats') return json(200, own.slice(0, Number(url.searchParams.get('limit') ?? 5)));
        const last = own[0]?.receivedAt ?? null;
        const activeKeys = state.apiKeys.filter((key) => key.projectId === id && !key.revokedAt);
        // An event with no apiKeyId counts as sent by an active key (test data is short).
        const fromActiveKey = own.some((event) => !('apiKeyId' in event) || activeKeys.some((key) => key.id === (event as { apiKeyId?: string }).apiKeyId));
        const connectionStatus = activeKeys.length === 0 ? 'offline' : fromActiveKey ? 'connected' : 'awaiting_first_event';
        return json(200, { totalEvents: own.length, lastEventReceivedAt: last, activeApiKeys: activeKeys.length, connectionStatus });
      }
      if (method === 'POST' && sub === 'api-keys' && action === 'revoke') {
        const key = state.apiKeys.find((item) => item.id === keyId && item.projectId === id);
        if (!key) return apiError(404, 'API key not found');
        key.revokedAt = key.revokedAt ?? now;
        return json(200, key);
      }
      if (method === 'PATCH') {
        const sent = body.environments as { id?: string; name: string }[];
        const environments = sent.map((environment) => ({ id: environment.id ?? newId('env'), name: environment.name }));
        const websiteUrl = body.websiteUrl ? String(body.websiteUrl) : undefined;
        const updated = { ...state.projects[index], ...body, websiteUrl, environments, updatedAt: now } as Project;
        const keptIds = environments.map((environment) => environment.id);
        state.incidents = state.incidents.map((incident) =>
          incident.projectId === id && incident.environmentId && !keptIds.includes(incident.environmentId)
            ? { ...incident, environmentId: null }
            : incident,
        );
        state.projects[index] = updated;
        return json(200, updated);
      }
      if (method === 'DELETE') {
        state.projects.splice(index, 1);
        state.incidents = state.incidents.filter((incident) => incident.projectId !== id);
        return json(204);
      }
    }

    if (collection === 'api-keys') {
      const projectId = url.searchParams.get('projectId');
      if (method === 'GET' && !id) return json(200, state.apiKeys.filter((key) => key.projectId === projectId));
      const key = state.apiKeys.find((item) => item.id === id && item.projectId === projectId);
      if (method === 'POST' && !id) {
        const name = String(body.name ?? '').trim();
        if (name.length < 2 || name.length > 50) return apiError(400, 'Invalid request data');
        if (!state.projects.some((project) => project.id === body.projectId)) return apiError(404, 'Project not found');
        const secret = `bf_${newId('secret')}${'x'.repeat(30)}`;
        const created: ApiKey = { id: newId('key'), projectId: String(body.projectId), name, keyPrefix: secret.slice(0, 7), createdAt: now };
        state.apiKeys.unshift(created);
        return json(201, { ...created, key: secret });
      }
      if (method === 'POST' && sub === 'revoke') {
        if (!key) return apiError(404, 'API key not found');
        key.revokedAt = key.revokedAt ?? now;
        return json(200, key);
      }
    }

    if (collection === 'incidents') {
      // Like the real server: only the details answer has latestEvent.
      const withoutEvent = ({ latestEvent, ...incident }: IncidentDetails): Incident => incident;
      const index = state.incidents.findIndex((incident) => incident.id === id);
      if (method === 'GET' && !id) {
        const projectId = url.searchParams.get('projectId');
        return json(200, state.incidents.filter((incident) => incident.projectId === projectId).map(withoutEvent));
      }
      if (method === 'POST' && !id) {
        const projectId = String(body.projectId);
        const number = Math.max(0, ...state.incidents.filter((incident) => incident.projectId === projectId).map((incident) => incident.number)) + 1;
        const clean = Object.fromEntries(Object.entries(body).filter(([, value]) => value !== ''));
        const incident = { ...clean, id: newId('incident'), number, status: 'open', source: 'manual', createdAt: now, updatedAt: now } as unknown as Incident;
        state.incidents.push(incident);
        return json(201, incident);
      }
      if (index < 0) return apiError(404, 'Incident not found');
      const current = state.incidents[index];
      if (method === 'GET' && !sub) return json(200, { ...current, latestEvent: current.latestEvent ?? null });
      if (method === 'GET' && sub === 'events') {
        const page = Number(url.searchParams.get('page') ?? 1);
        const limit = Number(url.searchParams.get('limit') ?? 10);
        const direction = url.searchParams.get('sort') === 'oldest' ? 1 : -1;
        if (page < 1 || limit < 1 || limit > 50) return apiError(400, 'Invalid request data');
        const own = state.incidentEvents
          .filter((event) => event.incidentId === id)
          .sort((a, b) => direction * (a.receivedAt.localeCompare(b.receivedAt) || a.id.localeCompare(b.id)));
        const totalPages = Math.ceil(own.length / limit);
        const data = own.slice((page - 1) * limit, page * limit);
        return json(200, { data, pagination: { page, limit, total: own.length, totalPages, hasNextPage: page < totalPages } });
      }
      if (method === 'PATCH') {
        if (current.status === 'resolved') return apiError(409, 'A resolved incident cannot be edited.');
        const clean = Object.fromEntries(Object.entries(body).map(([key, value]) => [key, value === '' ? undefined : value]));
        state.incidents[index] = { ...current, ...clean, updatedAt: now } as Incident;
        return json(200, withoutEvent(state.incidents[index]));
      }
      if (method === 'POST' && sub === 'status') {
        const status = body.status as Incident['status'];
        if (!canChangeStatus(current.status, status)) return apiError(409, 'This status change is not allowed.');
        state.incidents[index] = changeIncidentStatus(current, status, new Date(), body.resolutionNote as string | undefined);
        return json(200, withoutEvent(state.incidents[index]));
      }
      if (method === 'DELETE') {
        state.incidents.splice(index, 1);
        return json(204);
      }
    }
    return apiError(404, 'Not found');
  };

  return { state, handle: (method: string, url: URL, body: Body) => handle(method, url, body) };
};
