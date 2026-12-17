import { useRef, useState, type ComponentType, type Ref } from 'react';
import { HoverArea, HoverCard } from './OverlayText.styled';

interface Props {
  as: ComponentType<{ ref?: Ref<any>; children: string }>;
  text: string;
}

const OverlayText = ({ as: Element, text }: Props) => {
  const ref = useRef<HTMLElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const openIfTruncated = () => {
    const element = ref.current;
    if (!element) return;
    setIsOpen(element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight);
  };

  return (
    <HoverArea onMouseEnter={openIfTruncated} onMouseLeave={() => setIsOpen(false)}>
      <Element ref={ref}>{text}</Element>
      {isOpen && <HoverCard role="tooltip">{text}</HoverCard>}
    </HoverArea>
  );
};

export default OverlayText;
