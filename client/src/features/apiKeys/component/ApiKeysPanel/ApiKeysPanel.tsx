import { useState } from 'react';
import { Card, Title, Header, CreateButton, List, Row, Info, Side, Badge, Empty } from './ApiKeysPanel.styled';
import ApiKeyMenu from '../ApiKeyMenu/ApiKeyMenu';
import CreateApiKeyForm from '../CreateApiKeyForm/CreateApiKeyForm';
import NewApiKeyDialog from '../NewApiKeyDialog/NewApiKeyDialog';
import ConfirmDialog from '../../../../components/ConfirmDialog/ConfirmDialog';
import ErrorDialog from '../../../../components/ErrorDialog/ErrorDialog';
import ApiKeysSkeleton from '../ApiKeysSkeleton/ApiKeysSkeleton';
import PageStatus from '../../../../components/PageStatus/PageStatus';
import useApiKeys from '../../hooks/useApiKeys';
import useCreateApiKey from '../../hooks/useCreateApiKey';
import useRevokeApiKey from '../../hooks/useRevokeApiKey';
import useApiError from '../../../../hooks/useApiError';
import isApiKeyActive from '../../utils/isApiKeyActive';
import maskApiKey from '../../utils/maskApiKey';
import { formatRelativeTime } from '../../../../utils/formatRelativeTime';
import formatApiKeyDate from '../../utils/formatApiKeyDate';
import type { ApiKey } from '../../types/apiKey.types';

interface Props {
  projectId: ApiKey['projectId'];
}

const ApiKeysPanel = ({ projectId }: Props) => {
  const { apiKeys, status, error: loadError, reload } = useApiKeys(projectId);
  const { mutateAsync: revoke } = useRevokeApiKey(projectId);
  const createKey = useCreateApiKey(projectId);
  const { error, attempt, clearError } = useApiError(reload);
  const [keyToRevoke, setKeyToRevoke] = useState<ApiKey>();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [newKey, setNewKey] = useState<string>();

  if (status !== 'ready') return <PageStatus isLoading={status === 'loading'} error={loadError} onRetry={reload} skeleton={<ApiKeysSkeleton />} />;

  const confirmRevoke = async () => {
    if (!keyToRevoke) return;
    // Close only on success; after an error the confirmation stays open under the error dialog.
    const revoked = await attempt(() => revoke(keyToRevoke.id));
    if (revoked) setKeyToRevoke(undefined);
  };

  const create = async (name: string) => {
    const key = await attempt(() => createKey({ name }));
    if (key === undefined) return;
    setIsFormOpen(false);
    setNewKey(key);
  };

  return (
    <Card aria-labelledby="api-keys-title">
      <Header>
        <Title id="api-keys-title">API Keys</Title>
        <CreateButton type="button" onClick={() => setIsFormOpen(true)}>Create API Key</CreateButton>
      </Header>
      {apiKeys.length === 0 ? (
        <Empty>No API keys yet.</Empty>
      ) : (
        <List>
          {apiKeys.map((apiKey) => {
            const isActive = isApiKeyActive(apiKey);
            return (
              <Row key={apiKey.id}>
                <Info>
                  <strong>{apiKey.name}</strong>
                  <code>{maskApiKey(apiKey.keyPrefix)}</code>
                  <span>Created: {formatApiKeyDate(apiKey.createdAt)}</span>
                  <span>Last used: {apiKey.lastUsedAt ? formatRelativeTime(apiKey.lastUsedAt) : 'Never used'}</span>
                </Info>
                <Side>
                  <Badge $active={isActive}>{isActive ? 'Active' : 'Revoked'}</Badge>
                  {isActive && <ApiKeyMenu name={apiKey.name} onRevoke={() => setKeyToRevoke(apiKey)} />}
                </Side>
              </Row>
            );
          })}
        </List>
      )}
      {isFormOpen && <CreateApiKeyForm onCreate={create} onCancel={() => setIsFormOpen(false)} />}
      {newKey && <NewApiKeyDialog apiKey={newKey} onClose={() => setNewKey(undefined)} />}
      {keyToRevoke && (
        <ConfirmDialog
          message={`Revoke the key "${keyToRevoke.name}"? Apps that use it will no longer be able to send events. This cannot be undone.`}
          confirmLabel="Revoke key"
          onCancel={() => setKeyToRevoke(undefined)}
          onConfirm={confirmRevoke}
        />
      )}
      {error && <ErrorDialog message={error} onClose={clearError} />}
    </Card>
  );
};

export default ApiKeysPanel;
