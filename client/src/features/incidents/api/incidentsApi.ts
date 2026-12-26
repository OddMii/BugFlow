import { expectShape, request } from '../../../api/apiClient';
import { normalizeDraft, type IncidentDraft } from '../utils/createIncident';
import { isIncident, isIncidentDetails, isIncidentEventsResponse, isIncidentList } from '../utils/isIncidentList';
import type {
  Incident,
  IncidentDetails,
  IncidentEventSort,
  IncidentEventsResponse,
  IncidentStatus,
} from '../types/incident.types';

// An empty text tells the server to clear a field; a missing key would keep the old value (an edit must be able to clear it).
export const toIncidentFields = (draft: IncidentDraft) => {
  const clean = normalizeDraft(draft);
  return {
    title: clean.title,
    description: clean.description,
    category: clean.category,
    severity: clean.severity,
    environmentId: clean.environmentId,
    stepsToReproduce: clean.stepsToReproduce ?? '',
    expectedBehavior: clean.expectedBehavior ?? '',
    actualBehavior: clean.actualBehavior ?? '',
    affectedUrl: clean.affectedUrl ?? '',
  };
};

const readIncident = (data: unknown): Incident => expectShape(data, isIncident);

export const listIncidents = async (projectId: Incident['projectId']): Promise<Incident[]> =>
  expectShape(await request('/incidents', { query: { projectId } }), isIncidentList);

export const getIncident = async (id: Incident['id']): Promise<IncidentDetails> =>
  expectShape(await request(`/incidents/${id}`), isIncidentDetails);

export const listIncidentEvents = async (
  id: Incident['id'],
  { page, limit, sort }: { page?: number; limit?: number; sort?: IncidentEventSort } = {},
): Promise<IncidentEventsResponse> =>
  expectShape(
    await request(`/incidents/${id}/events`, { query: { page: page?.toString(), limit: limit?.toString(), sort } }),
    isIncidentEventsResponse,
  );

export const createIncident =async (projectId: Incident['projectId'], draft: IncidentDraft): Promise<Incident> =>
  readIncident(await request('/incidents', { method: 'POST', body: { ...toIncidentFields(draft), projectId } }));

export const updateIncident = async (id: Incident['id'], draft: IncidentDraft): Promise<Incident> =>
  readIncident(await request(`/incidents/${id}`, { method: 'PATCH', body: toIncidentFields(draft) }));

export const changeIncidentStatus = async (
  id: Incident['id'],
  status: IncidentStatus,
  resolutionNote?: string,
): Promise<Incident> => {
  const note = status === 'resolved' ? resolutionNote?.trim() : undefined;
  return readIncident(
    await request(`/incidents/${id}/status`, { method: 'POST', body: { status, ...(note && { resolutionNote: note }) } }),
  );
};

export const deleteIncident = async (id: Incident['id']): Promise<void> => {
  await request(`/incidents/${id}`, { method: 'DELETE' });
};
