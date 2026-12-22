import { 
  useEffect, 
  useState, 
  type FocusEvent, 
  type SubmitEvent, 
  type KeyboardEvent as ReactKeyboardEvent, 
  type MouseEvent 
} from 'react';
import { Overlay, Drawer, DrawerHeader, CloseButton } from '../../../../components/Drawer/Drawer.styled';
import { 
  Field, 
  TagBox, 
  SelectedTag, 
  SelectedTagLabel, 
  TagOptions, TagOption, 
  IconOption, 
  Form, 
  FormActions, 
  SubmitButton, 
  ErrorMessage 
} from './ProjectForm.styled';
import type { Project, ProjectDraft, ProjectIconName } from '../../../../pages/types/project.types';
import Techlist from '../../constants/technologieslist';
import ProjectIcon, { iconNames } from '../../constants/ProjectIcon/ProjectIcon';
import {
  NAME_MIN_LENGTH, 
  NAME_MAX_LENGTH, 
  DESCRIPTION_MIN_LENGTH, 
  DESCRIPTION_MAX_LENGTH, 
  isValidUrl,
} from '../../utils/projectValidation';
import useSubmitGuard from '../../../../hooks/useSubmitGuard';
import { Spinner } from '../../../../components/Spinner/Spinner.styled';

interface Props {
  onClose: () => void;
  existingNames: Project['name'][];
  // Resolves to true when the project was saved; the form stays open (with its input) when it was not.
  onSave: (draft: ProjectDraft) => Promise<boolean>;
  project?: Project;
}

const ProjectForm = ({ onClose, existingNames, onSave, project }: Props) => {
  const isEditing = project !== undefined;
  const [name, setName] = useState<Project['name']>(project?.name ?? '');
  const [isNameTouched, setIsNameTouched] = useState(false);
  const normalizedName = name.trim().toLowerCase();
  const isNameTooShort = normalizedName.length < NAME_MIN_LENGTH;
  const isNameTaken = existingNames.some((existing) => existing.trim().toLowerCase() === normalizedName);
  const showNameError = isNameTaken || (isNameTouched && isNameTooShort);
  const [technologies, setTechnologies] = useState<Project['technologies']>(project?.technologies ?? []);
  const [isTechnologiesTouched, setIsTechnologiesTouched] = useState(false);
  const showTechnologiesError = isTechnologiesTouched && technologies.length === 0;
  const handleTechnologiesBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setIsTechnologiesTouched(true);
  };
  const toggleTechnology = (technology: string) => {
    setIsTechnologiesTouched(true);
    setTechnologies((selected) =>
      selected.includes(technology)
        ? selected.filter((item) => item !== technology)
        : [...selected, technology],
    );
  };
  const [icon, setIcon] = useState<ProjectIconName>(project?.icon ?? 'folder');
  const [description, setDescription] = useState<Project['description']>(project?.description ?? '');
  const [isDescriptionTouched, setIsDescriptionTouched] = useState(false);
  const isDescriptionValid = description.trim().length >= DESCRIPTION_MIN_LENGTH;
  const showDescriptionError = isDescriptionTouched && !isDescriptionValid;

  const [websiteUrl, setWebsiteUrl] = useState(project?.websiteUrl ?? '');
  const [isWebsiteUrlTouched, setIsWebsiteUrlTouched] = useState(false);
  const showWebsiteUrlError = isWebsiteUrlTouched && websiteUrl.trim() !== '' && !isValidUrl(websiteUrl.trim());

  const [customTechnology, setCustomTechnology] = useState('');
  const addCustomTechnology = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const value = customTechnology.trim();
    if (!value) return;
    const isSame = (item: string) => item.toLowerCase() === value.toLowerCase();
    const technology = Techlist.find(isSame) ?? value;
    setTechnologies((selected) => (selected.some(isSame) ? selected : [...selected, technology]));
    setCustomTechnology('');
  };

  const { isSubmitting: isSaving, run } = useSubmitGuard();

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsNameTouched(true);
    setIsDescriptionTouched(true);
    setIsTechnologiesTouched(true);
    setIsWebsiteUrlTouched(true);

    const url = websiteUrl.trim();
    const isFormValid =
      !isNameTooShort && !isNameTaken && isDescriptionValid && technologies.length > 0 && (url === '' || isValidUrl(url));

    if (!isFormValid) {
      const form = event.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }

    const isSaved = await run(() => onSave({
      name: name.trim(),
      icon,
      description: description.trim(),
      technologies,
      websiteUrl: url || undefined,
    }));
    if (isSaved) onClose();
  };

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
        aria-labelledby="project-form-title"
        onClick={(event: MouseEvent) => event.stopPropagation()}
      >
        <DrawerHeader>
          <div>
            <h2 id="project-form-title">{isEditing ? 'Save Project' : 'New Project'}</h2>
            <p>{isEditing ? 'Update the details of your project.' : 'Add a project to your BugFlow workspace.'}</p>
          </div>
          <CloseButton type="button" aria-label="Close" onClick={onClose}>
            ×
          </CloseButton>
        </DrawerHeader>
        <Form noValidate onSubmit={handleSubmit}>
          <Field>
            <label htmlFor="project-name">Name *</label>
            <input
              id="project-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              onBlur={() => setIsNameTouched(true)}
              required
              minLength={NAME_MIN_LENGTH}
              maxLength={NAME_MAX_LENGTH}
              aria-invalid={showNameError}
              aria-describedby={showNameError ? 'project-name-error' : undefined}
            />
            {showNameError && (
              <ErrorMessage id="project-name-error">
                {isNameTaken
                  ? 'A project with this name already exists.'
                  : `Name must be ${NAME_MIN_LENGTH}-${NAME_MAX_LENGTH} characters.`}
              </ErrorMessage>
            )}
          </Field>
          <Field role="group" aria-labelledby="project-icon-label">
            <span id="project-icon-label" className="field-label">Logo</span>
            <TagOptions>
              {iconNames.map((iconName) => (
                <IconOption
                  key={iconName}
                  type="button"
                  aria-label={iconName}
                  title={iconName}
                  aria-pressed={icon === iconName}
                  onClick={() => setIcon(iconName)}
                >
                  <ProjectIcon icon={iconName} />
                </IconOption>
              ))}
            </TagOptions>
          </Field>
          <Field>
            <label htmlFor="project-description">Description *</label>
            <textarea
              id="project-description"
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              onBlur={() => setIsDescriptionTouched(true)}
              required
              minLength={DESCRIPTION_MIN_LENGTH}
              maxLength={DESCRIPTION_MAX_LENGTH}
              aria-invalid={showDescriptionError}
              aria-describedby={showDescriptionError ? 'project-description-error' : undefined}
            />
            {showDescriptionError && (
              <ErrorMessage id="project-description-error">
                Description must be {DESCRIPTION_MIN_LENGTH}-{DESCRIPTION_MAX_LENGTH} characters.
              </ErrorMessage>
            )}
          </Field>
          <Field onBlur={handleTechnologiesBlur}>
            <label htmlFor="project-technologies">Technologies *</label>
            <TagBox data-invalid={showTechnologiesError}>
              {technologies.map((technology) => (
                <SelectedTag key={technology}>
                  <SelectedTagLabel title={technology}>{technology}</SelectedTagLabel>
                  <button type="button" aria-label={`Remove ${technology}`} onClick={() => toggleTechnology(technology)}>
                    ×
                  </button>
                </SelectedTag>
              ))}
              <input
                id="project-technologies"
                type="text"
                value={customTechnology}
                placeholder="Type your new technology and press Enter"
                onChange={(event) => setCustomTechnology(event.target.value)}
                onKeyDown={addCustomTechnology}
                aria-required="true"
                aria-invalid={showTechnologiesError}
                aria-describedby={showTechnologiesError ? 'project-technologies-error' : undefined}
              />
            </TagBox>
            <TagOptions>
              {Techlist.map((technology) => (
                <TagOption
                  key={technology}
                  type="button"
                  aria-pressed={technologies.includes(technology)}
                  onClick={() => toggleTechnology(technology)}
                >
                  {technology}
                </TagOption>
              ))}
            </TagOptions>
            {showTechnologiesError && (
              <ErrorMessage id="project-technologies-error">Choose at least one technology.</ErrorMessage>
            )}
          </Field>
          <Field>
            <label htmlFor="project-website-url">Website URL</label>
            <input
              id="project-website-url"
              type="url"
              value={websiteUrl}
              placeholder="https://example.com"
              onChange={(event) => setWebsiteUrl(event.target.value)}
              onBlur={() => setIsWebsiteUrlTouched(true)}
              aria-invalid={showWebsiteUrlError}
              aria-describedby={showWebsiteUrlError ? 'project-website-url-error' : undefined}
            />
            {showWebsiteUrlError && (
              <ErrorMessage id="project-website-url-error">
                Enter a full URL, for example https://example.com.
              </ErrorMessage>
            )}
          </Field>
          <FormActions>
            <SubmitButton type="submit" disabled={isSaving} aria-busy={isSaving}>{isSaving && <Spinner aria-hidden="true" />}{isEditing ? 'Save project' : 'Create project'}</SubmitButton>
          </FormActions>
        </Form>
      </Drawer>
    </Overlay>
  );
};

export default ProjectForm;
