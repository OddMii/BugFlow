import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import ConfirmDialog from '../../../../src/components/ConfirmDialog/ConfirmDialog';

test('while the confirmed action runs, both buttons are disabled and a second click sends nothing', async () => {
  let finish: () => void = () => undefined;
  const onConfirm = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
  render(<ConfirmDialog message="Delete it?" confirmLabel="Delete" onCancel={vi.fn()} onConfirm={onConfirm} />);

  userEvent.click(screen.getByRole('button', { name: 'Delete' }));
  const deleteButton = screen.getByRole('button', { name: 'Delete' });
  expect(deleteButton).toBeDisabled();
  expect(deleteButton).toHaveAttribute('aria-busy', 'true');
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  userEvent.click(deleteButton);

  await act(async () => finish());
  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Delete' })).toBeEnabled();
});
