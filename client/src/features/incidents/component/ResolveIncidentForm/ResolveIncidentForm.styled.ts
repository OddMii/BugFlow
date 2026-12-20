import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 16px;
  padding: 16px 12px;
  border: 1px solid ${theme.border};
  border-radius: 10px;
  background: white;
`;

export const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  h3 {
    margin: 0;
    color: ${theme.TextPrimary};
    font-size: 16px;
  }
`;

export const CloseButton = styled.button`
  border: none;
  background: none;
  color: ${theme.TextSecondary};
  font-size: 20px;
  cursor: pointer;
`;

export const Question = styled.p`
  margin: 0;
  color: ${theme.TextPrimary};
  font-size: 14px;
`;

export const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
  gap: 12px;
`;

export const Button = styled.button`
  padding: 8px 12px;
  border: 1px solid ${theme.border};
  border-radius: 8px;
  background: white;
  color: ${theme.TextPrimary};
  font: inherit;
  font-size: 14px;
  cursor: pointer;

  &[type='submit'] {
    border-color: ${theme.success};
    background: ${theme.success};
    color: white;
  }
`;
