import { useState, type SubmitEvent } from 'react';
import type { Project } from '../../../pages/types/project.types';
import { isNameTaken, isNameTooShort, isDescriptionValid, isWebsiteUrlValid } from '../utils/projectValidation';

const useProjectSettingsForm = (
  project: Project,
  existingNames: Project['name'][],
  onSave: (project: Project) => void,
) => {
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);
  const [websiteUrl, setWebsiteUrl] = useState(project.websiteUrl ?? '');
  const [isNameTouched, setIsNameTouched] = useState(false);
  const [isDescriptionTouched, setIsDescriptionTouched] = useState(false);
  const [isWebsiteUrlTouched, setIsWebsiteUrlTouched] = useState(false);

  const nameTaken = isNameTaken(name, existingNames);
  const nameTooShort = isNameTooShort(name);
  const showNameError = nameTaken || (isNameTouched && nameTooShort);
  const showDescriptionError = isDescriptionTouched && !isDescriptionValid(description);
  const showWebsiteUrlError = isWebsiteUrlTouched && !isWebsiteUrlValid(websiteUrl);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsNameTouched(true);
    setIsDescriptionTouched(true);
    setIsWebsiteUrlTouched(true);

    const isValid = !nameTaken && !nameTooShort && isDescriptionValid(description) && isWebsiteUrlValid(websiteUrl);
    if (!isValid) {
      const form = event.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }

    onSave({
      ...project,
      name: name.trim(),
      description: description.trim(),
      websiteUrl: websiteUrl.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
  };

  return {
    name, description, websiteUrl,
    setName, setDescription, setWebsiteUrl,
    touchName: () => setIsNameTouched(true),
    touchDescription: () => setIsDescriptionTouched(true),
    touchWebsiteUrl: () => setIsWebsiteUrlTouched(true),
    nameTaken, showNameError, showDescriptionError, showWebsiteUrlError,
    handleSubmit,
  };
};

export default useProjectSettingsForm;
