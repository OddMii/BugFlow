import { render, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import IncidentStats from '../../../../../../src/features/incidents/component/IncidentStats/IncidentStats';
import type { Incident } from '../../../../../../src/features/incidents/types/incident.types';

const make = (id: string, status: Incident['status']): Incident => ({
  id, projectId: 'p', number: 1, title: 't', description: '', category: 'Logic', severity: 'Low',
  status, environmentId: null, source: 'manual', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
});

test('shows the total and the count of each status', () => {
  render(<IncidentStats incidents={[make('1', 'open'), make('2', 'open'), make('3', 'resolved')]} />);
  const stats = screen.getByLabelText('Incidents by status');
  const valueOf = (label: string) => within(stats).getByText(label).nextSibling?.textContent;
  expect(valueOf('Total')).toBe('3');
  expect(valueOf('Open')).toBe('2');
  expect(valueOf('Investigating')).toBe('0');
  expect(valueOf('Resolved')).toBe('1');
});
