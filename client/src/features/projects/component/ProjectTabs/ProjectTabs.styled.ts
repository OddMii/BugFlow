import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Nav = styled.nav`
    margin-bottom: 16px;
`;

export const List = styled.ul`
    display: flex;
    gap: 16px;
    margin: 0;
    padding: 0;
    list-style: none;

    a {
        display: block;
        padding-bottom: 4px;
        border-bottom: 2px solid transparent;
        color: ${theme.TextSecondary};
        font-size: 14px;
        text-decoration: none;
    }

    a[aria-current='page'] {
        border-bottom-color: ${theme.primary};
        color: ${theme.primary};
        font-weight: bold;
    }
`;
