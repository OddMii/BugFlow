import { useState, type SubmitEvent } from 'react';
import type { Project } from '../../../pages/types/project.types';
import { isNameTaken, isNameTooShort, isDescriptionValid, isWebsiteUrlValid } from '../utils/projectValidation';
import { getEnvironmentNameError } from '../utils/getEnvironmentNameError';

const useProjectSettingsForm = (
  project: Project,
  existingNames: Project['name'][],
  // Resolves to the project as the server stored it, or to undefined when saving failed.
  onSave: (project: Project) => Promise<Project | undefined>,
) => {
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);
  const [websiteUrl, setWebsiteUrl] = useState(project.websiteUrl ?? '');
  const [environments, setEnvironments] = useState(project.environments);
  const [newEnvironmentName, setNewEnvironmentName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isNameTouched, setIsNameTouched] = useState(false);
  const [isDescriptionTouched, setIsDescriptionTouched] = useState(false);
  const [isWebsiteUrlTouched, setIsWebsiteUrlTouched] = useState(false);

  const nameTaken = isNameTaken(name, existingNames);
  const nameTooShort = isNameTooShort(name);
  const showNameError = nameTaken || (isNameTouched && nameTooShort);
  const showDescriptionError = isDescriptionTouched && !isDescriptionValid(description);
  const showWebsiteUrlError = isWebsiteUrlTouched && !isWebsiteUrlValid(websiteUrl);

  const areEnvironmentsValid = environments.every(
    ({ id, name }) =>
      getEnvironmentNameError(name, environments.filter((other) => other.id !== id).map((other) => other.name)) ===
      undefined,
  );

  // A typed environment that was not added yet would be lost too.
  const hasChanges =
    newEnvironmentName.trim() !== '' ||
    name !== project.name ||
    description !== project.description ||
    websiteUrl !== (project.websiteUrl ?? '') ||
    JSON.stringify(environments) !== JSON.stringify(project.environments);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;
    setIsNameTouched(true);
    setIsDescriptionTouched(true);
    setIsWebsiteUrlTouched(true);

    const isValid = !nameTaken && !nameTooShort && isDescriptionValid(description) && isWebsiteUrlValid(websiteUrl) && areEnvironmentsValid;
    if (!isValid) {
      const form = event.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }

    const saved: Project = {
      ...project,
      name: name.trim(),
      description: description.trim(),
      websiteUrl: websiteUrl.trim() || undefined,
      environments: environments.map((environment) => ({ ...environment, name: environment.name.trim() })),
    };
    setIsSaving(true);
    const stored = await onSave(saved);
    setIsSaving(false);
    // The form stays as it is when saving failed. A name typed for a new environment is not part of the project, so it is kept.
    if (!stored) return;
    setName(stored.name);
    setDescription(stored.description);
    setWebsiteUrl(stored.websiteUrl ?? '');
    setEnvironments(stored.environments);
  };

  return {
    name, description, websiteUrl, environments, newEnvironmentName,
    setNewEnvironmentName,
    setName, setDescription, setWebsiteUrl, setEnvironments,
    touchName: () => setIsNameTouched(true),
    touchDescription: () => setIsDescriptionTouched(true),
    touchWebsiteUrl: () => setIsWebsiteUrlTouched(true),
    hasChanges,
    isSaving,
    nameTaken, showNameError, showDescriptionError, showWebsiteUrlError,
    handleSubmit,
  };
};

export default useProjectSettingsForm;
