import { useState } from 'react';
import type { BugCategory, BugEnvironment, BugSeverity } from '../types/bugReport.types';
import { isAffectedUrlValid, isDescriptionValid, isTitleValid } from '../utils/bugReportValidation';

export const useBugReportForm = () => {
  const [title, setTitle] = useState('');
  const [isTitleTouched, setIsTitleTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [isDescriptionTouched, setIsDescriptionTouched] = useState(false);
  const [category, setCategory] = useState<BugCategory>('Functional');
  const [severity, setSeverity] = useState<BugSeverity>('Medium');
  const [environment, setEnvironment] = useState<BugEnvironment>('Development');
  const [customEnvironment, setCustomEnvironment] = useState('');
  const [steps, setSteps] = useState('');
  const [expectedBehavior, setExpectedBehavior] = useState('');
  const [actualBehavior, setActualBehavior] = useState('');
  const [affectedUrl, setAffectedUrl] = useState('');
  const [isAffectedUrlTouched, setIsAffectedUrlTouched] = useState(false);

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
    // A typed name replaces the preset, so no radio stays selected next to it.
    selectedEnvironment: customEnvironment.trim() === '' ? environment : undefined,
    selectEnvironment: (option: BugEnvironment) => {
      setEnvironment(option);
      setCustomEnvironment('');
    },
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
    touchAffectedUrl: () => setIsAffectedUrlTouched(true),
    showAffectedUrlError: isAffectedUrlTouched && !isAffectedUrlValid(affectedUrl),
  };
};
