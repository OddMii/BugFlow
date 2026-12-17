import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  justify-content: flex-end;
  background: rgba(15, 23, 42, 0.35);
  translate: transform 0.3s ease-in-out;
`;

export const Drawer = styled.aside`
  display: flex;
  flex-direction: column;
  width: min(440px, 100%);
  height: 100%;
  box-sizing: border-box;
  overflow-y: auto;
  padding-bottom: 24px;
  background: white;
  box-shadow: -4px 0 16px rgba(0, 0, 0, 0.2);
  text-align: left;
`;

export const DrawerHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  padding: 24px;
  border-bottom: 1px solid ${theme.border};

  h2 {
    margin: 0;
    color: ${theme.TextPrimary};
    font-size: 20px;
  }

  p {
    margin: 8px 0 0;
    color: ${theme.TextSecondary};
    font-size: 14px;
  }
`;

export const CloseButton = styled.button`
  border: none;
  background: none;
  color: ${theme.TextSecondary};
  font-size: 24px;
  line-height: 1;
  cursor: pointer;
`;

export const Field = styled.div`
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: 6px;
  padding: 24px 24px 0;

  label,
  .field-label {
    color: ${theme.TextPrimary};
    font-size: 14px;
    font-weight: 600;
  }

  input,
  textarea {
    padding: 10px 12px;
    border: 1px solid ${theme.border};
    border-radius: 6px;
    font: inherit;
    resize: vertical;
    font-size: 14px;
  }

  input:focus,
  textarea:focus {
    outline: 2px solid ${theme.primary};
    outline-offset: 1px;
  }

  input[aria-invalid='true'],
  textarea[aria-invalid='true'] {
    border-color: #dc2626;
  }
`;

export const TagBox = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 6px;
  border: 1px solid ${theme.border};
  border-radius: 6px;

  &:focus-within {
    outline: 2px solid ${theme.primary};
    outline-offset: 1px;
  }

  &[data-invalid='true'] {
    border-color: #dc2626;
  }

  && input {
    flex: 1;
    min-width: 120px;
    padding: 4px 6px;
    border: none;
    outline: none;
  }
`;

export const SelectedTag = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 6px;
  background: ${theme.primary};
  color: white;
  font-size: 14px;
  max-width: 100%;

  button {
    flex-shrink: 0;
    padding: 0;
    border: none;
    background: none;
    color: inherit;
    font-size: 16px;
    line-height: 1;
    cursor: pointer;
  }
`;

export const SelectedTagLabel = styled.span`
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const TagOptions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

export const TagOption = styled.button`
  padding: 4px 10px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: #f1f5f9;
  color: #475569;
  font: inherit;
  font-size: 14px;
  cursor: pointer;

  &[aria-pressed='true'] {
    border-color: ${theme.primary};
    background: ${theme.primary};
    color: white;
  }
`;

export const IconOption = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 8px;
  background: none;
  cursor: pointer;

  img {
    margin: 0;
  }

  &[aria-pressed='true'] {
    border-color: ${theme.PrimaryDark};
    background: ${theme.PrimaryLight};
  }
`;

export const Form = styled.form`
  display: flex;
  flex: 1 0 auto;
  flex-direction: column;
`;

export const SubmitButton = styled.button`
  align-self: flex-start;
  margin: 0 24px;
  padding: 10px 14px;
  border: none;
  border-radius: 8px;
  background: ${theme.primary};
  color: white;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
`;

export const FormActions = styled.div`
  display: flex;
  margin-top: auto;
  padding-top: 24px;
`;

export const ErrorMessage = styled.span`
  color: #dc2626;
  font-size: 13px;
`;
