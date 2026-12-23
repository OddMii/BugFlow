import { useId, useState } from 'react';
import { Text, Toggle } from './ExpandableText.styled';
import useIsClamped from '../../hooks/useIsClamped';

interface Props {
  text: string;
  color?: string;
  lines?: number;
}

const ExpandableText = ({ text, color, lines = 4 }: Props) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const { ref, isClamped } = useIsClamped<HTMLParagraphElement>(text, isExpanded);
  const id = useId();

  return (
    <div>
      <Text ref={ref} id={id} $color={color} $isExpanded={isExpanded} $lines={lines}>{text}</Text>
      {isClamped && (
        <Toggle type="button" aria-expanded={isExpanded} aria-controls={id} onClick={() => setIsExpanded(!isExpanded)}>
          {isExpanded ? 'Show less' : 'Show more'}
          <span aria-hidden="true">{isExpanded ? ' ▴' : ' ▾'}</span>
        </Toggle>
      )}
    </div>
  );
};

export default ExpandableText;
