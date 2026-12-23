import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import NewApiKeyDialog from '../../../../../src/features/apiKeys/component/NewApiKeyDialog/NewApiKeyDialog';

test('shows the full key once, and Done closes it', () => {
  const onClose = vi.fn();
  render(<NewApiKeyDialog apiKey="bf_secret123" onClose={onClose} />);
  expect(screen.getByLabelText('New API key')).toHaveTextContent('bf_secret123');
  userEvent.click(screen.getByRole('button', { name: 'Done' }));
  expect(onClose).toHaveBeenCalled();
});

test('Copy puts the key on the clipboard and shows Copied', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  render(<NewApiKeyDialog apiKey="bf_secret123" onClose={vi.fn()} />);
  userEvent.click(screen.getByRole('button', { name: 'Copy' }));
  expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
  expect(writeText).toHaveBeenCalledWith('bf_secret123');
});

test('when copying is refused it does not claim Copied', async () => {
  const writeText = vi.fn().mockRejectedValue(new Error('denied'));
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  render(<NewApiKeyDialog apiKey="bf_secret123" onClose={vi.fn()} />);
  userEvent.click(screen.getByRole('button', { name: 'Copy' }));
  await vi.waitFor(() => expect(writeText).toHaveBeenCalled());
  expect(screen.queryByRole('button', { name: 'Copied' })).not.toBeInTheDocument();
});
