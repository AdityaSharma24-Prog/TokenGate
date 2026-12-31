import { useState, useEffect } from "react";
import type { Message } from "@/lib/classify";
import { download } from "./frame";
type Book = { id: string; created: number; messages: Message[] };
export function Library({
  messages,
  load,
  busy,
}: {
  messages: Message[];
  load: (m: Message[]) => void;
  busy: boolean;
}) {
  const [items, I] = useState<Book[]>([]),
    [search, Q] = useState(""),
    [info, S] = useState("Checking account…"),
    [waiting, W] = useState(true),
    [available, A] = useState(false);
  async function request(body?: object) {
    W(true);
    try {
      const r = await fetch(
        "/api/library",
        body
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            }
          : { cache: "no-store" },
      );
      const d = await r.json();
      if (!r.ok) {
        if (r.status === 401) {
          I([]);
          A(false);
        }
        S(d.error);
        return;
      }
      A(true);
      I(d.items);
      S(
        (d.persistent
          ? "Redis storage"
          : "Temporary server memory · clears on restart") +
          " · " +
          d.items.length +
          " / 25",
      );
    } catch {
      S("Could not reach the account library.");
    } finally {
      W(false);
    }
  }
  useEffect(() => {
    request();
  }, []);
  return (
    <article>
      <h2>Account library</h2>
      <p role="status">{info}</p>
      {available && (
        <>
          <div className="line tools">
            <button
              disabled={waiting || busy}
              onClick={() => {
                if (
                  confirm(
                    "Save all editor messages to this account? Remove secrets first.",
                  )
                )
                  request({ messages });
              }}
            >
              Save editor conversation
            </button>
            <input
              aria-label="Search saved conversations"
              value={search}
              placeholder="Search conversations"
              onChange={(e) => Q(e.target.value)}
            />
          </div>
          {items
            .filter((i) =>
              i.messages.some((m) =>
                m.content.toLowerCase().includes(search.toLowerCase()),
              ),
            )
            .map((i) => (
              <div className="line" key={i.id}>
                <button disabled={busy} onClick={() => load(i.messages)}>
                  {i.messages.length} messages ·{" "}
                  {i.messages[0].content.slice(0, 42)}
                </button>
                <button
                  disabled={waiting}
                  onClick={() => {
                    if (confirm("Delete this saved conversation?"))
                      request({ remove: i.id });
                  }}
                >
                  Delete
                </button>
              </div>
            ))}
        </>
      )}
    </article>
  );
}
export function Snippets({ json, bypass }: { json: string; bypass: boolean }) {
  const [lang, L] = useState("JavaScript"),
    [notice, N] = useState(""),
    [base, B] = useState("");
  useEffect(() => B(location.origin + "/api/v1/chat/completions"), []);
  const headers = {
    "Content-Type": "application/json",
    ...(bypass ? { "Cache-Control": "no-store" } : {}),
  };
  const h = JSON.stringify(headers);
  const quoted = JSON.stringify(json);
  const code: Record<string, string> = {
    JavaScript:
      "const headers = " +
      h +
      ';\nconst key = process.env.TOKENGATE_KEY;\nif (key) headers.Authorization = "Bearer " + key;\nconst response = await fetch("' +
      base +
      '", {method:"POST", headers, body: JSON.stringify(' +
      json +
      ")});\nif (!response.ok) throw Error(String(response.status));\nconsole.log(await response.json());",
    Python:
      "import json, os, requests\nheaders = " +
      h +
      '\nkey = os.getenv("TOKENGATE_KEY")\nif key: headers["Authorization"] = "Bearer " + key\nr = requests.post("' +
      base +
      '", headers=headers, json=json.loads(' +
      quoted +
      "), timeout=30)\nr.raise_for_status()\nprint(r.json())",
    "cURL (Bash)":
      'auth=()\nif [ -n "$TOKENGATE_KEY" ]; then auth=(-H "Authorization: Bearer $TOKENGATE_KEY"); fi\ncurl --fail-with-body "' +
      base +
      '" "${auth[@]}" -H "Content-Type: application/json" ' +
      (bypass ? '-H "Cache-Control: no-store" ' : "") +
      "--data-raw '" +
      json.replaceAll("'", "'\"'\"'") +
      "'",
  };
  return (
    <details>
      <summary>Integration code</summary>
      <p>
        Set TOKENGATE_KEY for a protected gateway. Examples include editor
        messages.
      </p>
      <div className="line tools">
        {Object.keys(code).map((l) => (
          <button key={l} aria-pressed={l === lang} onClick={() => L(l)}>
            {l}
          </button>
        ))}
      </div>
      <pre>{code[lang]}</pre>
      <div className="line tools">
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code[lang]);
              N("Copied");
            } catch {
              N("Copy manually from the example.");
            }
          }}
        >
          Copy
        </button>
        <button
          onClick={() =>
            download(
              code[lang],
              lang === "Python" ? "py" : lang === "JavaScript" ? "mjs" : "sh",
            )
          }
        >
          Download
        </button>
        {notice}
      </div>
    </details>
  );
}
