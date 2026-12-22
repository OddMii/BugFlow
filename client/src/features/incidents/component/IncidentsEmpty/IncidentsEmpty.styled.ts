import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Box = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin-top: 20px;
  padding: 40px 16px;
  border: 1px solid ${theme.border};
  border-radius: 12px;
  background: white;
`;

export const Title = styled.h3`
  margin: 0;
  font-size: 18px;
  color: ${theme.TextPrimary};
`;

export const Hint = styled.p`
  margin: 0 0 8px;
  font-size: 14px;
  color: ${theme.TextSecondary};
`;

export const ClearButton = styled.button`
  padding: 8px 16px;
  border: 1px solid ${theme.border};
  border-radius: 999px;
  background: white;
  color: ${theme.TextPrimary};
  font: inherit;
  font-size: 14px;
  cursor: pointer;
`;
