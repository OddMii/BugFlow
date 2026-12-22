import { useEffect, type ChangeEvent, type MouseEvent, type SubmitEvent } from 'react';
import { Overlay, Drawer, DrawerHeader, CloseButton } from '../../../../components/Drawer/Drawer.styled';
import { CATEGORY_OPTIONS, SEVERITY_OPTIONS } from '../../constants/bugReportOptions';
import { useBugReportForm } from '../../hooks/useBugReportForm';
import {
  TITLE_MIN_LENGTH,
  TITLE_MAX_LENGTH,
  DESCRIPTION_MIN_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  STEPS_MAX_LENGTH,
  BEHAVIOR_MAX_LENGTH,
} from '../../utils/bugReportValidation';
import useSubmitGuard from '../../../../hooks/useSubmitGuard';
import { Spinner } from '../../../../components/Spinner/Spinner.styled';
import CountedTextarea from '../CountedTextarea/CountedTextarea';
import {
  Form,
  Field,
  FieldRow,
  ErrorMessage,
  SectionTitle,
  SubmitButton,
  SeveritySelect,
  SeverityOption,
} from './BugReportForm.styled';
import type { IncidentDraft } from '../../utils/createIncident';
import type { Incident } from '../../types/incident.types';
import type { Environment } from '../../../../types/environment.types';

interface Props {
  environments: Environment[];
  incident?: Incident;
  // The parent closes the form when the report was saved; on a failure the form stays open with its input.
  onSubmit: (draft: IncidentDraft) => void | Promise<void>;
  onClose: () => void;
}

const BugReportForm = ({ environments, incident, onSubmit, onClose }: Props) => {
  const {
    submit,
    title,
    setTitle,
    touchTitle,
    showTitleError,
    description,
    setDescription,
    touchDescription,
    showDescriptionError,
    category,
    setCategory,
    severity,
    setSeverity,
    environmentId,
    setEnvironmentId,
    steps,
    setSteps,
    expectedBehavior,
    setExpectedBehavior,
    actualBehavior,
    setActualBehavior,
    affectedUrl,
    setAffectedUrl,
    touchAffectedUrl,
    showAffectedUrlError,
  } = useBugReportForm(environments, incident);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const { isSubmitting, run } = useSubmitGuard();

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const draft = submit();
    if (!draft) return;
    await run(async () => onSubmit(draft));
  };

  return (
    <Overlay onClick={onClose}>
      <Drawer
        role="dialog"
        aria-modal="true"
        aria-labelledby="bug-report-form-title"
        onClick={(event: MouseEvent) => event.stopPropagation()}
      >
        <DrawerHeader>
          <div>
            <h2 id="bug-report-form-title">{incident ? 'Edit Bug' : 'Report Bug'}</h2>
            <p>{incident ? 'Update the details of this bug.' : 'Report an issue you found in your project.'}</p>
          </div>
          <CloseButton type="button" aria-label="Close" onClick={onClose}>
            ×
          </CloseButton>
        </DrawerHeader>
        <Form noValidate onSubmit={handleSubmit}>
          <Field>
            <label htmlFor="bug-title">Bug title *</label>
            <input
              id="bug-title"
              type="text"
              value={title}
              placeholder="e.g. Checkout button not responding"
              onChange={(event) => setTitle(event.target.value)}
              onBlur={touchTitle}
              required
              minLength={TITLE_MIN_LENGTH}
              maxLength={TITLE_MAX_LENGTH}
              aria-invalid={showTitleError}
              aria-describedby={showTitleError ? 'bug-title-error' : undefined}
            />
            {showTitleError && (
              <ErrorMessage id="bug-title-error">
                Title must be {TITLE_MIN_LENGTH}-{TITLE_MAX_LENGTH} characters.
              </ErrorMessage>
            )}
          </Field>
          <CountedTextarea
            id="bug-description"
            label="Description *"
            rows={4}
            value={description}
            placeholder="Describe the issue..."
            onChange={setDescription}
            onBlur={touchDescription}
            required
            minLength={DESCRIPTION_MIN_LENGTH}
            maxLength={DESCRIPTION_MAX_LENGTH}
            error={
              showDescriptionError
                ? `Description must be ${DESCRIPTION_MIN_LENGTH}-${DESCRIPTION_MAX_LENGTH} characters.`
                : undefined
            }
          />
          <FieldRow>
            <Field>
              <label htmlFor="bug-category">Category *</label>
              <select
                id="bug-category"
                value={category}
                onChange={(event) => {
                  const selected = CATEGORY_OPTIONS.find((option) => option === event.target.value);
                  if (selected) setCategory(selected);
                }}
                required
              >
                {CATEGORY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>
            <Field>
              <label htmlFor="bug-severity">Severity *</label>
              <SeveritySelect
                id="bug-severity"
                value={severity}
                $severity={severity}
                onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                  const selected = SEVERITY_OPTIONS.find((option) => option === event.target.value);
                  if (selected) setSeverity(selected);
                }}
                required
              >
                {SEVERITY_OPTIONS.map((option) => (
                  <SeverityOption key={option} value={option} $severity={option}>
                    {option}
                  </SeverityOption>
                ))}
              </SeveritySelect>
            </Field>
          </FieldRow>
          <Field>
            <label htmlFor="bug-environment">Environment</label>
            <select
              id="bug-environment"
              value={environmentId ?? ''}
              onChange={(event) => setEnvironmentId(event.target.value || null)}
            >
              {environments.map((environment) => (
                <option key={environment.id} value={environment.id}>
                  {environment.name}
                </option>
              ))}
              <option value="">Unknown / Not specified</option>
            </select>
          </Field>
          <SectionTitle>Reproduction details</SectionTitle>
          <CountedTextarea
            id="bug-steps"
            label="Steps to reproduce"
            rows={3}
            value={steps}
            placeholder={'1. Navigate to checkout\n2. Click Place Order\n3. Observe the result'}
            maxLength={STEPS_MAX_LENGTH}
            onChange={setSteps}
          />
          <CountedTextarea
            id="bug-expected"
            label="Expected behavior"
            rows={2}
            value={expectedBehavior}
            placeholder="What should happen?"
            maxLength={BEHAVIOR_MAX_LENGTH}
            onChange={setExpectedBehavior}
          />
          <CountedTextarea
            id="bug-actual"
            label="Actual behavior"
            rows={2}
            value={actualBehavior}
            placeholder="What actually happens?"
            maxLength={BEHAVIOR_MAX_LENGTH}
            onChange={setActualBehavior}
          />
          <Field>
            <label htmlFor="bug-url">Affected URL</label>
            <input
              id="bug-url"
              type="url"
              value={affectedUrl}
              placeholder="https://example.com/checkout"
              onChange={(event) => setAffectedUrl(event.target.value)}
              onBlur={touchAffectedUrl}
              aria-invalid={showAffectedUrlError}
              aria-describedby={showAffectedUrlError ? 'bug-url-error' : undefined}
            />
            {showAffectedUrlError && (
              <ErrorMessage id="bug-url-error">Enter a full URL, for example https://example.com.</ErrorMessage>
            )}
          </Field>
          <SubmitButton type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>{isSubmitting && <Spinner aria-hidden="true" />}{incident ? 'Save changes' : 'Submit report'}</SubmitButton>
        </Form>
      </Drawer>
    </Overlay>
  );
};

export default BugReportForm;
