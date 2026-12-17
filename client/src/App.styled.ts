import styled from 'styled-components';
import { theme } from './styles/theme';

export const AppContainer = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: ${theme.background};
  padding: 20px;
`;
