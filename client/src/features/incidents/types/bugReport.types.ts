import type { CATEGORY_OPTIONS, SEVERITY_OPTIONS } from '../constants/bugReportOptions';

export type BugCategory = (typeof CATEGORY_OPTIONS)[number];
export type BugSeverity = (typeof SEVERITY_OPTIONS)[number];
