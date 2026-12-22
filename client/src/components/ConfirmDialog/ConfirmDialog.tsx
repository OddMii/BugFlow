import Dialog from '../Dialog/Dialog';
import { Button } from '../Dialog/Dialog.styled';
import { Spinner } from '../Spinner/Spinner.styled';
import useSubmitGuard from '../../hooks/useSubmitGuard';
import trash from '../../images/trash.svg';

interface Props {
  message: string;
  confirmLabel: string;
  onCancel: () => void;
  // the buttons are disabled until it settles, so the action cannot be sent twice.
  onConfirm: () => void | Promise<void>;
}

const ConfirmDialog = ({ message, confirmLabel, onCancel, onConfirm }: Props) => {
  const { isSubmitting, run } = useSubmitGuard();

  return (
    <Dialog icon={trash} message={message} onClose={isSubmitting ? () => undefined : onCancel}>
      <Button type="button" autoFocus disabled={isSubmitting} onClick={onCancel}>Cancel</Button>
      <Button type="button" data-danger="true" disabled={isSubmitting} aria-busy={isSubmitting} onClick={() => void run(async () => onConfirm())}>
        {isSubmitting && <Spinner aria-hidden="true" />}{confirmLabel}
      </Button>
    </Dialog>
  );
};

export default ConfirmDialog;
