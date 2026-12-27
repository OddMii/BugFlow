import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Box = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 24px 0 12px;
  text-align: center;

  svg {
    width: 24px;
    height: 24px;
    color: ${theme.TextSecondary};
  }

  strong {
    color: ${theme.TextPrimary};
    font-size: 14px;
  }

  p {
    margin: 0;
    color: ${theme.TextSecondary};
    font-size: 13px;
  }
`;
