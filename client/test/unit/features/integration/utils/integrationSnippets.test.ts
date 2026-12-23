import { expect, test } from 'vitest';
import { getEnvLines, getEventEndpoint, getExampleRequest, getRunHint, SNIPPET_LANGUAGES } from '../../../../../src/features/integration/utils/integrationSnippets';

test('the endpoint and env lines use the base url', () => {
  expect(getEventEndpoint('http://localhost:5000')).toBe('http://localhost:5000/api/events');
  expect(getEnvLines('http://localhost:5000')).toBe('BUGFLOW_URL=http://localhost:5000\nBUGFLOW_API_KEY=your_api_key_here');
});

test('every example reads both variables and sends an event', () => {
  for (const language of SNIPPET_LANGUAGES) {
    const example = getExampleRequest(language);
    expect(example).toContain('BUGFLOW_URL');
    expect(example).toContain('BUGFLOW_API_KEY');
    expect(example).toContain('/api/events');
    expect(example).toContain('Integration test');
  }
});

test('every example prints the result and has a run hint that explains how the .env is loaded', () => {
  expect(getExampleRequest('Node.js')).toContain('console.log(response.status');
  expect(getExampleRequest('cURL')).toContain('%{http_code}');
  expect(getExampleRequest('Python')).toContain('load_dotenv()');
  expect(getRunHint('Node.js')).toContain('--env-file=.env');
  expect(getRunHint('cURL')).toContain('source .env');
  expect(getRunHint('Python')).toContain('pip install requests python-dotenv');
});
