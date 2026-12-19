import { useState } from 'react';
import type { BugCategory, BugSeverity } from '../types/bugReport.types';
import type { Incident } from '../types/incident.types';
import type { Environment } from '../../../types/environment.types';
import { isAffectedUrlValid, isDescriptionValid, isTitleValid } from '../utils/bugReportValidation';

export const useBugReportForm = (environments: Environment[]) => {
  const [title, setTitle] = useState('');
  const [isTitleTouched, setIsTitleTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [isDescriptionTouched, setIsDescriptionTouched] = useState(false);
  const [category, setCategory] = useState<BugCategory>('Functional');
  const [severity, setSeverity] = useState<BugSeverity>('Medium');
  const [environmentId, setEnvironmentId] = useState<Incident['environmentId']>(environments[0]?.id ?? null);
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
    environmentId,
    setEnvironmentId,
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
