import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Card = styled.section`
  margin-bottom: 12px;
  padding: 12px;
  border: 1px solid ${theme.border};
  border-radius: 10px;
  background: white;
`;

export const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;

  h3 {
    margin: 0;
    color: ${theme.TextPrimary};
    font-size: 14px;
  }
`;

// Sits at the right end, next to the Copy button.
export const Badge = styled.span`
  margin-left: auto;
  color: ${theme.TextSecondary};
  font-size: 12px;
`;

export const Code = styled.pre`
  margin: 0;
  padding: 10px 12px;
  max-height: 60vh;
  overflow: auto;
  border-radius: 8px;
  background: ${theme.footer};
  color: ${theme.codeText};
  font-family: Consolas, 'Courier New', monospace;
  font-size: 12px;
  line-height: 1.8;
  counter-reset: line;

  code {
    display: block;
    font-family: inherit;
  }
`;

export const Line = styled.span`
  display: block;
  counter-increment: line;

  &::before {
    display: inline-block;
    min-width: 3ch;
    margin-right: 12px;
    color: ${theme.codeMuted};
    content: counter(line);
    user-select: none;
  }

  &:first-child {
    color: ${theme.codeError};
  }
`;

export const Toggle = styled.button`
  display: block;
  margin: 10px auto 0;
  padding: 0;
  border: none;
  background: none;
  color: ${theme.TextPrimary};
  font: inherit;
  font-size: 13px;
  cursor: pointer;
`;

export const Empty = styled.p`
  margin: 0;
  padding: 12px 0;
  color: ${theme.TextSecondary};
  font-size: 13px;
  text-align: center;
`;
