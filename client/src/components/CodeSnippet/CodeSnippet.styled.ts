import styled from 'styled-components';
import { theme } from '../../styles/theme';

export const Box = styled.div`
  margin-bottom: 16px;
  padding: 14px 16px;
  border-radius: 10px;
  background: ${theme.footer};
  color: ${theme.codeText};
  text-align: left;

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
    color: ${theme.codeMuted};
    font-size: 13px;
  }

  pre {
    margin: 0;
    overflow-x: auto;
    font-size: 13px;
    line-height: 1.6;
  }
`;
