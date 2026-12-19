import { useEffect, type ChangeEvent, type MouseEvent, type SubmitEvent } from 'react';
import { Overlay, Drawer, DrawerHeader, CloseButton } from '../../../../components/Drawer/Drawer.styled';
import { CATEGORY_OPTIONS, ENVIRONMENT_OPTIONS, SEVERITY_OPTIONS } from '../../constants/bugReportOptions';
import { useBugReportForm } from '../../hooks/useBugReportForm';
import {
  TITLE_MIN_LENGTH,
  TITLE_MAX_LENGTH,
  DESCRIPTION_MIN_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  ENVIRONMENT_MAX_LENGTH,
  STEPS_MAX_LENGTH,
  BEHAVIOR_MAX_LENGTH,
} from '../../utils/bugReportValidation';
import CountedTextarea from '../CountedTextarea/CountedTextarea';
import {
  Form,
  Field,
  FieldRow,
  ErrorMessage,
  RadioGroup,
  RadioOptions,
  CustomInput,
  SectionTitle,
} from './BugReportForm.styled';

interface Props {
  onClose: () => void;
}

const BugReportForm = ({ onClose }: Props) => {
  const {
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
    selectedEnvironment,
    selectEnvironment,
    customEnvironment,
    setCustomEnvironment,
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
  } = useBugReportForm();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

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
            <h2 id="bug-report-form-title">Report Bug</h2>
            <p>Report an issue you found in your project.</p>
          </div>
          <CloseButton type="button" aria-label="Close" onClick={onClose}>
            ×
          </CloseButton>
        </DrawerHeader>
        {/* Saving is not built yet, so Enter must not reload the page. */}
        <Form noValidate onSubmit={(event: SubmitEvent<HTMLFormElement>) => event.preventDefault()}>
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
              <select
                id="bug-severity"
                value={severity}
                onChange={(event) => {
                  const selected = SEVERITY_OPTIONS.find((option) => option === event.target.value);
                  if (selected) setSeverity(selected);
                }}
                required
              >
                {SEVERITY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>
          </FieldRow>
          <RadioGroup>
            <legend>Environment *</legend>
            <RadioOptions>
              {ENVIRONMENT_OPTIONS.map((option) => (
                <label key={option}>
                  <input
                    type="radio"
                    name="bug-environment"
                    value={option}
                    checked={selectedEnvironment === option}
                    onChange={() => selectEnvironment(option)}
                  />
                  {option}
                </label>
              ))}
            </RadioOptions>
            <CustomInput
              type="text"
              aria-label="Custom environment"
              value={customEnvironment}
              placeholder="Or type your own environment"
              maxLength={ENVIRONMENT_MAX_LENGTH}
              onChange={(event: ChangeEvent<HTMLInputElement>) => setCustomEnvironment(event.target.value)}
            />
          </RadioGroup>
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
        </Form>
      </Drawer>
    </Overlay>
  );
};

export default BugReportForm;
