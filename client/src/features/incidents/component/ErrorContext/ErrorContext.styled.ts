import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Card = styled.section`
  margin-bottom: 12px;
  padding: 16px 12px;
  border: 1px solid ${theme.border};
  border-radius: 10px;
  background: white;
  overflow-wrap: anywhere;
`;

export const Header = styled.div<{ $divided: boolean }>`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding-bottom: ${({ $divided }) => ($divided ? '16px' : 0)};
  border-bottom: ${({ $divided }) => ($divided ? `1px solid ${theme.border}` : 'none')};

  h3 {
    margin: 0;
    color: ${theme.TextPrimary};
    font-size: 14px;
  }
`;

export const Badge = styled.span`
  color: ${theme.TextSecondary};
  font-size: 12px;
`;

export const Empty = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 20px 0 8px;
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
