import { useEffect, useRef, useState } from 'react';
import { PROJECT_SORT_OPTIONS } from '../../constants/projectSortOptions';
import type { ProjectSortKey } from '../../constants/projectSortOptions';
import { Wrapper, Trigger, Chevron, Menu, Option, Check } from './ProjectSortMenu.styled';

interface Props {
  value: ProjectSortKey;
  onChange: (value: ProjectSortKey) => void;
}

const ProjectSortMenu = ({ value, onChange }: Props) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const current = PROJECT_SORT_OPTIONS.find((option) => option.value === value);

  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (event: MouseEvent) => {
      if (event.target instanceof Node && !wrapperRef.current?.contains(event.target)) setIsOpen(false);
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
    <Wrapper ref={wrapperRef}>
      <Trigger type="button" aria-haspopup="listbox" aria-expanded={isOpen} aria-label={`Sort projects: ${current?.label}`} onClick={() => setIsOpen((open) => !open)}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 20V4M3 8l4-4 4 4M17 4v16M13 16l4 4 4-4" />
        </svg>
        {current?.label}
        <Chevron aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 9 6 6 6-6" />
        </Chevron>
      </Trigger>
      {isOpen && (
        <Menu role="listbox" aria-label="Sort projects">
          {PROJECT_SORT_OPTIONS.map((option) => (
            <Option
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              $selected={option.value === value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
            >
              <Check aria-hidden="true">{option.value === value ? '✓' : ''}</Check>
              {option.label}
            </Option>
          ))}
        </Menu>
      )}
    </Wrapper>
  );
};

export default ProjectSortMenu;
