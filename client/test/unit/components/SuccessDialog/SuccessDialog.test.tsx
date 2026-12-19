import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import SuccessDialog from '../../../../src/components/SuccessDialog/SuccessDialog';

test.each(['created', 'edited', 'deleted'] as const)('reports that the project was %s', (action) => {
  render(<SuccessDialog subject="project" name="Orbit" action={action} onClose={vi.fn()} />);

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
  render(<SuccessDialog subject="project" name="Orbit" action="created" onClose={onClose} />);

  act();

  expect(onClose).toHaveBeenCalledTimes(1);
});

test('names a bug in the message', () => {
  render(<SuccessDialog subject="bug" name="Orbit" action="created" onClose={vi.fn()} />);

  expect(screen.getByRole('alertdialog', { name: 'The bug "Orbit" has been created successfully' })).toBeInTheDocument();
});
