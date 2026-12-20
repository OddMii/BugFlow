import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Wrapper, Trigger, Text, Chevron, Menu, Option, Check } from './SelectMenu.styled';

interface Props<Value extends string> {
  options: readonly { readonly value: Value; readonly label: string }[];
  value: Value;
  onChange: (value: Value) => void;
  menuLabel: string;
  triggerLabel: string;
  triggerText: string;
  icon?: ReactNode;
  width?: string;
}

const SelectMenu = <Value extends string>({ options, value, onChange, menuLabel, triggerLabel, triggerText, icon, width = '220px' }: Props<Value>) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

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
    <Wrapper ref={wrapperRef} $width={width}>
      <Trigger type="button" aria-haspopup="listbox" aria-expanded={isOpen} aria-label={triggerLabel} onClick={() => setIsOpen((open) => !open)}>
        {icon}
        <Text>{triggerText}</Text>
        <Chevron aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 9 6 6 6-6" />
        </Chevron>
      </Trigger>
      {isOpen && (
        <Menu role="listbox" aria-label={menuLabel}>
          {options.map((option) => (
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

export default SelectMenu;
