import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MenuArea, MenuButton, Menu, MenuItem, Separator } from './IncidentMenu.styled';
import { canChangeStatus } from '../../utils/statusTransitions';
import type { IncidentStatus } from '../../types/incident.types';

interface Props {
  code: string;
  status: IncidentStatus;
  detailsPath: string;
  onEdit: () => void;
  onStatusChange: (status: IncidentStatus) => void;
  onResolve: () => void;
  onDelete: () => void;
}

const IncidentMenu = ({ code, status, detailsPath, onEdit, onStatusChange, onResolve, onDelete }: Props) => {
  const [isOpen, setIsOpen] = useState(false);
  const areaRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isResolved = status === 'resolved';

  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (event: MouseEvent) => {
      if (event.target instanceof Node && !areaRef.current?.contains(event.target)) setIsOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  const choose = (action: () => void) => {
    setIsOpen(false);
    action();
  };

  return (
    <MenuArea ref={areaRef}>
      <MenuButton
        ref={triggerRef}
        type="button"
        aria-label={`Actions for ${code}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        ⋯
      </MenuButton>
      {isOpen && (
        <Menu role="menu" aria-label={`Actions for ${code}`}>
          <MenuItem as={Link} role="menuitem" to={detailsPath}>View details</MenuItem>
          {!isResolved && <MenuItem type="button" role="menuitem" onClick={() => choose(onEdit)}>Edit incident</MenuItem>}
          <Separator role="separator" />
          {!isResolved && (
            <>
              <MenuItem type="button" role="menuitem" onClick={() => choose(() => onStatusChange(status === 'open' ? 'investigating' : 'open'))}>
                {status === 'open' ? 'Start investigation' : 'Mark as open'}
              </MenuItem>
              {canChangeStatus(status, 'resolved') && (
                <MenuItem type="button" role="menuitem" data-success="true" onClick={() => choose(onResolve)}>Mark as resolved</MenuItem>
              )}
              <Separator role="separator" />
            </>
          )}
          <MenuItem type="button" role="menuitem" data-danger="true" onClick={() => choose(onDelete)}>Delete incident</MenuItem>
        </Menu>
      )}
    </MenuArea>
  );
};

export default IncidentMenu;
