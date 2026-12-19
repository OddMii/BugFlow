import { useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { Group, List, Row, NameInput, DeleteButton, AddRow, AddButton, Hint, LimitMessage, ErrorMessage } from './EnvironmentsEditor.styled';
import ConfirmDialog from '../../../../components/ConfirmDialog/ConfirmDialog';
import { ENVIRONMENT_NAME_MAX_LENGTH, MAX_ENVIRONMENTS } from '../../constants/environments';
import { getEnvironmentNameError } from '../../utils/getEnvironmentNameError';
import type { Environment } from '../../../../types/environment.types';
import trashIcon from '../../../../images/trash.svg';

interface Props {
  environments: Environment[];
  onChange: (environments: Environment[]) => void;
  newName: string;
  onNewNameChange: (name: string) => void;
}

const EnvironmentsEditor = ({ environments, onChange, newName, onNewNameChange }: Props) => {
  const [pendingDelete, setPendingDelete] = useState<Environment>();
  const isFull = environments.length >= MAX_ENVIRONMENTS;
  const names = environments.map((environment) => environment.name);
  const newNameError = newName.trim() === '' ? undefined : getEnvironmentNameError(newName, names);
  const canAdd = !isFull && newName.trim() !== '' && newNameError === undefined;

  const add = () => {
    if (!canAdd) return;
    onChange([...environments, { id: `env-${Date.now()}`, name: newName.trim() }]);
    onNewNameChange('');
  };

  const addOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    add();
  };

  const nameOf = (environment: Environment) => environment.name.trim() || 'this environment';

  const confirmDelete = () => {
    if (!pendingDelete) return;
    onChange(environments.filter((item) => item.id !== pendingDelete.id));
    setPendingDelete(undefined);
  };

  return (
    <Group>
      <legend>Environments</legend>
      <Hint>Manage the environments of this project, up to {MAX_ENVIRONMENTS}.</Hint>
      <List>
        {environments.map((environment, index) => {
          const error = getEnvironmentNameError(
            environment.name,
            names.filter((_, other) => other !== index),
          );
          const errorId = `${environment.id}-error`;
          return (
            <Row key={environment.id}>
              <NameInput
                type="text"
                aria-label={`Environment ${index + 1} name`}
                value={environment.name}
                maxLength={ENVIRONMENT_NAME_MAX_LENGTH}
                aria-invalid={error !== undefined}
                aria-describedby={error === undefined ? undefined : errorId}
                onChange={(event: ChangeEvent<HTMLInputElement>) =>
                  onChange(
                    environments.map((item) =>
                      item.id === environment.id ? { ...item, name: event.target.value } : item,
                    ),
                  )
                }
              />
              <DeleteButton
                type="button"
                aria-label={`Delete ${environment.name}`}
                onClick={() => setPendingDelete(environment)}
              >
                <img src={trashIcon} alt="" />
              </DeleteButton>
              {error !== undefined && <ErrorMessage id={errorId}>{error}</ErrorMessage>}
            </Row>
          );
        })}
      </List>
      <AddRow>
        <NameInput
          type="text"
          aria-label="New environment name"
          placeholder="e.g. QA, Testing, UAT"
          value={newName}
          maxLength={ENVIRONMENT_NAME_MAX_LENGTH}
          disabled={isFull}
          aria-invalid={newNameError !== undefined}
          aria-describedby={newNameError === undefined ? undefined : 'new-environment-error'}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onNewNameChange(event.target.value)}
          onKeyDown={addOnEnter}
        />
        <AddButton type="button" disabled={!canAdd} onClick={add}>
          Add +
        </AddButton>
        {newNameError !== undefined && <ErrorMessage id="new-environment-error">{newNameError}</ErrorMessage>}
      </AddRow>
      {isFull && <LimitMessage>You reached the limit of {MAX_ENVIRONMENTS} environments.</LimitMessage>}
      {pendingDelete && (
        <ConfirmDialog
          message={`Do you want to delete ${nameOf(pendingDelete)}?`}
          confirmLabel="Delete"
          onCancel={() => setPendingDelete(undefined)}
          onConfirm={confirmDelete}
        />
      )}
    </Group>
  );
};

export default EnvironmentsEditor;
