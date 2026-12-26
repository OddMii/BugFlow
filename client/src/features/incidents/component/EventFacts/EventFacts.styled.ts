import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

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
