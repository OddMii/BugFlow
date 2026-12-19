import { useState } from 'react';
import type { BugCategory, BugSeverity } from '../types/bugReport.types';
import { isDescriptionValid, isTitleValid } from '../utils/bugReportValidation';

export const useBugReportForm = () => {
  const [title, setTitle] = useState('');
  const [isTitleTouched, setIsTitleTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [isDescriptionTouched, setIsDescriptionTouched] = useState(false);
  const [category, setCategory] = useState<BugCategory>('Functional');
  const [severity, setSeverity] = useState<BugSeverity>('Medium');

  return {
    title,
    setTitle,
    touchTitle: () => setIsTitleTouched(true),
    showTitleError: isTitleTouched && !isTitleValid(title),
    description,
    setDescription,
    touchDescription: () => setIsDescriptionTouched(true),
    showDescriptionError: isDescriptionTouched && !isDescriptionValid(description),
    category,
    setCategory,
    severity,
    setSeverity,
  };
};
