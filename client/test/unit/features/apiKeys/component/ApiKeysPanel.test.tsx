import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import ApiKeysPanel from '../../../../../src/features/apiKeys/component/ApiKeysPanel/ApiKeysPanel';
import * as apiKeysApi from '../../../../../src/features/apiKeys/api/apiKeysApi';
import type { ApiKey } from '../../../../../src/features/apiKeys/types/apiKey.types';
import { ApiError } from '../../../../../src/api/apiClient';
import { createQueryWrapper } from '../../../../queryWrapper';

vi.mock('../../../../../src/features/apiKeys/api/apiKeysApi');
const list = vi.mocked(apiKeysApi.listApiKeys);
const revokeApi = vi.mocked(apiKeysApi.revokeApiKey);
const createApi = vi.mocked(apiKeysApi.createApiKey);

const key = (id: string, overrides: Partial<ApiKey> = {}): ApiKey => ({
  id, projectId: 'p1', name: `Key ${id}`, keyPrefix: `bf_${id}`, createdAt: new Date().toISOString(), ...overrides,
});
const renderPanel = () => render(<ApiKeysPanel projectId="p1" />, { wrapper: createQueryWrapper() });

beforeEach(() => {
  list.mockReset();
  revokeApi.mockReset();
  createApi.mockReset();
});

test('shows a skeleton while the keys load', () => {
  list.mockReturnValue(new Promise(() => {}));
  renderPanel();
  expect(screen.getByText('Loading…')).toBeInTheDocument();
  // Only a skeleton is marked as busy; the plain text is not.
  expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
});

test('error: shows the message and Try again loads the keys', async () => {
  list.mockRejectedValueOnce(new ApiError('Cannot reach the server', 0));
  renderPanel();
  expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');
  list.mockResolvedValue([key('a')]);
  userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Key a')).toBeInTheDocument();
});

test('only active keys have an actions menu; a revoked key shows Revoked', async () => {
  list.mockResolvedValue([key('a'), key('b', { revokedAt: new Date().toISOString() })]);
  renderPanel();
  const active = (await screen.findByText('Key a')).closest('li') as HTMLElement;
  const revoked = screen.getByText('Key b').closest('li') as HTMLElement;
  expect(within(active).getByText('Active')).toBeInTheDocument();
  expect(within(active).getByRole('button', { name: 'Actions for Key a' })).toBeInTheDocument();
  expect(within(revoked).getByText('Revoked')).toBeInTheDocument();
  expect(within(revoked).queryByRole('button')).not.toBeInTheDocument();
});

test('revoke: the confirmation names the key; cancel revokes nothing; confirm revokes it', async () => {
  list.mockResolvedValue([key('a')]);
  revokeApi.mockResolvedValue(key('a', { revokedAt: new Date().toISOString() }));
  renderPanel();
  userEvent.click(await screen.findByRole('button', { name: 'Actions for Key a' }));
  userEvent.click(screen.getByRole('menuitem', { name: 'Revoke key' }));
  expect(screen.getByText(/Revoke the key "Key a"\?/)).toBeInTheDocument();

  userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(revokeApi).not.toHaveBeenCalled();

  userEvent.click(screen.getByRole('button', { name: 'Actions for Key a' }));
  userEvent.click(screen.getByRole('menuitem', { name: 'Revoke key' }));
  list.mockResolvedValue([key('a', { revokedAt: new Date().toISOString() })]);
  userEvent.click(screen.getByRole('button', { name: 'Revoke key' }));
  await waitFor(() => expect(revokeApi).toHaveBeenCalledWith('p1', 'a'));
  expect(await screen.findByText('Revoked')).toBeInTheDocument();
});

test('a failed revoke shows the error and keeps the confirmation open', async () => {
  list.mockResolvedValue([key('a')]);
  revokeApi.mockRejectedValue(new ApiError('Server exploded', 500));
  renderPanel();
  userEvent.click(await screen.findByRole('button', { name: 'Actions for Key a' }));
  userEvent.click(screen.getByRole('menuitem', { name: 'Revoke key' }));
  userEvent.click(screen.getByRole('button', { name: 'Revoke key' }));
  expect(await screen.findByText('Server exploded')).toBeInTheDocument();
  expect(screen.getByText(/Revoke the key "Key a"\?/)).toBeInTheDocument();
});

test('create: shows the full key once, then the list no longer shows it', async () => {
  list.mockResolvedValue([]);
  createApi.mockResolvedValue({ ...key('n', { name: 'New one' }), key: 'bf_FULLSECRETKEY' });
  renderPanel();
  expect(await screen.findByText('No API keys yet.')).toBeInTheDocument();

  userEvent.click(screen.getByRole('button', { name: 'Create API Key' }));
  userEvent.type(screen.getByLabelText('Name'), 'New one');
  list.mockResolvedValue([key('n', { name: 'New one' })]);
  userEvent.click(screen.getByRole('button', { name: 'Create key' }));
  expect(await screen.findByLabelText('New API key')).toHaveTextContent('bf_FULLSECRETKEY');
  expect(createApi).toHaveBeenCalledWith('p1', 'New one');

  userEvent.click(screen.getByRole('button', { name: 'Done' }));
  expect(screen.queryByText('bf_FULLSECRETKEY')).not.toBeInTheDocument();
  expect(await screen.findByText('New one')).toBeInTheDocument();
});

test('a failed create shows the error and keeps the form with the typed name', async () => {
  list.mockResolvedValue([]);
  createApi.mockRejectedValue(new ApiError('Project not found', 404));
  renderPanel();
  userEvent.click(await screen.findByRole('button', { name: 'Create API Key' }));
  userEvent.type(screen.getByLabelText('Name'), 'Typed name');
  userEvent.click(screen.getByRole('button', { name: 'Create key' }));
  expect(await screen.findByText('Project not found')).toBeInTheDocument();
  expect(screen.getByLabelText('Name')).toHaveValue('Typed name');
});
