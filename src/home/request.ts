/**
 * Chapter 03's request, for the page as it is built (Home.tsx) and as the visitor changes it (page.ts). It says the base
 * URL itself: importing the site's links would send them all to the browser (home.test.tsx compares the two).
 */
export type Format = "openai" | "anthropic";

/** A first request as a shell command, in the two parts before and after the model's name. */
export function request(format: Format, hello: string): readonly [before: string, after: string] {
  const anthropic = format === "anthropic";
  const headers = anthropic ? ["x-api-key: $TOKENSBEAT_API_KEY", "anthropic-version: 2023-06-01"] : ["Authorization: Bearer $TOKENSBEAT_API_KEY"];
  const call = [
    `curl https://api.tokensbeat.com/v1/${anthropic ? "messages" : "chat/completions"}`,
    ...[...headers, "Content-Type: application/json"].map((h) => `  -H "${h}"`),
    "  -d '{",
  ].join(" \\\n");
  const limit = anthropic ? '    "max_tokens": 1024,\n' : "";
  return [`${call}\n    "model": "`, `",\n${limit}    "messages": [{"role": "user", "content": ${JSON.stringify(hello)}}]\n  }'`];
}
