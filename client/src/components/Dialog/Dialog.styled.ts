import styled from 'styled-components';
import { theme } from '../../styles/theme';

export const Overlay = styled.div`
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: rgba(15, 23, 42, 0.35);
`;

export const Box = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    box-sizing: border-box;
    width: min(380px, 100%);
    padding: 24px;
    background: white;
    border-radius: 10px;
    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.2);
    text-align: center;
`;

export const Icon = styled.img`
    width: 40px;
    height: 40px;
`;

export const Message = styled.p`
    margin: 0;
    max-width: 100%;
    color: ${theme.TextPrimary};
    font-size: 16px;
    overflow-wrap: anywhere;
`;

export const Actions = styled.div`
    display: flex;
    gap: 12px;
`;

export const Button = styled.button`
    padding: 10px 18px;
    border: 1px solid ${theme.border};
    border-radius: 8px;
    background: white;
    color: ${theme.TextPrimary};
    font: inherit;
    font-size: 14px;
    cursor: pointer;

    &:disabled {
        opacity: 0.7;
        cursor: not-allowed;
    }

    &[data-danger='true'] {
        border-color: ${theme.danger};
        background: ${theme.danger};
        color: white;
    }

    &[data-confirm='true'] {
        border-color: ${theme.confirm};
        background: ${theme.confirm};
        color: white;
    }
`;
