import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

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

export const LabelRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
`;

export const CharacterCount = styled.span`
  color: ${theme.TextSecondary};
  font-size: 13px;
  text-align: right;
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
