import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Nav = styled.nav`
    font-size: 13px;
`;

export const List = styled.ol`
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
    color: ${theme.TextSecondary};

    a {
        color: ${theme.TextPrimary};
        text-decoration: none;
    }

    a:hover {
        text-decoration: underline;
    }

    [aria-current='page'] {
        color: ${theme.TextSecondary};
    }
`;
