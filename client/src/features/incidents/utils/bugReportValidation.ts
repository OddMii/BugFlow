import { isValidUrl } from '../../../utils/isValidUrl';

export const TITLE_MIN_LENGTH = 2;
export const TITLE_MAX_LENGTH = 120;
export const DESCRIPTION_MIN_LENGTH = 2;
export const DESCRIPTION_MAX_LENGTH = 2000;
export const STEPS_MAX_LENGTH = 2000;
export const BEHAVIOR_MAX_LENGTH = 1000;
export const RESOLUTION_NOTE_MAX_LENGTH = 1000;

const isLengthBetween = (value: string, min: number, max: number) => {
  const { length } = value.trim();
  return length >= min && length <= max;
};

export const isAffectedUrlValid = (url: string) => url.trim() === '' || isValidUrl(url.trim());

export const isTitleValid = (title: string) => isLengthBetween(title, TITLE_MIN_LENGTH, TITLE_MAX_LENGTH);

export const isDescriptionValid = (description: string) => isLengthBetween(description, DESCRIPTION_MIN_LENGTH, DESCRIPTION_MAX_LENGTH);
