import type { Project } from '../../../pages/types/project.types';
import { isValidUrl } from '../../../utils/isValidUrl';

export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 50;
export const DESCRIPTION_MIN_LENGTH = 2;
export const DESCRIPTION_MAX_LENGTH = 200;

export { isValidUrl };

export const isNameTooShort = (name: Project['name']) => name.trim().length < NAME_MIN_LENGTH;

export const isNameTaken = (name: Project['name'], existingNames: Project['name'][]) => {
  const normalized = name.trim().toLowerCase();
  return existingNames.some((existing) => existing.trim().toLowerCase() === normalized);
};

export const isDescriptionValid = (description: Project['description']) =>
  description.trim().length >= DESCRIPTION_MIN_LENGTH;

export const isWebsiteUrlValid = (url: string) => url.trim() === '' || isValidUrl(url.trim());
