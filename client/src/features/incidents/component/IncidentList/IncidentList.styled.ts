import styled from 'styled-components';
import { theme } from '../../../../styles/theme';
import type { BugSeverity } from '../../types/bugReport.types';

export const List = styled.ul`
  margin: 20px 0 0;
  padding: 0;
  border: 1px solid ${theme.border};
  border-radius: 8px;
  background: white;
  list-style: none;
  text-align: left;
`;

export const Item = styled.li`
  position: relative;

  &:first-child > a {
    border-radius: 7px 7px 0 0;
  }

  &:last-child > a:last-of-type {
    border-radius: 0 0 7px 7px;
  }

  &:only-child > a {
    border-radius: 7px;
  }

  & + & {
    border-top: 1px solid ${theme.border};
  }

  > a {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 16px 14px 32px;
    color: inherit;
    text-decoration: none;
  }

  > a:hover {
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

export const Heading = styled.span`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: 10px;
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

export const StatusSlot = styled.span`
  margin-right: 40px;
`;

export const Severity = styled.span<{ $severity: BugSeverity }>`
  color: ${({ $severity }: { $severity: BugSeverity }) => theme.severity[$severity].text};
  font-size: 13px;
  font-weight: 600;
`;

export const Time = styled.span`
  color: ${theme.TextSecondary};
  font-size: 13px;
`;

export const ResolveArea = styled.div`
  padding: 0 16px 16px 32px;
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
