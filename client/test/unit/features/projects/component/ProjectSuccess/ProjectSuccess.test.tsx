import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import ProjectSuccess from '../../../../../../src/features/projects/component/ProjectSuccess/ProjectSuccess';

test.each(['created', 'edited', 'deleted'] as const)('reports that the project was %s', (action) => {
  render(<ProjectSuccess projectName="Orbit" action={action} onClose={vi.fn()} />);

  expect(
    screen.getByRole('alertdialog', { name: `The project "Orbit" has been ${action} successfully` }),
  ).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Confirm' })).toHaveFocus();
});

test.each([
  ['Confirm', () => userEvent.click(screen.getByRole('button', { name: 'Confirm' }))],
  ['Escape', () => userEvent.keyboard('{esc}')],
])('%s closes the dialog', (_, act) => {
  const onClose = vi.fn();
  render(<ProjectSuccess projectName="Orbit" action="created" onClose={onClose} />);

  act();

  expect(onClose).toHaveBeenCalledTimes(1);
});
