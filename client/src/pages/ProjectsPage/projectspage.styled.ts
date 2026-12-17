import styled from 'styled-components';
import { theme } from '../../styles/theme';

export const PageContainer = styled.div`
`

export const PageHeader = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
`

export const NewProjectButton = styled.button`
    padding: 10px 14px;
    border: none;
    border-radius: 8px;
    background: ${theme.primary};
    color: white;
    font: inherit;
    font-size: 14px;
    cursor: pointer;
`

export const Title = styled.h1`
    color: ${theme.PrimaryDark};
    text-align: left;
`

export const Toolbar = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    margin-bottom: 24px;
`
