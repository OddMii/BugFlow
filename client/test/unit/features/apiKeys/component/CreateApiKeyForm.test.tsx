import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import CreateApiKeyForm from '../../../../../src/features/apiKeys/component/CreateApiKeyForm/CreateApiKeyForm';

const submit = () => userEvent.click(screen.getByRole('button', { name: 'Create key' }));

test('sends the trimmed name', async () => {
  const onCreate = vi.fn().mockResolvedValue(undefined);
  render(<CreateApiKeyForm onCreate={onCreate} onCancel={vi.fn()} />);
  userEvent.type(screen.getByLabelText('Name'), '  Production  ');
  submit();
  await waitFor(() => expect(onCreate).toHaveBeenCalledWith('Production'));
});

test.each([
  ['an empty name', '', /at least 2/],
  ['a one-letter name', 'a', /at least 2/],
  ['a name of only spaces', '    ', /at least 2/],
  ['a name over 50 characters', 'x'.repeat(51), /at most 50/],
])('%s shows an error and sends nothing', async (_label, text, message) => {
  const onCreate = vi.fn();
  render(<CreateApiKeyForm onCreate={onCreate} onCancel={vi.fn()} />);
  if (text) userEvent.type(screen.getByLabelText('Name'), text);
  submit();
  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true');
  expect(onCreate).not.toHaveBeenCalled();
});

test('while creating, the buttons are disabled and a second click sends nothing', async () => {
  let finish: () => void = () => {};
  const onCreate = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
  render(<CreateApiKeyForm onCreate={onCreate} onCancel={vi.fn()} />);
  userEvent.type(screen.getByLabelText('Name'), 'Production');
  submit();
  const button = await screen.findByRole('button', { name: 'Create key' });
  await waitFor(() => expect(button).toBeDisabled());
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  userEvent.click(button);
  expect(onCreate).toHaveBeenCalledTimes(1);
  finish();
  await waitFor(() => expect(button).toBeEnabled());
});

test('Cancel and Escape close the form without creating', () => {
  const onCancel = vi.fn();
  const onCreate = vi.fn();
  render(<CreateApiKeyForm onCreate={onCreate} onCancel={onCancel} />);
  userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(onCancel).toHaveBeenCalledTimes(2);
  expect(onCreate).not.toHaveBeenCalled();
});
