import { useEffect, useId, useState, type ChangeEvent, type MouseEvent, type SubmitEvent } from 'react';
import { Form, Input, FieldError, Actions } from './CreateApiKeyForm.styled';
import { Overlay, Button } from '../../../../components/Dialog/Dialog.styled';
import { Spinner } from '../../../../components/Spinner/Spinner.styled';
import useSubmitGuard from '../../../../hooks/useSubmitGuard';
import { API_KEY_NAME_MAX_LENGTH, getApiKeyNameError } from '../../utils/apiKeyValidation';

interface Props {
  onCreate: (name: string) => Promise<void>;
  onCancel: () => void;
}

const CreateApiKeyForm = ({ onCreate, onCancel }: Props) => {
  const [name, setName] = useState('');
  const [showError, setShowError] = useState(false);
  const { isSubmitting, run } = useSubmitGuard();
  const titleId = useId();
  const inputId = useId();
  const errorId = useId();
  const error = getApiKeyNameError(name);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel, isSubmitting]);

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setShowError(true);
    if (error) return;
    void run(() => onCreate(name));
  };

  return (
    <Overlay onClick={isSubmitting ? undefined : onCancel}>
      <Form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        noValidate
        onSubmit={submit}
        onClick={(event: MouseEvent) => event.stopPropagation()}
      >
        <h3 id={titleId}>Create API key</h3>
        <label htmlFor={inputId}>Name</label>
        <Input
          id={inputId}
          autoFocus
          placeholder="e.g. Production Server"
          maxLength={API_KEY_NAME_MAX_LENGTH + 20}
          value={name}
          aria-invalid={showError && !!error}
          aria-describedby={showError && error ? errorId : undefined}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setName(event.target.value)}
        />
        {showError && error && <FieldError id={errorId} role="alert">{error}</FieldError>}
        <Actions>
          <Button type="button" disabled={isSubmitting} onClick={onCancel}>Cancel</Button>
          <Button type="submit" data-confirm="true" disabled={isSubmitting} aria-busy={isSubmitting}>
            {isSubmitting && <Spinner aria-hidden="true" />}Create key
          </Button>
        </Actions>
      </Form>
    </Overlay>
  );
};

export default CreateApiKeyForm;
