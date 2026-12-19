import { expect, test } from 'vitest';
import { createIncident, type IncidentDraft } from '../../../../../src/features/incidents/utils/createIncident';
import { updateIncident } from '../../../../../src/features/incidents/utils/updateIncident';

const draft: IncidentDraft = {
  title: 'Old title',
  description: 'Old description',
  category: 'Logic',
  severity: 'Low',
  environmentId: null,
  stepsToReproduce: 'Click',
};

test('applies the trimmed draft, clears emptied fields and keeps identity and creation time', () => {
  const original = createIncident(draft, 'project-001', 1, new Date('2026-01-01T00:00:00Z'));

  const updated = updateIncident(
    original,
    { ...draft, title: '  New title  ', stepsToReproduce: '   ' },
    new Date('2026-02-01T00:00:00Z'),
  );

  expect(updated).toEqual({
    ...original,
    title: 'New title',
    stepsToReproduce: undefined,
    updatedAt: '2026-02-01T00:00:00.000Z',
  });
});
