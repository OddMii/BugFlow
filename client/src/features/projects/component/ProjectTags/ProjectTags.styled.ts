import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const TagsArea = styled.div`
    position: relative;
    margin-top: auto;
    padding-top: 12px;
`;

export const TagList = styled.ul`
    display: flex;
    gap: 6px;
    margin: 0;
    padding: 0;
    overflow: hidden;
    list-style: none;
`;

export const Tag = styled.li`
    flex-shrink: 0;
    padding: 4px 8px;
    border-radius: 6px;
    background: #F1F5F9;
    color: #475569;
    font-size: 14px;
    white-space: nowrap;
`;

export const MoreButton = styled.button`
    display: block;
    padding: 4px 8px;
    border: 1px solid ${theme.border};
    border-radius: 6px;
    background: white;
    color: #475569;
    font: inherit;
    font-size: 14px;
    white-space: nowrap;
    cursor: pointer;

    &[aria-expanded='true'] {
        border-color: ${theme.primary};
        background: ${theme.primary};
        color: white;
    }
`;

export const HiddenTagsCard = styled.ul<{ $top: number; $left: number; $ready: boolean }>`
    position: fixed;
    top: ${({ $top }) => $top}px;
    left: ${({ $left }) => $left}px;
    visibility: ${({ $ready }) => ($ready ? 'visible' : 'hidden')};
    z-index: 10;
    box-sizing: border-box;
    width: max-content;
    max-width: 260px;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    max-height: 160px;
    margin: 0;
    padding: 10px;
    overflow-y: auto;
    background: white;
    border: 1px solid ${theme.border};
    border-radius: 8px;
    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.2);
    list-style: none;

    li {
        max-width: 90%;
        overflow: hidden;
        text-overflow: ellipsis;
    }
`;

export const Measure = styled.div`
    position: absolute;
    width: 0;
    height: 0;
    overflow: hidden;
    visibility: hidden;

    div {
        display: flex;
        width: max-content;
    }
`;
