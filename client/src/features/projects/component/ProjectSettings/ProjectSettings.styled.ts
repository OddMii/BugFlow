import styled from 'styled-components';
import { theme } from '../../../../styles/theme';

export const Card = styled.section`
    box-sizing: border-box;
    padding: 20px 24px;
    background: white;
    border: 1px solid ${theme.border};
    border-radius: 12px;
    text-align: left;
`;

export const CardTitle = styled.h2`
    margin: 0 0 16px;
    color: ${theme.TextPrimary};
    font-size: 16px;
`;

export const Form = styled.form`
    display: flex;
    flex-direction: column;
    gap: 16px;
`;

export const Field = styled.div`
    display: flex;
    flex-direction: column;
    gap: 6px;

    label {
        color: ${theme.TextSecondary};
        font-size: 14px;
    }

    input,
    textarea {
        padding: 10px 12px;
        border: 1px solid ${theme.border};
        border-radius: 6px;
        font: inherit;
        font-size: 14px;
        resize: vertical;
    }

    input[aria-invalid='true'],
    textarea[aria-invalid='true'] {
        border-color: ${theme.danger};
    }
`;

export const ErrorMessage = styled.span`
    color: ${theme.danger};
    font-size: 13px;
`;

export const Note = styled.p`
    margin: 0;
    color: ${theme.TextSecondary};
    font-size: 14px;
`;

export const SaveButton = styled.button`
    align-self: flex-start;
    padding: 10px 14px;
    border: none;
    border-radius: 8px;
    background: ${theme.primary};
    color: white;
    font: inherit;
    font-size: 14px;
    cursor: pointer;

    &:disabled {
      opacity: 0.7;
      cursor: not-allowed;
    }
`;

export const DeleteSection = styled.section`
    margin-top: 24px;
    padding-top: 20px;
    border-top: 1px solid ${theme.border};

    p {
        margin: 6px 0 0;
        color: ${theme.TextSecondary};
        font-size: 14px;
    }
`;

export const DeleteButton = styled.button`
    padding: 0;
    border: none;
    background: none;
    color: ${theme.danger};
    font: inherit;
    font-size: 16px;
    font-weight: bold;
    cursor: pointer;
`;
