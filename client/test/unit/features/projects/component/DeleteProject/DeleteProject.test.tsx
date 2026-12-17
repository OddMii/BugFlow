import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import DeleteProject from '../../../../../../src/features/projects/component/DeleteProject/DeleteProject';

const renderDialog = () => {
  const onCancel = vi.fn();
  const onConfirm = vi.fn();
  render(<DeleteProject projectName="Orbit" onCancel={onCancel} onConfirm={onConfirm} />);
  return { onCancel, onConfirm };
};

test('asks about the named project with Cancel focused', () => {
  renderDialog();

  expect(screen.getByRole('alertdialog', { name: 'Do you want to delete Orbit?' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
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
