import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import ErrorDialog from '../../../../src/components/ErrorDialog/ErrorDialog';

test('shows the message and only Close when there is nothing to retry', () => {
  const onClose = vi.fn();
  render(<ErrorDialog message="Nope" onClose={onClose} />);

  expect(screen.getByRole('alertdialog')).toHaveTextContent('Nope');
  expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(onClose).toHaveBeenCalled();
});

test('shows Try again when a retry is given', () => {
  const onRetry = vi.fn();
  render(<ErrorDialog message="Down" onClose={vi.fn()} onRetry={onRetry} />);

  userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});
