import styled from 'styled-components';
import { theme } from '../../../../styles/theme';
import type { BugSeverity } from '../../types/bugReport.types';
import type { IncidentSource, IncidentStatus } from '../../types/incident.types';

export const Item = styled.li`
  position: relative;
  border: 1px solid ${theme.border};
  border-radius: 8px;
  background: white;

  > a {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 14px 16px;
    border-radius: 7px;
    color: inherit;
    text-decoration: none;
    overflow-wrap: anywhere;
  }

  > a:hover {
    background: ${theme.background};
  }
`;

export const Row = styled.span`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
`;

// Leaves room for the menu button in the top corner.
export const TopRow = styled(Row)`
  padding-right: 40px;
`;

export const Code = styled.span`
  color: ${theme.TextSecondary};
  font-size: 13px;
`;

export const SourceTag = styled.span<{ $source: IncidentSource }>`
  padding: 2px 8px;
  border-radius: 6px;
  background: ${({ $source }: { $source: IncidentSource }) => theme.source[$source].background};
  color: ${({ $source }: { $source: IncidentSource }) => theme.source[$source].text};
  font-size: 12px;
  font-weight: 600;
`;

export const Status = styled.span<{ $status: IncidentStatus }>`
  margin-left: auto;
  color: ${({ $status }: { $status: IncidentStatus }) => theme.status[$status].text};
  font-size: 13px;
  font-weight: 600;
  text-transform: capitalize;
`;

export const Name = styled.span`
  color: ${theme.TextPrimary};
  font-size: 15px;
  font-weight: 600;
`;

export const Meta = styled.span`
  color: ${theme.TextSecondary};
  font-size: 13px;
`;

export const Severity = styled.span<{ $severity: BugSeverity }>`
  color: ${({ $severity }: { $severity: BugSeverity }) => theme.severity[$severity].text};
  font-size: 13px;
  font-weight: 600;
`;

export const Occurrences = styled.span`
  padding-left: 12px;
  border-left: 1px solid ${theme.border};
  color: ${theme.source.automatic.text};
  font-size: 13px;
  font-weight: 600;
`;

export const Time = styled.span`
  margin-left: auto;
  color: ${theme.TextSecondary};
  font-size: 13px;
`;
