"use client";
import { useState, useEffect } from "react";
import { Copy, Terminal } from "lucide-react";
export default function Docs() {
  const [origin, setOrigin] = useState(""),
    [status, set] = useState("Copy code");
  useEffect(() => setOrigin(location.origin), []);
  const code = [
    'import OpenAI from "openai";',
    "",
    "const client = new OpenAI({",
    '  baseURL: "' + origin + '/api/v1",',
    '  apiKey: process.env.TOKENGATE_API_KEY || "demo",',
    "});",
    "",
    "const { data, response } = await client.chat.completions.create({",
    '  model: "tokengate",',
    '  messages: [{ role: "user", content: "What is an API?" }],',
    "  max_tokens: 256,",
    "}).withResponse();",
    "",
    "console.log(data.choices[0].message.content);",
    'console.log(response.headers.get("X-TokenGate-Model"));',
  ].join("\n");
  return (
    <>
      <h1 className="dash">Connect your app</h1>
      <p>
        Install the OpenAI SDK with <code>npm install openai</code>. Run this
        example on your server. Use your gateway key for private deployments.
      </p>
      <article className="panel my-6">
        <h2>
          <Terminal />
          Node.js
          <button
            className="ml-auto"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code);
                set("Copied");
              } catch {
                set("Select code manually");
              }
            }}
          >
            <Copy />
            {status}
          </button>
        </h2>
        <pre className="overflow-auto text-sm leading-6 text-emerald-200">
          {code}
        </pre>
      </article>
      <article className="panel">
        <h2>Request options</h2>
        <p>
          Send text messages with optional temperature (0–2) and max_tokens
          (1–2,048). The default output limit is 1,024. Streaming and tools are
          unsupported.
        </p>
        <br />
        <p>
          Use router_mode in the JSON body to choose auto, cheap or strong. The
          model field is an alias. Send Cache-Control: no-store to bypass
          caching.
        </p>
        <br />
        <p>
          Inspect X-Request-Id and X-TokenGate-* headers for routing details. On
          HTTP 429, check Retry-After before resending.
        </p>
      </article>
    </>
  );
}
