import styled from 'styled-components';
import { Link } from 'react-router-dom';
import { theme } from '../../styles/theme';

export const HeaderContainer = styled.header`
  width: 100%;
  height: 64px;
  background-color: white;
  box-shadow: 0px 1px 5px rgba(0, 0, 0, 0.25);
`;

export const HeaderContent = styled.div`
    display: flex;
    color: ${theme.PrimaryDark};
    font-size: 24px;
    font-weight: bold;

    p {
        margin-top: 12px;
    }

    img {
        margin-top: 7px;
        width: 70px;
        height: 50px;
    }
`;

export const LogoLink = styled(Link)`
    display: flex;
    color: inherit;
    text-decoration: none;
`;
