import styled from 'styled-components';
import { Stats } from '../IncidentStats/IncidentStats.styled';
import { theme } from '../../../../styles/theme';

export const Summary = styled(Stats)`
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 0 0 16px;

  @media (max-width: 600px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Note = styled.dd`
  margin: 4px 0 0;
  color: ${theme.TextSecondary};
  font-size: 13px;
`;
