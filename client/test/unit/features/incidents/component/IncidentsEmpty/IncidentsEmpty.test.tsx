import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import IncidentsEmpty from '../../../../../../src/features/incidents/component/IncidentsEmpty/IncidentsEmpty';

test('shows the message and clears the filters on click', async () => {
  const onClear = vi.fn();
  render(<IncidentsEmpty onClear={onClear} />);
  expect(screen.getByRole('status')).toHaveTextContent('No incidents found');
  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(onClear).toHaveBeenCalledTimes(1);
});
