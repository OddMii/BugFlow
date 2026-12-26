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
    display: flex;
    gap: 8px;
    margin: 0;
    color: ${theme.TextPrimary};
    font-size: 14px;

    span {
      color: ${theme.primary};
    }
  }
`;

export const Badge = styled.span`
  color: ${theme.TextSecondary};
  font-size: 12px;
`;

export const Facts = styled.dl`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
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

  @media (max-width: 480px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Wide = styled.div`
  grid-column: 1 / -1;
`;

export const Method = styled.span`
  margin-right: 8px;
  padding: 2px 4px;
  border-radius: 4px;
  background: ${theme.status.resolved.background};
  color: ${theme.success};
  font-size: 11px;
`;

type Kind = keyof typeof theme.statusCode;

export const StatusCode = styled.span<{ $kind?: Kind }>`
  display: inline-block;
  padding: 2px 6px;
  border-radius: 4px;
  background: ${({ $kind }) => ($kind ? theme.statusCode[$kind as Kind].background : theme.background)};
  color: ${({ $kind }) => ($kind ? theme.statusCode[$kind as Kind].text : theme.TextPrimary)};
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
