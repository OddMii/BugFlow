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

export const FieldRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
`;

export const ErrorMessage = styled.span`
  color: ${theme.danger};
  font-size: 13px;
`;

export const RadioGroup = styled.fieldset`
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: none;

  legend {
    margin-bottom: 8px;
    padding: 0;
    color: ${theme.TextPrimary};
    font-size: 14px;
    font-weight: 600;
  }
`;

export const RadioOptions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 16px;

  label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 14px;
  }

  input {
    margin: 0;
    accent-color: ${theme.primary};
  }
`;

export const CustomInput = styled.input`
  box-sizing: border-box;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid ${theme.border};
  border-radius: 6px;
  font: inherit;
  font-size: 14px;

  &:focus {
    outline: 2px solid ${theme.primary};
    outline-offset: 1px;
  }
`;

export const SectionTitle = styled.h3`
  margin: 0;
  padding-top: 20px;
  border-top: 1px solid ${theme.border};
  color: ${theme.TextPrimary};
  font-size: 16px;
`;
