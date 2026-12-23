import { useEffect, useId, type FormEvent, type MouseEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form, Input, FieldError, Actions } from './CreateApiKeyForm.styled';
import { Overlay, Button } from '../../../../components/Dialog/Dialog.styled';
import { Spinner } from '../../../../components/Spinner/Spinner.styled';
import useSubmitGuard from '../../../../hooks/useSubmitGuard';
import { API_KEY_NAME_MAX_LENGTH, createApiKeySchema, type CreateApiKeyInput } from '../../utils/apiKeyValidation';

interface Props {
  onCreate: (name: string) => Promise<void>;
  onCancel: () => void;
}

const CreateApiKeyForm = ({ onCreate, onCancel }: Props) => {
  const { register, handleSubmit, formState } = useForm<CreateApiKeyInput>({
    resolver: zodResolver(createApiKeySchema),
    defaultValues: { name: '' },
  });
  const { isSubmitting, run } = useSubmitGuard();
  const titleId = useId();
  const inputId = useId();
  const errorId = useId();
  const error = formState.errors.name?.message;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel, isSubmitting]);

  const submit = handleSubmit((values) => run(() => onCreate(values.name)));

  return (
    <Overlay onClick={isSubmitting ? undefined : onCancel}>
      <Form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        noValidate
        onSubmit={(event: FormEvent<HTMLFormElement>) => void submit(event)}
        onClick={(event: MouseEvent) => event.stopPropagation()}
      >
        <h3 id={titleId}>Create API key</h3>
        <label htmlFor={inputId}>Name</label>
        <Input
          id={inputId}
          autoFocus
          placeholder="e.g. Production Server"
          maxLength={API_KEY_NAME_MAX_LENGTH + 20}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          {...register('name')}
        />
        {error && <FieldError id={errorId} role="alert">{error}</FieldError>}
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
