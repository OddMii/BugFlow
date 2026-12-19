import styled from 'styled-components';
import { theme } from '../../styles/theme';

export const Page = styled.main`
  text-align: left;
`;

export const BackLink = styled.p`
  margin: 0;
  font-size: 14px;

  a {
    color: ${theme.primary};
    text-decoration: none;
  }

  a:hover {
    text-decoration: underline;
  }
`;
