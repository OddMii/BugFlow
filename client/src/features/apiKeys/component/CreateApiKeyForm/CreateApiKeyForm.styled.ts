import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-sizing: border-box;
  width: min(420px, 100%);
  padding: 24px;
  background: white;
  border-radius: 10px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.2);
  text-align: left;

  h3 {
    margin: 0;
    color: ${theme.TextPrimary};
    font-size: 18px;
  }

  label {
    color: ${theme.TextPrimary};
    font-size: 14px;
    font-weight: 600;
  }
`;

export const Input = styled.input`
  padding: 10px 12px;
  border: 1px solid ${theme.border};
  border-radius: 8px;
  font: inherit;
  font-size: 14px;

  &[aria-invalid='true'] {
    border-color: ${theme.danger};
  }
`;

export const FieldError = styled.p`
  margin: 0;
  color: ${theme.danger};
  font-size: 13px;
`;

export const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 12px;
`;
