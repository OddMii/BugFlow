import styled from 'styled-components';
import { theme } from '../../../../styles/theme';
import { Stats } from '../IncidentStats/IncidentStats.styled';

export const Summary = styled(Stats)`
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 0 0 16px;

  @media (max-width: 600px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Detail = styled.dd`
  margin: 8px 0 0;
  color: ${theme.TextSecondary};
  font-size: 14px;
`;
