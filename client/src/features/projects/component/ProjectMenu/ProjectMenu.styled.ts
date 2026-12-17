import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const MenuArea = styled.div`
    position: relative;
    flex-shrink: 0;
    margin-left: auto;
`;

export const MenuButton = styled.button`
    padding: 4px 10px;
    border: none;
    border-radius: 6px;
    background: none;
    color: ${theme.TextSecondary};
    font-size: 20px;
    line-height: 1;
    cursor: pointer;

    &:hover,
    &[aria-expanded='true'] {
        background: ${theme.background};
    }
`;

export const Menu = styled.div`
    position: absolute;
    top: 100%;
    right: 0;
    z-index: 11;
    display: flex;
    flex-direction: column;
    padding: 4px;
    background: white;
    border: 1px solid ${theme.border};
    border-radius: 8px;
    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.2);
    white-space: nowrap;
`;

export const MenuItem = styled.button`
    padding: 8px 12px;
    border: none;
    border-radius: 6px;
    background: none;
    color: ${theme.TextPrimary};
    font: inherit;
    font-size: 14px;
    text-align: left;
    cursor: pointer;

    &:hover {
        background: ${theme.background};
    }

    &[data-danger='true'] {
        color: ${theme.danger};
    }
`;
