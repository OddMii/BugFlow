import Dialog from '../../../../components/Dialog/Dialog';
import { Button } from '../../../../components/Dialog/Dialog.styled';
import trash from '../../../../images/trash.svg';

interface Props {
  message: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

const ConfirmDialog = ({ message, confirmLabel, onCancel, onConfirm }: Props) => (
  <Dialog icon={trash} message={message} onClose={onCancel}>
    <Button type="button" autoFocus onClick={onCancel}>Cancel</Button>
    <Button type="button" data-danger="true" onClick={onConfirm}>{confirmLabel}</Button>
  </Dialog>
);

export default ConfirmDialog;
