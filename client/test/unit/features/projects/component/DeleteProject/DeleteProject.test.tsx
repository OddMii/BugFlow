import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import DeleteProject from '../../../../../../src/features/projects/component/DeleteProject/DeleteProject';

const renderDialog = (incidentCount = 0) => {
  const onCancel = vi.fn();
  const onConfirm = vi.fn();
  render(<DeleteProject projectName="Orbit" incidentCount={incidentCount} onCancel={onCancel} onConfirm={onConfirm} />);
  return { onCancel, onConfirm };
};

test('asks about the named project with Cancel focused', () => {
  renderDialog();

  expect(screen.getByRole('alertdialog', { name: 'Do you want to delete Orbit?' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
});

test.each([
  [1, 'Do you want to delete Orbit? Its 1 incident will also be deleted.'],
  [3, 'Do you want to delete Orbit? Its 3 incidents will also be deleted.'],
])('warns that %i incidents will be deleted too', (count, message) => {
  renderDialog(count);

  expect(screen.getByRole('alertdialog', { name: message })).toBeInTheDocument();
});

test('Delete confirms', () => {
  const { onCancel, onConfirm } = renderDialog();

  userEvent.click(screen.getByRole('button', { name: 'Delete' }));

  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(onCancel).not.toHaveBeenCalled();
});

test.each([
  ['Cancel', () => userEvent.click(screen.getByRole('button', { name: 'Cancel' }))],
  ['Escape', () => userEvent.keyboard('{esc}')],
  ['the backdrop', () => userEvent.click(screen.getByRole('alertdialog').parentElement as HTMLElement)],
])('%s cancels', (_, act) => {
  const { onCancel, onConfirm } = renderDialog();

  act();

  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onConfirm).not.toHaveBeenCalled();
});
