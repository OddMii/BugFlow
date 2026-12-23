import { useEffect, useRef, useState } from 'react';
import { MenuArea, MenuButton, Menu, MenuItem } from './ApiKeyMenu.styled';

interface Props {
  name: string;
  onRevoke: () => void;
}

const ApiKeyMenu = ({ name, onRevoke }: Props) => {
  const [isOpen, setIsOpen] = useState(false);
  const areaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (event: MouseEvent) => {
      if (event.target instanceof Node && !areaRef.current?.contains(event.target)) setIsOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  return (
    <MenuArea ref={areaRef}>
      <MenuButton
        type="button"
        aria-label={`Actions for ${name}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        ⋯
      </MenuButton>
      {isOpen && (
        <Menu role="menu" aria-label={`Actions for ${name}`}>
          <MenuItem
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              onRevoke();
            }}
          >
            Revoke key
          </MenuItem>
        </Menu>
      )}
    </MenuArea>
  );
};

export default ApiKeyMenu;
