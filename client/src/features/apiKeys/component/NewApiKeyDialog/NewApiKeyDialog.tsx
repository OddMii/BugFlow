import { useState } from 'react';
import Dialog from '../../../../components/Dialog/Dialog';
import { Button } from '../../../../components/Dialog/Dialog.styled';
import { KeyBox } from './NewApiKeyDialog.styled';
import check from '../../../../images/check.svg';

interface Props {
  apiKey: string;
  onClose: () => void;
}

const NewApiKeyDialog = ({ apiKey, onClose }: Props) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(apiKey);
      setCopied(true);
    } catch {
      setCopied(false); 
    }
  };

  return (
    <Dialog icon={check} message="API key created. Copy it now: it will not be shown again." onClose={onClose} details={<KeyBox aria-label="New API key">{apiKey}</KeyBox>}>
      <Button type="button" onClick={() => void copy()}>{copied ? 'Copied' : 'Copy'}</Button>
      <Button type="button" data-confirm="true" autoFocus onClick={onClose}>Done</Button>
    </Dialog>
  );
};

export default NewApiKeyDialog;
