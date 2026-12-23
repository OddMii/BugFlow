import { useState } from 'react';
import { Card, Title, Steps, Label, EndpointBox, Tabs, Tab, Note } from './IntegrationGuide.styled';
import CodeSnippet from '../../../../components/CodeSnippet/CodeSnippet';
import CopyButton from '../../../../components/CopyButton/CopyButton';
import {
  SNIPPET_LANGUAGES,
  getEnvLines,
  getEventEndpoint,
  getExampleRequest,
  getRunHint,
  SUCCESS_HINT,
  type SnippetLanguage,
} from '../../utils/integrationSnippets';

interface Props {
  baseUrl: string;
}

const IntegrationGuide = ({ baseUrl }: Props) => {
  const [language, setLanguage] = useState<SnippetLanguage>('Node.js');
  const endpoint = getEventEndpoint(baseUrl);

  return (
    <Card aria-labelledby="integration-guide-title">
      <Title id="integration-guide-title">Integration Guide</Title>
      <Steps>
        <li>Click "Create API Key" above, give it a name and copy the key. It is shown only once.</li>
        <li>Add the variables below to the .env file of your app, and replace your_api_key_here with your key.</li>
        <li>Choose your language below and run the example to send your first event.</li>
        <li>Come back to this page: the event appears in Recent Events and the status changes to Connected.</li>
      </Steps>

      <CodeSnippet title=".env" code={getEnvLines(baseUrl)} />
      <Note>If your app runs on another machine, use the public address of the BugFlow server instead of localhost.</Note>

      <Label>Event endpoint</Label>
      <EndpointBox>
        <span>
          <strong>POST</strong>
          <code>{endpoint}</code>
        </span>
        <CopyButton text={endpoint} label="Copy event endpoint" />
      </EndpointBox>

      <Tabs role="tablist" aria-label="Example language">
        {SNIPPET_LANGUAGES.map((name) => (
          <Tab key={name} type="button" role="tab" aria-selected={name === language} $active={name === language} onClick={() => setLanguage(name)}>
            {name}
          </Tab>
        ))}
      </Tabs>
      <Note>{getRunHint(language)}</Note>
      <CodeSnippet title="Example request" code={getExampleRequest(language)} />
      <Note>{SUCCESS_HINT}</Note>
    </Card>
  );
};

export default IntegrationGuide;
