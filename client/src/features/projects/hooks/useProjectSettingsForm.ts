import { useState, type SubmitEvent } from 'react';
import type { Project } from '../../../pages/types/project.types';
import { isNameTaken, isNameTooShort, isDescriptionValid, isWebsiteUrlValid } from '../utils/projectValidation';
import { getEnvironmentNameError } from '../utils/getEnvironmentNameError';

const useProjectSettingsForm = (
  project: Project,
  existingNames: Project['name'][],
  onSave: (project: Project) => void,
) => {
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);
  const [websiteUrl, setWebsiteUrl] = useState(project.websiteUrl ?? '');
  const [environments, setEnvironments] = useState(project.environments);
  const [newEnvironmentName, setNewEnvironmentName] = useState('');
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

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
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
      updatedAt: new Date().toISOString(),
    };
    setName(saved.name);
    setDescription(saved.description);
    setWebsiteUrl(saved.websiteUrl ?? '');
    setEnvironments(saved.environments);
    onSave(saved);
  };

  return {
    name, description, websiteUrl, environments, newEnvironmentName,
    setNewEnvironmentName,
    setName, setDescription, setWebsiteUrl, setEnvironments,
    touchName: () => setIsNameTouched(true),
    touchDescription: () => setIsDescriptionTouched(true),
    touchWebsiteUrl: () => setIsWebsiteUrlTouched(true),
    hasChanges,
    nameTaken, showNameError, showDescriptionError, showWebsiteUrlError,
    handleSubmit,
  };
};

export default useProjectSettingsForm;
