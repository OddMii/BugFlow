import { useEffect, useId, type MouseEvent, type ReactNode } from 'react';
import { Overlay, Box, Icon, Message, Actions } from './Dialog.styled';

interface Props {
  icon: string;
  message: string;
  onClose: () => void;
  details?: ReactNode;
  children: ReactNode;
}

const Dialog = ({ icon, message, onClose, details, children }: Props) => {
  const messageId = useId();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <Overlay onClick={onClose}>
      <Box
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={messageId}
        onClick={(event: MouseEvent) => event.stopPropagation()}
      >
        <Icon src={icon} alt="" />
        <Message id={messageId}>{message}</Message>
        {details}
        <Actions>{children}</Actions>
      </Box>
    </Overlay>
  );
};

export default Dialog;
