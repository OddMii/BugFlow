import { Box } from './CodeSnippet.styled';
import CopyButton from '../CopyButton/CopyButton';

interface Props {
  code: string;
  language?: string;
  title?: string;
  showCopyButton?: boolean;
}

const CodeSnippet = ({ code, language, title, showCopyButton = true }: Props) => {
  const name = title ?? language ?? 'Code';

  return (
    <Box>
      <header>
        <span>{title ?? language}</span>
        {showCopyButton && <CopyButton dark text={code} label={`Copy ${name}`} />}
      </header>
      <pre aria-label={name}>
        <code className={language ? `language-${language}` : undefined}>{code}</code>
      </pre>
    </Box>
  );
};

export default CodeSnippet;
