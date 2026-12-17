import { useEffect, useRef, useState } from 'react';
import { MenuArea, MenuButton, Menu, MenuItem } from './ProjectMenu.styled';
import type { Project } from '../../../../pages/types/project.types';

interface Props {
  projectName: Project['name'];
  onEdit: () => void;
  onDelete: () => void;
}

const ProjectMenu = ({ projectName, onEdit, onDelete }: Props) => {
  const areaRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (event: MouseEvent) => {
      if (!areaRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const choose = (action: () => void) => {
    setIsOpen(false);
    action();
  };

  return (
    <MenuArea ref={areaRef}>
      <MenuButton
        type="button"
        aria-label={`Actions for ${projectName}`}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        ⋮
      </MenuButton>
      {isOpen && (
        <Menu>
          <MenuItem type="button" onClick={() => choose(onEdit)}>Edit project</MenuItem>
          <MenuItem type="button" data-danger="true" onClick={() => choose(onDelete)}>Delete project</MenuItem>
        </Menu>
      )}
    </MenuArea>
  );
};

export default ProjectMenu;
