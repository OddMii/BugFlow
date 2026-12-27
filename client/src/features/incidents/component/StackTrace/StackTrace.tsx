import { useId, useState } from 'react';
import { Badge, Card, Code, Empty, Header, Line, Toggle } from './StackTrace.styled';
import CopyButton from '../../../../components/CopyButton/CopyButton';

const VISIBLE_LINES = 5;

interface Props {
  stackTrace?: string;
  isLatest?: boolean;
}

const StackTrace = ({ stackTrace, isLatest = false }: Props) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const titleId = useId();
  const textId = useId();
  const text = stackTrace?.trim() ? stackTrace : '';
  // Line breaks at the end would show as empty numbered lines.
  const lines = text ? text.replace(/[\r\n]+$/, '').split(/\r\n|\r|\n/) : [];
  const isLong = lines.length > VISIBLE_LINES;
  const visibleLines = isExpanded ? lines : lines.slice(0, VISIBLE_LINES);

  return (
    <Card aria-labelledby={titleId}>
      <Header>
        <h3 id={titleId}>
          Stack Trace
        </h3>
        {isLatest && <Badge>Latest event</Badge>}
        {text && <CopyButton showIcon text={text} label="Copy stack trace" />}
      </Header>
      {text ? (
        <>
          <Code id={textId} aria-label="Stack trace text" tabIndex={0}>
            <code>
              {visibleLines.map((line, index) => (
                <Line key={index}>{`${line}\n`}</Line>
              ))}
            </code>
          </Code>
          {isLong && (
            <Toggle
              type="button"
              aria-expanded={isExpanded}
              aria-controls={textId}
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? 'Show less' : `Show full stack trace (${lines.length} lines)`}
            </Toggle>
          )}
        </>
      ) : (
        <Empty>No stack trace available</Empty>
      )}
    </Card>
  );
};

export default StackTrace;
