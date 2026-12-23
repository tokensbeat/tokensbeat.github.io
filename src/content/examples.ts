/**
 * The examples to copy, for the docs (src/docs/articles.ts) and the AI models page. `{gpt}`, `{claude}`, `{image}`… stand
 * for models on the public price list and are filled in when a page is built (./models.ts): no example names a model that
 * is no longer offered.
 */

export const CODEX_CONFIG = `model = "{gpt}"
model_provider = "tokensbeat"

[model_providers.tokensbeat]
name = "TokensBeat"
base_url = "https://api.tokensbeat.com/v1"
wire_api = "responses"
env_key = "TOKENSBEAT_API_KEY"
requires_openai_auth = false
supports_websockets = false`;

export const CHAT_CURL = `curl https://api.tokensbeat.com/v1/chat/completions \\
  -H "Authorization: Bearer $TOKENSBEAT_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "{gpt}",
    "messages": [{"role": "user", "content": "Reply with OK only."}]
  }'`;

export const CHAT_PYTHON = `import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["TOKENSBEAT_API_KEY"],
    base_url="https://api.tokensbeat.com/v1",
)

reply = client.chat.completions.create(
    model="{gpt}",
    messages=[{"role": "user", "content": "Reply with OK only."}],
)
print(reply.choices[0].message.content)
print(reply.usage)`;

export const CHAT_NODE = `import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.TOKENSBEAT_API_KEY,
  baseURL: "https://api.tokensbeat.com/v1",
});

const reply = await client.chat.completions.create({
  model: "{gpt}",
  messages: [{ role: "user", content: "Reply with OK only." }],
});
console.log(reply.choices[0].message.content);
console.log(reply.usage);`;

export const MESSAGES_CURL = `curl https://api.tokensbeat.com/v1/messages \\
  -H "x-api-key: $TOKENSBEAT_API_KEY" \\
  -H "anthropic-version: 2023-06-01" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "{claude}",
    "max_tokens": 1024,
    "messages": [{"role": "user", "content": "Reply with OK only."}]
  }'`;

export const RESPONSES_CURL = `curl -N https://api.tokensbeat.com/v1/responses \\
  -H "Authorization: Bearer $TOKENSBEAT_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "{gpt}",
    "input": "Reply with OK only.",
    "stream": true,
    "store": false
  }'`;

export const RESPONSES_PYTHON = `import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["TOKENSBEAT_API_KEY"],
    base_url="https://api.tokensbeat.com/v1",
)

response = client.responses.create(
    model="{gpt}",
    input="Reply with OK only.",
    store=False,
)
print(response.output_text)
print(response.usage)`;

export const MODELS_CURL = `curl https://api.tokensbeat.com/v1/models \\
  -H "Authorization: Bearer $TOKENSBEAT_API_KEY"`;

export const USAGE_CURL = `curl "https://api.tokensbeat.com/v1/usage?days=7" \\
  -H "Authorization: Bearer $TOKENSBEAT_API_KEY"`;

export const IMAGE_CURL = `curl https://api.tokensbeat.com/v1/images/generations \\
  -H "Authorization: Bearer $TOKENSBEAT_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "{image}",
    "prompt": "A watercolor lighthouse at dawn",
    "size": "1024x1024"
  }'`;

/** An answer has either the picture's address or its data: this saves both. */
export const IMAGE_PYTHON = `import base64, os, urllib.request
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["TOKENSBEAT_API_KEY"],
    base_url="https://api.tokensbeat.com/v1",
)

picture = client.images.generate(
    model="{image}",
    prompt="A watercolor lighthouse at dawn",
    size="1024x1024",
).data[0]

if picture.b64_json:
    data = base64.b64decode(picture.b64_json)
else:
    data = urllib.request.urlopen(picture.url).read()
with open("lighthouse.png", "wb") as file:
    file.write(data)`;

export const IMAGE_EDIT_CURL = `curl https://api.tokensbeat.com/v1/images/edits \\
  -H "Authorization: Bearer $TOKENSBEAT_API_KEY" \\
  -F model={image} \\
  -F image=@lighthouse.png \\
  -F prompt="Add a small red boat in the foreground"`;

export const POWERSHELL = `$env:TOKENSBEAT_API_KEY = 'YOUR_TOKENSBEAT_API_KEY'

$headers = @{ Authorization = "Bearer $env:TOKENSBEAT_API_KEY" }
$body = @{
  model = '{gpt}'
  messages = @(@{ role = 'user'; content = 'Reply with OK only.' })
} | ConvertTo-Json -Depth 5

$reply = Invoke-RestMethod \`
  -Uri 'https://api.tokensbeat.com/v1/chat/completions' \`
  -Method Post -Headers $headers -ContentType 'application/json' -Body $body
$reply.choices[0].message.content`;

/** Left to itself, Claude Code asks for the newest model of each size, which may not be on the list. */
export const CLAUDE_CODE_BASH = `export ANTHROPIC_BASE_URL="https://api.tokensbeat.com"
export ANTHROPIC_AUTH_TOKEN="YOUR_TOKENSBEAT_API_KEY"
export ANTHROPIC_DEFAULT_OPUS_MODEL="{opus}"
export ANTHROPIC_DEFAULT_SONNET_MODEL="{sonnet}"
export ANTHROPIC_DEFAULT_HAIKU_MODEL="{claude}"
export CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1`;

export const CLAUDE_CODE_POWERSHELL = `$env:ANTHROPIC_BASE_URL = "https://api.tokensbeat.com"
$env:ANTHROPIC_AUTH_TOKEN = "YOUR_TOKENSBEAT_API_KEY"
$env:ANTHROPIC_DEFAULT_OPUS_MODEL = "{opus}"
$env:ANTHROPIC_DEFAULT_SONNET_MODEL = "{sonnet}"
$env:ANTHROPIC_DEFAULT_HAIKU_MODEL = "{claude}"
$env:CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC = "1"`;

export const CLAUDE_CODE_SETTINGS = `{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",
  "env": {
    "ANTHROPIC_BASE_URL": "https://api.tokensbeat.com",
    "ANTHROPIC_AUTH_TOKEN": "YOUR_TOKENSBEAT_API_KEY",
    "ANTHROPIC_DEFAULT_OPUS_MODEL": "{opus}",
    "ANTHROPIC_DEFAULT_SONNET_MODEL": "{sonnet}",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL": "{claude}",
    "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1"
  }
}`;
