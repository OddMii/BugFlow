import styled from 'styled-components';
import { theme } from '../../../../styles/theme';
import type { BugSeverity } from '../../types/bugReport.types';

export const SEVERITY_COLORS: Record<BugSeverity, string> = {
  Low: '#64748B',
  Medium: '#B45309',
  High: '#DC2626',
  Critical: '#991B1B',
};

export const SEVERITY_BACKGROUNDS: Record<BugSeverity, string> = {
  Low: '#F1F5F9',
  Medium: '#FEF3C7',
  High: '#FEE2E2',
  Critical: '#FECACA',
};

export const List = styled.ul`
  margin: 20px 0 0;
  padding: 0;
  overflow: hidden;
  border: 1px solid ${theme.border};
  border-radius: 8px;
  background: white;
  list-style: none;
  text-align: left;
`;

export const Item = styled.li`
  & + & {
    border-top: 1px solid ${theme.border};
  }

  a {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 16px 14px 32px;
    color: inherit;
    text-decoration: none;
  }

  a:hover {
    background: ${theme.background};
  }
`;

export const Main = styled.span`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  overflow-wrap: anywhere;
`;

export const Code = styled.span`
  color: ${theme.TextSecondary};
  font-size: 13px;
`;

export const Name = styled.span`
  color: ${theme.TextPrimary};
  font-size: 14px;
  font-weight: 600;
`;

export const Meta = styled.span`
  color: ${theme.TextSecondary};
  font-size: 13px;
`;

export const Aside = styled.span`
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  align-items: flex-end;
  gap: 8px;
`;

export const SeverityRow = styled.span`
  display: flex;
  align-items: center;
  gap: 10px;
`;

export const Severity = styled.span<{ $severity: BugSeverity }>`
  padding: 3px 8px;
  border: 1px solid ${({ $severity }: { $severity: BugSeverity }) => `${SEVERITY_COLORS[$severity]}66`};
  border-radius: 6px;
  background: ${({ $severity }: { $severity: BugSeverity }) => SEVERITY_BACKGROUNDS[$severity]};
  color: ${({ $severity }: { $severity: BugSeverity }) => SEVERITY_COLORS[$severity]};
  font-size: 13px;
  font-weight: 600;
`;

export const Chevron = styled.span`
  color: ${theme.tag};
  font-size: 22px;
  line-height: 1;
`;

export const Time = styled.span`
  color: ${theme.TextSecondary};
  font-size: 13px;
`;

export const Count = styled.p`
  margin: 12px 0 0;
  color: ${theme.TextSecondary};
  font-size: 14px;
  text-align: left;
`;

export const Empty = styled.p`
  margin: 20px 0 0;
  color: ${theme.TextSecondary};
  font-size: 14px;
  text-align: left;
`;
