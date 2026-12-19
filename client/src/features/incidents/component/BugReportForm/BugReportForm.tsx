import { useEffect, type MouseEvent, type SubmitEvent } from 'react';
import { Overlay, Drawer, DrawerHeader, CloseButton } from '../../../../components/Drawer/Drawer.styled';
import { CATEGORY_OPTIONS, SEVERITY_OPTIONS } from '../../constants/bugReportOptions';
import { useBugReportForm } from '../../hooks/useBugReportForm';
import {
  TITLE_MIN_LENGTH,
  TITLE_MAX_LENGTH,
  DESCRIPTION_MIN_LENGTH,
  DESCRIPTION_MAX_LENGTH,
} from '../../utils/bugReportValidation';
import { Form, Field, LabelRow, CharacterCount, FieldRow, ErrorMessage } from './BugReportForm.styled';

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
          <Field>
            <label htmlFor="bug-description">Description *</label>
            <textarea
              id="bug-description"
              rows={4}
              value={description}
              placeholder="Describe the issue..."
              onChange={(event) => setDescription(event.target.value)}
              onBlur={touchDescription}
              required
              minLength={DESCRIPTION_MIN_LENGTH}
              maxLength={DESCRIPTION_MAX_LENGTH}
              aria-invalid={showDescriptionError}
              aria-describedby={showDescriptionError ? 'bug-description-error' : undefined}
            />
            <LabelRow>
              {showDescriptionError && (
              <ErrorMessage id="bug-description-error">
                Description must be {DESCRIPTION_MIN_LENGTH}-{DESCRIPTION_MAX_LENGTH} characters.
              </ErrorMessage>
              )}
              <CharacterCount>
                {description.length}/{DESCRIPTION_MAX_LENGTH}
              </CharacterCount>
            </LabelRow>
          </Field>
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
        </Form>
      </Drawer>
    </Overlay>
  );
};

export default BugReportForm;
