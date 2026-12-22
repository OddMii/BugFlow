import {
  Card, CardTitle, Form, Field, ErrorMessage, Note, SaveButton, DeleteSection, DeleteButton,
} from './ProjectSettings.styled';
import { Spinner } from '../../../../components/Spinner/Spinner.styled';
import EnvironmentsEditor from '../EnvironmentsEditor/EnvironmentsEditor';
import ConfirmDialog from '../../../../components/ConfirmDialog/ConfirmDialog';
import useProjectSettingsForm from '../../hooks/useProjectSettingsForm';
import useUnsavedChangesGuard from '../../hooks/useUnsavedChangesGuard';
import {
  NAME_MIN_LENGTH, NAME_MAX_LENGTH, DESCRIPTION_MIN_LENGTH, DESCRIPTION_MAX_LENGTH,
} from '../../utils/projectValidation';
import type { Project } from '../../../../pages/types/project.types';

interface Props {
  project: Project;
  existingNames: Project['name'][];
  onSave: (project: Project) => Promise<Project | undefined>;
  onDelete: () => void | Promise<void>;
}

const ProjectSettings = ({ project, existingNames, onSave, onDelete }: Props) => {
  const form = useProjectSettingsForm(project, existingNames, onSave);
  const blocker = useUnsavedChangesGuard(form.hasChanges);

  return (
    <Card aria-labelledby="project-settings-title">
      <CardTitle id="project-settings-title">Settings</CardTitle>
      <Form noValidate onSubmit={form.handleSubmit}>
        <Field>
          <label htmlFor="settings-name">Project name</label>
          <input
            id="settings-name"
            type="text"
            value={form.name}
            onChange={(event) => form.setName(event.target.value)}
            onBlur={form.touchName}
            required
            minLength={NAME_MIN_LENGTH}
            maxLength={NAME_MAX_LENGTH}
            aria-invalid={form.showNameError}
            aria-describedby={form.showNameError ? 'settings-name-error' : undefined}
          />
          {form.showNameError && (
            <ErrorMessage id="settings-name-error">
              {form.nameTaken
                ? 'A project with this name already exists.'
                : `Name must be ${NAME_MIN_LENGTH}-${NAME_MAX_LENGTH} characters.`}
            </ErrorMessage>
          )}
        </Field>
        <Field>
          <label htmlFor="settings-description">Description</label>
          <input
            id="settings-description"
            type="text"
            value={form.description}
            onChange={(event) => form.setDescription(event.target.value)}
            onBlur={form.touchDescription}
            required
            minLength={DESCRIPTION_MIN_LENGTH}
            maxLength={DESCRIPTION_MAX_LENGTH}
            aria-invalid={form.showDescriptionError}
            aria-describedby={form.showDescriptionError ? 'settings-description-error' : undefined}
          />
          {form.showDescriptionError && (
            <ErrorMessage id="settings-description-error">
              Description must be {DESCRIPTION_MIN_LENGTH}-{DESCRIPTION_MAX_LENGTH} characters.
            </ErrorMessage>
          )}
        </Field>
        <EnvironmentsEditor
          environments={form.environments}
          onChange={form.setEnvironments}
          newName={form.newEnvironmentName}
          onNewNameChange={form.setNewEnvironmentName}
        />
        <Field>
          <label htmlFor="settings-website-url">Website URL</label>
          <input
            id="settings-website-url"
            type="url"
            value={form.websiteUrl}
            placeholder="https://example.com"
            onChange={(event) => form.setWebsiteUrl(event.target.value)}
            onBlur={form.touchWebsiteUrl}
            aria-invalid={form.showWebsiteUrlError}
            aria-describedby={form.showWebsiteUrlError ? 'settings-website-url-error' : undefined}
          />
          {form.showWebsiteUrlError && (
            <ErrorMessage id="settings-website-url-error">
              Enter a full URL, for example https://example.com.
            </ErrorMessage>
          )}
        </Field>
        <Note>The icon and technologies will be editable here as well.</Note>
        <SaveButton type="submit" disabled={form.isSaving} aria-busy={form.isSaving}>{form.isSaving && <Spinner aria-hidden="true" />}Save changes</SaveButton>
      </Form>
      <DeleteSection>
        <DeleteButton type="button" onClick={onDelete}>Delete project</DeleteButton>
        <p>Permanently delete this project and its associated data.</p>
      </DeleteSection>
      {blocker.state === 'blocked' && (
        <ConfirmDialog
          message="Unsaved changes will be lost. Are you sure you want to continue?"
          confirmLabel="OK"
          onCancel={() => blocker.reset()}
          onConfirm={() => blocker.proceed()}
        />
      )}
    </Card>
  );
};

export default ProjectSettings;
