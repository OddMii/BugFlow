import styled from 'styled-components';
import { theme } from '../../../../styles/theme';
import type { IncidentStatus } from '../../types/incident.types';

export const Stats = styled.dl`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin: 20px 0 0;
  text-align: left;

  @media (max-width: 600px) {
    grid-template-columns: repeat(2, 1fr);
  }
`;

export const Card = styled.div`
  padding: 12px 16px;
  border: 1px solid ${theme.border};
  border-radius: 8px;
  background: white;
`;

export const Label = styled.dt`
  color: ${theme.TextSecondary};
  font-size: 14px;
`;

export const Value = styled.dd<{ $status?: IncidentStatus }>`
  margin: 8px 0 0;
  color: ${({ $status }: { $status?: IncidentStatus }) => ($status ? theme.status[$status].text : theme.TextPrimary)};
  font-size: 22px;
  font-weight: 700;
`;
