export const SNIPPET_LANGUAGES = ['Node.js', 'cURL', 'Python'] as const;
export type SnippetLanguage = (typeof SNIPPET_LANGUAGES)[number];

export const URL_VARIABLE = 'BUGFLOW_URL';
export const KEY_VARIABLE = 'BUGFLOW_API_KEY';

export const getEventEndpoint = (baseUrl: string) => `${baseUrl}/api/events`;

export const getEnvLines = (baseUrl: string) => `${URL_VARIABLE}=${baseUrl}\n${KEY_VARIABLE}=your_api_key_here`;

const SNIPPETS: Record<SnippetLanguage, string> = {
  'Node.js': `const response = await fetch(\`\${process.env.${URL_VARIABLE}}/api/events\`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-api-key": process.env.${KEY_VARIABLE},
  },
  body: JSON.stringify({
    type: "error",
    message: "Integration test",
    environment: "development",
  }),
});

console.log(response.status, await response.text());`,
  cURL: `curl -s -w "\\nHTTP %{http_code}\\n" -X POST "\$${URL_VARIABLE}/api/events" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: \$${KEY_VARIABLE}" \\
  -d '{"type": "error", "message": "Integration test", "environment": "development"}'`,
  Python: `import os
import requests
from dotenv import load_dotenv

load_dotenv()  # reads the .env file

response = requests.post(
    f"{os.environ['${URL_VARIABLE}']}/api/events",
    headers={"x-api-key": os.environ["${KEY_VARIABLE}"]},
    json={
        "type": "error",
        "message": "Integration test",
        "environment": "development",
    },
)
print(response.status_code, response.text)`,
};

// How to run each example: none of them reads the .env file by itself.
const RUN_HINTS: Record<SnippetLanguage, string> = {
  'Node.js': 'Save it as send-event.mjs (Node.js 20.6 or newer) and run: node --env-file=.env send-event.mjs',
  cURL: 'Load the .env file into your terminal first (macOS, Linux or Git Bash): set -a; source .env; set +a',
  Python: 'Install the two packages first: pip install requests python-dotenv. Then save it as send_event.py and run: python send_event.py',
};

export const SUCCESS_HINT = 'It worked if you see 201 and "received". A 401 means the API key is wrong or was revoked.';

export const getExampleRequest = (language: SnippetLanguage) => SNIPPETS[language];
export const getRunHint = (language: SnippetLanguage) => RUN_HINTS[language];
