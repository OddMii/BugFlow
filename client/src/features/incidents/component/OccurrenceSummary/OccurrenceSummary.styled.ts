import styled from 'styled-components';
import { Stats } from '../IncidentStats/IncidentStats.styled';

export const Summary = styled(Stats)`
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 0 0 16px;

  @media (max-width: 600px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;
