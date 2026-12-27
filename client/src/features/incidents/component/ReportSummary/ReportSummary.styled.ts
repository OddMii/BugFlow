import styled from 'styled-components';
import { Stats } from '../IncidentStats/IncidentStats.styled';

export const Summary = styled(Stats)`
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin: 0 0 16px;
`;
