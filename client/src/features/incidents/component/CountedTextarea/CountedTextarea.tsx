import type { TextareaHTMLAttributes } from 'react';
import { Field, ErrorMessage } from '../BugReportForm/BugReportForm.styled';
import { Footer, CharacterCount } from './CountedTextarea.styled';

interface Props extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  id: string;
  label: string;
  value: string;
  maxLength: number;
  onChange: (value: string) => void;
  error?: string;
}

const CountedTextarea = ({ id, label, value, maxLength, onChange, error, ...textareaProps }: Props) => (
  <Field>
    <label htmlFor={id}>{label}</label>
    <textarea
      {...textareaProps}
      id={id}
      value={value}
      maxLength={maxLength}
      onChange={(event) => onChange(event.target.value)}
      aria-invalid={error !== undefined}
      aria-describedby={error === undefined ? undefined : `${id}-error`}
    />
    <Footer>
      {error !== undefined && <ErrorMessage id={`${id}-error`}>{error}</ErrorMessage>}
      <CharacterCount>
        {value.length}/{maxLength}
      </CharacterCount>
    </Footer>
  </Field>
);

export default CountedTextarea;
