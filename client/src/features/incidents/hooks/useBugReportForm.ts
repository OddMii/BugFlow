import { useState } from 'react';
import type { BugCategory, BugSeverity } from '../types/bugReport.types';
import type { Incident } from '../types/incident.types';
import type { Environment } from '../../../types/environment.types';
import type { IncidentDraft } from '../utils/createIncident';
import { isAffectedUrlValid, isDescriptionValid, isTitleValid } from '../utils/bugReportValidation';

export const useBugReportForm = (environments: Environment[], incident?: Incident) => {
  const [title, setTitle] = useState(incident?.title ?? '');
  const [isTitleTouched, setIsTitleTouched] = useState(false);
  const [description, setDescription] = useState(incident?.description ?? '');
  const [isDescriptionTouched, setIsDescriptionTouched] = useState(false);
  const [category, setCategory] = useState<BugCategory>(incident?.category ?? 'Functional');
  const [severity, setSeverity] = useState<BugSeverity>(incident?.severity ?? 'Medium');
  const isKnownEnvironment = (id: Incident['environmentId']) => environments.some((environment) => environment.id === id);
  const [environmentId, setEnvironmentId] = useState<Incident['environmentId']>(() => {
    if (!incident) return environments[0]?.id ?? null;
    return isKnownEnvironment(incident.environmentId) ? incident.environmentId : null;
  });
  const [steps, setSteps] = useState(incident?.stepsToReproduce ?? '');
  const [expectedBehavior, setExpectedBehavior] = useState(incident?.expectedBehavior ?? '');
  const [actualBehavior, setActualBehavior] = useState(incident?.actualBehavior ?? '');
  const [affectedUrl, setAffectedUrl] = useState(incident?.affectedUrl ?? '');
  const [isAffectedUrlTouched, setIsAffectedUrlTouched] = useState(false);

  const submit = (): IncidentDraft | null => {
    setIsTitleTouched(true);
    setIsDescriptionTouched(true);
    setIsAffectedUrlTouched(true);
    if (!isTitleValid(title) || !isDescriptionValid(description) || !isAffectedUrlValid(affectedUrl)) return null;

    return {
      title,
      description,
      category,
      severity,
      environmentId: isKnownEnvironment(environmentId) ? environmentId : null,
      stepsToReproduce: steps,
      expectedBehavior,
      actualBehavior,
      affectedUrl,
    };
  };

  return {
    submit,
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
