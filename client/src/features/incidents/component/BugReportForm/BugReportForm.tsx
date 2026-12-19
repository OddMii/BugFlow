import { useEffect, type MouseEvent } from 'react';
import { Overlay, Drawer, DrawerHeader, CloseButton } from '../../../../components/Drawer/Drawer.styled';

interface Props {
  onClose: () => void;
}

const BugReportForm = ({ onClose }: Props) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <Overlay onClick={onClose}>
      <Drawer
        role="dialog"
        aria-modal="true"
        aria-labelledby="bug-report-form-title"
        onClick={(event: MouseEvent) => event.stopPropagation()}
      >
        <DrawerHeader>
          <div>
            <h2 id="bug-report-form-title">Report Bug</h2>
            <p>Report an issue you found in your project.</p>
          </div>
          <CloseButton type="button" aria-label="Close" onClick={onClose}>
            ×
          </CloseButton>
        </DrawerHeader>
      </Drawer>
    </Overlay>
  );
};

export default BugReportForm;
