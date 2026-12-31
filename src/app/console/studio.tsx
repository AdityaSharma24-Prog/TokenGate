"use client";
import { decide } from "@/lib/policy";
import { Policy } from "./policy";
import { Library, Snippets } from "./studio-tools";
import { Flow } from "./flow";
import { useState, useRef, useEffect } from "react";
import {
  Play,
  Plus,
  Trash2,
  Copy,
  Download,
  Square,
  Bookmark,
} from "lucide-react";
import { useConsole, download } from "./frame";
import { useGateway } from "../workspace";
import { tokens, type Message, type Mode } from "@/lib/classify";
const presets = [
  "Explain an API in simple terms.",
  "Architect a distributed rate limiter for a multi-tenant API.",
  "Return a JSON object describing a cache hit.",
];
type Result = {
  text: string;
  model: string;
  ms: number;
  cost: number;
  saved: number;
  cache: string;
  reason: string;
  raw: string;
  count: number;
};
type Slot = { partial?: string; result?: Result; error?: string };
export default function Studio() {
  const {
    recovery,
    recover,
    path,
    data,
    mock,
    refresh,
    library,
    L,
    draft,
    F,
    scores,
    V,
  } = useConsole();
  const token = useGateway(),
    compare = ["compare", "evaluations"].includes(path);
  const [streaming, Stream] = useState(false);
  const [messages, U] = useState<Message[]>([
      { role: "user", content: draft || presets[+compare] },
    ]),
    [mode, M] = useState<Mode>("auto"),
    [temp, T] = useState(0.7),
    [cap, C] = useState(1024),
    [skip, B] = useState(false),
    [busy, W] = useState(false),
    [out, O] = useState<Slot[]>([]),
    [msg, N] = useState(""),
    [blind, H] = useState(path === "evaluations"),
    [reverse, D] = useState(false),
    [voted, Voted] = useState(false);
  function snapshot() {
    return {
      messages,
      temp,
      mode,
      cap,
      skip,
      streaming,
      out,
      blind,
      reverse,
      voted,
    };
  }
  const [tabs, Tabs] = useState<ReturnType<typeof snapshot>[]>([]),
    [heading, Heading] = useState("Session 1"),
    [serial, Next] = useState(2),
    [names, Names] = useState<string[]>([]);
  function switchTo(i: number) {
    const items = tabs.slice(),
      labels = names.slice();
    const next = items.splice(i, 1)[0];
    const label = labels.splice(i, 1)[0];
    Tabs([...items, snapshot()]);
    Names([...labels, heading]);
    Heading(label);
    change(next.messages);
    T(next.temp);
    M(next.mode);
    C(next.cap);
    B(next.skip);
    Stream(next.streaming);
    O(next.out);
    H(next.blind);
    D(next.reverse);
    Voted(next.voted);
  }
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const preview = decide(
    messages,
    mode,
    data?.policies[0]?.rules,
    data?.cheap,
    data?.strong,
  );
  const prompt = messages.at(-1)!.content;
  const count = messages.reduce((n, m) => n + 4 + tokens(m.content), 2);
  function change(next: Message[]) {
    U(next);
    F(next.at(-1)!.content);
    O([]);
    N("");
  }
  function save() {
    if (prompt.trim()) {
      L([...new Set([prompt, ...library])].slice(0, 50));
      N("Last message saved for this session.");
    }
  }
  const body = {
    model: "tokengate",
    messages,
    temperature: temp,
    max_tokens: cap,
    router_mode: mode,
  };
  async function run(repeat = false) {
    if (controller.current || !prompt.trim()) return;
    const ctrl = new AbortController();
    controller.current = ctrl;
    W(true);
    N("");
    Voted(false);
    D(blind && Math.random() < 0.5);
    const modes = compare ? ["cheap", "strong"] : [mode];
    O(modes.map(() => ({})));
    async function request(router_mode: string, i: number) {
      let slot: Slot;
      try {
        const res = await fetch("/api/v1/chat/completions", {
          method: "POST",
          signal: ctrl.signal,
          headers: {
            "Content-Type": "application/json",
            ...(skip || compare || streaming
              ? { "Cache-Control": "no-store" }
              : {}),
            ...(token ? { Authorization: "Bearer " + token } : {}),
          },
          body: JSON.stringify({ ...body, router_mode, stream: streaming }),
        });
        if (streaming && res.ok && res.body) {
          const reader = res.body
            .pipeThrough(new TextDecoderStream())
            .getReader();
          let buffer = "",
            text = "",
            done = false;
          let metrics: import("@/lib/telemetry").Entry | undefined,
            first = 0;
          while (!done) {
            const chunk = await reader.read();
            if (chunk.done) break;
            buffer += chunk.value;
            const events = buffer.split("\n\n");
            buffer = events.pop()!;
            for (const event of events) {
              const data = event.slice(6);
              if (data === "[DONE]") {
                done = true;
                break;
              }
              const part = JSON.parse(data);
              if (part.error) throw Error(part.error);
              if (part.metrics) {
                metrics = part.metrics;
                first = part.firstTokenMs;
              }
              if (part.choices) {
                text += part.choices[0].delta.content;
                const partial = text;
                O((prev) => {
                  const next = [...prev];
                  next[i] = { partial };
                  return next;
                });
              }
            }
          }
          if (!done || !metrics) throw Error("Incomplete stream");
          slot = {
            result: {
              text,
              model: metrics.model,
              ms: metrics.latency,
              cost: metrics.cost,
              saved: metrics.baseline - metrics.cost,
              cache: "BYPASS",
              reason: metrics.reason + " · first token " + first + " ms",
              count: metrics.input + metrics.output,
              raw: JSON.stringify({ text, metrics }, null, 2),
            },
          };
        } else {
          const json = await res.json();
          if (!res.ok) throw Error(json.error?.message || "HTTP " + res.status);
          const h = (k: string) => res.headers.get("X-TokenGate-" + k) || "",
            cost = Number(h("Cost-USD"));
          slot = {
            result: {
              text: json.choices[0].message.content,
              model: h("Model"),
              ms: Number(h("Latency-Ms")),
              cost,
              saved: Number(h("Baseline-Cost-USD")) - cost,
              cache: h("Cache"),
              reason: h("Reason"),
              count: json.usage.total_tokens,
              raw: JSON.stringify(json, null, 2),
            },
          };
        }
      } catch (e) {
        slot = {
          error: ctrl.signal.aborted
            ? "Stopped waiting."
            : e instanceof Error
              ? e.message
              : "Request failed",
        };
      }
      O((old) => {
        const copy = [...old];
        copy[i] = slot;
        return copy;
      });
      return !!slot.result;
    }
    try {
      const ok = await Promise.all(modes.map(request));
      if (repeat && ok[0] && !ctrl.signal.aborted) await request(mode, 1);
    } finally {
      controller.current = null;
      W(false);
      if (!ctrl.signal.aborted) refresh();
    }
  }
  const a = out[0]?.result,
    b = out[1]?.result;
  const hidden = compare && blind && !voted;
  const code = JSON.stringify(
    streaming ? { ...body, stream: true } : body,
    null,
    2,
  );
  return (
    <div
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          run();
        }
        if ((e.ctrlKey || e.metaKey) && e.key === "s") {
          e.preventDefault();
          save();
        }
      }}
    >
      <p>
        {mock
          ? "Mock mode · simulated responses"
          : "Live mode · requests can incur charges"}{" "}
        ·{" "}
        {compare
          ? "Two uncached requests per comparison"
          : "Ctrl + Enter to run · Repeat sends two requests"}
      </p>
      {path === "routing" && data && <Policy messages={messages} />}
      {path === "prompts" && (
        <Library messages={messages} load={change} busy={busy} />
      )}
      {path === "prompts" && (
        <article>
          <h2>Saved messages · this session only</h2>
          {!library.length && <p>Save a message from the editor below.</p>}
          {library.map((s, i) => (
            <div key={i} className="line">
              <button
                disabled={busy}
                onClick={() => change([{ role: "user", content: s }])}
              >
                {s.slice(0, 70)}
              </button>
              <button
                title="Remove"
                onClick={() => L(library.filter((x) => x !== s))}
              >
                <Trash2 />
              </button>
            </div>
          ))}
        </article>
      )}
      {path === "sessions" && (
        <article>
          <h2>Session manager</h2>
          <p>
            Tabs keep their own messages, responses and model settings while
            this page stays open. Export before leaving.
          </p>
          <button
            disabled={busy}
            onClick={() =>
              download(
                JSON.stringify(
                  [...tabs, snapshot()].map((t, i) => ({
                    ...t,
                    name: names[i] ?? heading,
                  })),
                  null,
                  2,
                ),
              )
            }
          >
            Export all sessions
          </button>
        </article>
      )}
      <div className="line tools tabV">
        <input
          aria-label="Session name"
          maxLength={32}
          value={heading}
          onChange={(e) => Heading(e.target.value)}
        />
        {tabs.map((t, i) => (
          <div key={i} className="tabGroup">
            <button disabled={busy} onClick={() => switchTo(i)}>
              {names[i] || "Untitled"}
            </button>
            <button
              title="Close saved tab"
              disabled={busy}
              onClick={() => {
                if (confirm("Close tab and discard its local messages?")) {
                  Tabs(tabs.filter((_, j) => j !== i));
                  Names(names.filter((_, j) => j !== i));
                }
              }}
            >
              ×
            </button>
          </div>
        ))}
        {["New", "Duplicate"].map((k, i) => (
          <button
            key={k}
            disabled={busy || tabs.length >= 9}
            onClick={() => {
              Tabs([...tabs, snapshot()]);
              if (!i) {
                T(0.7);
                M("auto");
                C(1024);
                B(false);
                Stream(false);
                H(path === "evaluations");
                D(false);
                Voted(false);
              }
              Names([...names, heading]);
              Heading("Session " + serial);
              Next(serial + 1);
              change(i ? messages : [{ role: "user", content: "" }]);
            }}
          >
            + {k}
          </button>
        ))}
        <button onClick={() => download(JSON.stringify(messages, null, 2))}>
          Export messages
        </button>
        <button
          disabled={busy}
          onClick={() => {
            recover(messages);
            N("Draft kept in memory until reload.");
          }}
        >
          Keep draft
        </button>
        {recovery.length > 0 && (
          <>
            <button disabled={busy} onClick={() => change(recovery)}>
              Restore draft
            </button>
            <button onClick={() => recover([])}>Forget draft</button>
          </>
        )}
        <details>
          <summary>Import TXT or JSON</summary>
          <input
            disabled={busy}
            type="file"
            accept=".txt,.json"
            aria-label="Import messages"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                if (file.size > 128000) throw Error();
                const raw = await file.text(),
                  list = /\.json$/i.test(file.name)
                    ? JSON.parse(raw)
                    : [{ role: "user", content: raw }];
                if (
                  !Array.isArray(list) ||
                  !list.length ||
                  list.length > 128 ||
                  list.some(
                    (x) =>
                      !x ||
                      !["user", "system", "assistant", "developer"].includes(
                        x.role,
                      ) ||
                      typeof x.content !== "string",
                  )
                )
                  throw Error();
                change(list.map(({ role, content }) => ({ role, content })));
                N("Imported locally. Review before running.");
              } catch {
                N(
                  "Use a text file or a JSON array of 1–128 messages under 128 KB.",
                );
              }
            }}
          />
        </details>
      </div>
      <div className="pair wide">
        <article>
          <div className="line">
            <h2>Message editor</h2>
            <button onClick={save}>
              <Bookmark /> Save last
            </button>
          </div>
          {path === "routing" && (
            <Flow active={preview.tier === "SIMPLE" ? 0 : 1} />
          )}
          <fieldset disabled={busy}>
            <div className="line tools">
              {presets.map((s, i) => (
                <button
                  key={s}
                  onClick={() => change([{ role: "user", content: s }])}
                >
                  {["Simple FAQ", "System design", "JSON"][i]}
                </button>
              ))}
              {!!library.length && (
                <select
                  aria-label="Load saved message"
                  value=""
                  onChange={(e) =>
                    change([{ role: "user", content: e.target.value }])
                  }
                >
                  <option disabled value="">
                    Saved
                  </option>
                  {library.map((s) => (
                    <option key={s} value={s}>
                      {s.slice(0, 35)}
                    </option>
                  ))}
                </select>
              )}
            </div>
            {messages.map((m, i) => {
              function edit(p: Partial<Message>) {
                change(messages.map((v, j) => (j === i ? { ...v, ...p } : v)));
              }
              return (
                <div key={i}>
                  <div className="line">
                    <select
                      aria-label={"Message role " + i}
                      value={m.role}
                      onChange={(e) =>
                        edit({ role: e.target.value as Message["role"] })
                      }
                    >
                      {["system", "user", "assistant"].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    <button
                      disabled={!i}
                      onClick={() => {
                        const a = messages.slice();
                        a.splice(i - 1, 0, ...a.splice(i, 1));
                        change(a);
                      }}
                    >
                      Move up
                    </button>
                    <button
                      disabled={messages.length >= 128}
                      onClick={() => {
                        const a = messages.slice();
                        a.splice(i, 0, { ...m });
                        change(a);
                      }}
                    >
                      Duplicate
                    </button>
                    <button
                      title="Delete message"
                      disabled={messages.length === 1}
                      onClick={() => change(messages.filter((_, j) => j !== i))}
                    >
                      <Trash2 />
                    </button>
                  </div>
                  <textarea
                    spellCheck={false}
                    style={{
                      fontFamily: "var(--font-mono,monospace)",
                      lineHeight: 1.7,
                    }}
                    aria-label={"Message " + (i + 1)}
                    value={m.content}
                    onChange={(e) => edit({ content: e.target.value })}
                  />
                </div>
              );
            })}
            <button
              disabled={messages.length >= 128}
              onClick={() =>
                change([...messages, { role: "user", content: "" }])
              }
            >
              <Plus />
              Message
            </button>
          </fieldset>
          <div className="line tools">
            <span>~{count} input tokens</span>
            {busy ? (
              <button onClick={() => controller.current?.abort()}>
                <Square />
                Stop waiting
              </button>
            ) : (
              <>
                {!compare && (
                  <button disabled={!prompt.trim()} onClick={() => run(true)}>
                    Repeat twice
                  </button>
                )}
                <button
                  className="run"
                  disabled={!prompt.trim()}
                  onClick={() => run()}
                >
                  <Play />
                  {compare ? "Run both routes" : "Run prompt"}
                </button>
              </>
            )}
          </div>
          <p role="status">{busy ? "Waiting for gateway…" : msg}</p>
        </article>
        <article>
          <h2>{compare ? "Evaluation setup" : "Routing preview"}</h2>
          <fieldset disabled={busy}>
            {compare ? (
              <label>
                <input
                  type="checkbox"
                  checked={blind}
                  onChange={() => {
                    H(!blind);
                    O([]);
                  }}
                />{" "}
                Blind test
              </label>
            ) : (
              <>
                <select
                  aria-label="Routing mode"
                  value={mode}
                  onChange={(e) => M(e.target.value as Mode)}
                >
                  <option value="auto">Auto</option>
                  <option value="cheap">Fast</option>
                  <option value="strong">Reasoning</option>
                </select>
                <p>{preview.reason}</p>
                <strong>
                  {preview.tier} → {preview.selectedModel}
                </strong>
                <label>
                  <input
                    type="checkbox"
                    disabled={streaming}
                    checked={streaming || skip}
                    onChange={() => B(!skip)}
                  />{" "}
                  Bypass cache
                </label>
                {!mock && (
                  <label>
                    <input
                      type="checkbox"
                      checked={streaming}
                      onChange={(e) => Stream(e.target.checked)}
                    />{" "}
                    Stream live · bypasses cache, requires usage reporting
                  </label>
                )}
              </>
            )}
            <label>
              Temperature · {temp}
              <input
                type="range"
                max="2"
                min="0"
                step=".1"
                value={temp}
                onChange={(e) => T(+e.target.value)}
              />
            </label>
            <label>
              Output limit · {cap}
              <input
                type="range"
                min="1"
                max="2048"
                value={cap}
                onChange={(e) => C(+e.target.value)}
              />
            </label>
          </fieldset>
          {compare && (
            <p>
              Session votes · Fast {scores.filter((x) => x === "Fast").length} /
              Reasoning {scores.filter((x) => x === "Reasoning").length} / Tie{" "}
              {scores.filter((x) => x === "Tie").length}
            </p>
          )}
          {!compare && !streaming && <Snippets json={code} bypass={skip} />}
          <details>
            <summary>{compare ? "Fast request" : "Request"} JSON</summary>
            <pre>
              {compare
                ? JSON.stringify({ ...body, router_mode: "cheap" }, null, 2)
                : code}
            </pre>
            <button
              onClick={() =>
                download(
                  compare
                    ? JSON.stringify({ ...body, router_mode: "cheap" })
                    : code,
                )
              }
            >
              Download
            </button>
          </details>
        </article>
      </div>
      <div className={out.length > 1 ? "pair" : ""}>
        {(reverse ? [...out].reverse() : out).map(
          ({ result: r, error, partial }, i) => {
            const idx = reverse ? 1 - i : i;
            return (
              <article key={i}>
                <h2>
                  {hidden
                    ? "Response " + (i ? "B" : "A")
                    : compare
                      ? idx
                        ? "Reasoning"
                        : "Fast"
                      : "Response " + (i + 1)}
                </h2>
                {r ? (
                  <>
                    {!hidden && (
                      <p>
                        {r.model} · {r.ms} ms · {r.count} tokens · {r.cache} ·{" "}
                        {r.reason}
                        <br />
                        Cost ${r.cost.toFixed(8)} · Savings $
                        {r.saved.toFixed(8)}
                      </p>
                    )}
                    <pre>{r.text}</pre>
                    <button onClick={() => download(r.text, "md")}>
                      Save Markdown
                    </button>
                    <div className="line tools">
                      <button
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(r.text);
                            N("Copied.");
                          } catch {
                            N("Clipboard blocked. Select the text manually.");
                          }
                        }}
                      >
                        <Copy />
                        Copy
                      </button>
                      {!hidden && (
                        <button onClick={() => download(r.raw)}>
                          <Download />
                          JSON
                        </button>
                      )}
                      {!busy && !compare && messages.length < 127 && (
                        <button
                          onClick={() =>
                            change([
                              ...messages,
                              { role: "assistant", content: r.text },
                              { role: "user", content: "" },
                            ])
                          }
                        >
                          Continue
                        </button>
                      )}
                      {compare && !busy && !voted && a && b && (
                        <button
                          onClick={() => {
                            V([...scores, idx ? "Reasoning" : "Fast"]);
                            Voted(true);
                          }}
                        >
                          Prefer this
                        </button>
                      )}
                    </div>
                    {!hidden && (
                      <details>
                        <summary>Raw response</summary>
                        <pre>{r.raw}</pre>
                      </details>
                    )}
                  </>
                ) : partial ? (
                  <pre>{partial}</pre>
                ) : (
                  <p>{error || "Waiting…"}</p>
                )}
              </article>
            );
          },
        )}
      </div>
      {compare && a && b && !busy && (
        <article>
          {!voted && (
            <button
              onClick={() => {
                V([...scores, "Tie"]);
                Voted(true);
              }}
            >
              Tie
            </button>
          )}
          {!hidden && (
            <p>
              Reasoning minus fast · ${(b.cost - a.cost).toFixed(8)} ·{" "}
              {b.ms - a.ms} ms · {b.count - a.count} tokens
            </p>
          )}
        </article>
      )}
    </div>
  );
}
