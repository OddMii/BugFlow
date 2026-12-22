import { useEffect, useRef, useState } from 'react';
import { Wrapper, Trigger, Menu, Heading, Option, Check } from './StatusDropdown.styled';
import type { IncidentStatus } from '../../types/incident.types';

const OPTIONS = ['open', 'investigating'] as const;

interface Props {
  status: IncidentStatus;
  onChange: (status: IncidentStatus) => void;
}

const StatusDropdown = ({ status, onChange }: Props) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const close = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (event: MouseEvent) => {
      if (event.target instanceof Node && !wrapperRef.current?.contains(event.target)) setIsOpen(false);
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

  return (
    <Wrapper ref={wrapperRef}>
      <Trigger
        ref={triggerRef}
        type="button"
        $status={status}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Status: ${status}`}
        onClick={() => setIsOpen((open) => !open)}
      >
        {status}
        <svg aria-hidden="true" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </Trigger>
      {isOpen && (
        <Menu role="menu" aria-label="Change status">
          <Heading aria-hidden="true">Change status</Heading>
          {OPTIONS.map((option) => (
            <Option
              key={option}
              type="button"
              role="menuitemradio"
              aria-checked={option === status}
              $status={option}
              onClick={() => {
                if (option !== status) onChange(option);
                close();
              }}
            >
              {option}
              <Check aria-hidden="true">{option === status ? '✓' : ''}</Check>
            </Option>
          ))}
        </Menu>
      )}
    </Wrapper>
  );
};

export default StatusDropdown;
