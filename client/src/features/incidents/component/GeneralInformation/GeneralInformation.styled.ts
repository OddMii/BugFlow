import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Card = styled.section`
  padding: 16px 12px;
  border: 1px solid ${theme.border};
  border-radius: 10px;
  background: white;
  overflow-wrap: anywhere;

  h3 {
    margin: 0;
    padding-bottom: 16px;
    border-bottom: 1px solid ${theme.border};
    color: ${theme.TextPrimary};
    font-size: 14px;
  }
`;

export const Facts = styled.dl`
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 16px 0 0;
  font-size: 13px;

  dt {
    margin-bottom: 4px;
    color: ${theme.TextSecondary};
  }

  dd {
    margin: 0;
    color: ${theme.TextPrimary};
    font-weight: 600;
  }
`;
