import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Header = styled.header`
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 16px 0;
`;

export const IconTile = styled.div`
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    border: 2px solid ${theme.PrimaryDark};
    border-radius: 10px;
    background: ${theme.PrimaryLight};

    img {
        margin: 0;
    }
`;

export const Name = styled.h1`
    margin: 0;
    min-width: 0;
    overflow-wrap: anywhere;
    color: ${theme.PrimaryDark};
    font-size: 24px;
`;
