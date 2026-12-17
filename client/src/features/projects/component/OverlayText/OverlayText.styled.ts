import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const HoverArea = styled.div`
    position: relative;
    min-width: 0;
`;

export const HoverCard = styled.div`
    position: absolute;
    top: 100%;
    left: 0;
    z-index: 10;
    box-sizing: border-box;
    width: max-content;
    min-width: 100%;
    max-width: 260px;
    max-height: 200px;
    overflow-y: auto;
    padding: 10px 12px;
    background: white;
    border: 1px solid ${theme.border};
    border-radius: 8px;
    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.2);
    color: ${theme.TextPrimary};
    font-size: 13px;
    line-height: 1.5;
    overflow-wrap: anywhere;
`;
