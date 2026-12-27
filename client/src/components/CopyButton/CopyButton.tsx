import { useEffect, useState } from 'react';
import { Button } from './CopyButton.styled';

const FEEDBACK_MS = 2000;
const LABELS = { idle: 'Copy', copied: 'Copied', failed: 'Copy failed' };

interface Props {
  text: string;
  label: string;
  dark?: boolean;
  showIcon?: boolean;
}

const CopyButton = ({ text, label, dark, showIcon }: Props) => {
  const [result, setResult] = useState<keyof typeof LABELS>('idle');

  useEffect(() => {
    if (result === 'idle') return;
    const timer = setTimeout(() => setResult('idle'), FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [result]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setResult('copied');
    } catch {
      setResult('failed');
    }
  };

  return (
    <Button type="button" $dark={dark} aria-label={label} onClick={() => void copy()}>
      {showIcon && (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="9" y="9" width="12" height="12" rx="2" />
          <path d="M5 15a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2" />
        </svg>
      )}
      {LABELS[result]}
    </Button>
  );
};

export default CopyButton;
