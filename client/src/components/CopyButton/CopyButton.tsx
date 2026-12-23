import { useState } from 'react';
import { Button } from './CopyButton.styled';

interface Props {
  text: string;
  label: string;
  dark?: boolean;
}

const CopyButton = ({ text, label, dark }: Props) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Button type="button" $dark={dark} aria-label={label} onClick={() => void copy()}>
      {copied ? 'Copied' : 'Copy'}
    </Button>
  );
};

export default CopyButton;
