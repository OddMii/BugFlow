import styled from 'styled-components';
import { theme } from '../../../../styles/theme';
import { SEVERITY_BACKGROUNDS, SEVERITY_COLORS } from '../IncidentList/IncidentList.styled';
import type { BugSeverity } from '../../types/bugReport.types';

export const Form = styled.form`
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: 20px;
  padding: 24px 24px 0;
`;

export const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;

  label {
    color: ${theme.TextPrimary};
    font-size: 14px;
    font-weight: 600;
  }

  input,
  textarea,
  select {
    box-sizing: border-box;
    width: 100%;
    padding: 10px 12px;
    border: 1px solid ${theme.border};
    border-radius: 6px;
    background: white;
    font: inherit;
    font-size: 14px;
  }

  textarea {
    resize: vertical;
  }

  input:focus,
  textarea:focus,
  select:focus {
    outline: 2px solid ${theme.primary};
    outline-offset: 1px;
  }

  input[aria-invalid='true'],
  textarea[aria-invalid='true'] {
    border-color: ${theme.danger};
  }
`;

export const FieldRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
`;

export const ErrorMessage = styled.span`
  color: ${theme.danger};
  font-size: 13px;
`;

export const SectionTitle = styled.h3`
  margin: 0;
  padding-top: 20px;
  border-top: 1px solid ${theme.border};
  color: ${theme.TextPrimary};
  font-size: 16px;
`;

export const SubmitButton = styled.button`
  padding: 12px 14px;
  border: none;
  border-radius: 8px;
  background: ${theme.primary};
  color: white;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
`;

export const SeveritySelect = styled.select<{ $severity: BugSeverity }>`
  && {
    background: ${({ $severity }: { $severity: BugSeverity }) => SEVERITY_BACKGROUNDS[$severity]};
    color: ${({ $severity }: { $severity: BugSeverity }) => SEVERITY_COLORS[$severity]};
  }
`;

export const SeverityOption = styled.option<{ $severity: BugSeverity }>`
  background: ${({ $severity }: { $severity: BugSeverity }) => SEVERITY_BACKGROUNDS[$severity]};
  color: ${({ $severity }: { $severity: BugSeverity }) => SEVERITY_COLORS[$severity]};
`;
