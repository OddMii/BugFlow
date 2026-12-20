import styled from 'styled-components';
import { theme } from '../../../../styles/theme';
import type { IncidentStatus } from '../../types/incident.types';

export const Badge = styled.span<{ $status: IncidentStatus }>`
  padding: 3px 8px;
  border: 1px solid ${({ $status }: { $status: IncidentStatus }) => `${theme.status[$status].text}66`};
  border-radius: 6px;
  background: ${({ $status }: { $status: IncidentStatus }) => theme.status[$status].background};
  color: ${({ $status }: { $status: IncidentStatus }) => theme.status[$status].text};
  font-size: 13px;
  font-weight: 600;
  text-transform: capitalize;
`;
