"use client";
import { useState, useEffect } from "react";
import { useTrace, initial, defaults } from "./trace";
import { tokens, type Mode } from "@/lib/classify";
export function Copy({
  value,
  label = "Copy",
}: {
  value: string;
  label?: string;
}) {
  const [status, set] = useState("");
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          set("Copied");
        } catch {
          set("Copy unavailable");
        }
        setTimeout(() => set(""), 1800);
      }}
    >
      {status || label}
    </button>
  );
}
const presets = [
  "What is an API?",
  "Architect a distributed rate limiter",
  "Debug this Python function",
  "What is an API?",
];
import { Projection } from "./experience";
export function Demo() {
  const [selected, selectRow] = useState(0);
  const [q, Q] = useState(presets[0]),
    [mode, M] = useState<Mode>("auto"),
    [skip, S] = useState(false),
    [cap, L] = useState(256),
    [temperature, T] = useState(0.7);
  const { runs: rows, simulate, reset, rates } = useTrace();
  const current = rows[0];
  useEffect(() => {
    selectRow(0);
    if (current) Q(current.prompt);
  }, [current]);
  function run(
    prompt = q,
    repeat = false,
    settings = { mode, temperature, cap, skip },
  ) {
    if (!prompt.trim()) return;
    M(settings.mode);
    T(settings.temperature);
    L(settings.cap);
    S(settings.skip);
    simulate(prompt, settings);
    if (repeat) simulate(prompt, settings);
  }
  const r = rows[selected] ?? current,
    sum = rows.reduce((a, b) => a + b.cost, 0),
    baseline = rows.reduce((a, b) => a + b.base, 0);
  return (
    <>
      <p>
        Local simulation with sample text and modeled latency. No prompts leave
        this page. The hero shares this history and a 50-entry, one-hour cache.
      </p>
      <div className="box duo">
        <div>
          <small>01 / INPUT</small>
          <div className="buttons">
            {["FAQ", "Architecture", "Code", "Repeat twice"].map((s, i) => (
              <button key={s} onClick={() => run(presets[i], i === 3)}>
                {s}
              </button>
            ))}
          </div>
          <textarea
            maxLength={4000}

            value={q}
            aria-label="Demo prompt"
            onChange={(e) => Q(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) run();
            }}
          />
          <details>
            <summary>Generation settings · ~{tokens(q)} tokens</summary>
            <label>
              Temperature {temperature} · cache key only
              <input
                type="range"
                min="0"
                max="2"
                step=".1"
                value={temperature}
                onChange={(e) => T(+e.target.value)}
              />
            </label>
            <label>
              Output limit {cap}
              <input
                type="range"
                min="1"
                max="512"
                value={cap}
                onChange={(e) => L(+e.target.value)}
              />
            </label>
            <label>
              <input type="checkbox" checked={skip} onChange={() => S(!skip)} />{" "}
              Bypass cache
            </label>
          </details>
          <div className="buttons">
            <select
              aria-label="Routing mode"
              value={mode}
              onChange={(e) => M(e.target.value as Mode)}
            >
              <option value="auto">Auto</option>
              <option value="cheap">Fast</option>
              <option value="strong">Reasoning</option>
            </select>
            <button className="go" disabled={!q.trim()} onClick={() => run()}>
              Run simulation ↗
            </button>
            <button
              onClick={() => {
                reset();
                selectRow(0);
                Q(presets[0]);
                M("auto");
                S(false);
                L(256);
                T(0.7);
              }}
            >
              Reset
            </button>
          </div>
        </div>
        <div aria-live="polite">
          <small>02 / SIMULATED RESPONSE</small>
          <div className="wire" key={rows.length}>
            {r
              ? r.hit
                ? "Cache → Response"
                : "Router → " + r.model
              : "Ready for a prompt"}
          </div>
          {r ? (
            <>
              <p className="stream" key={r.prompt + selected + rows.length}>
                {r.answer}
              </p>
              <h3>
                {r.input} in · {r.output} out · ${r.cost.toFixed(7)}
              </h3>
              <h3>
                {r.reason} · {r.ms} ms ·{" "}
                {r.settings.skip ? "BYPASS" : r.hit ? "HIT" : "MISS"}
              </h3>
              <details>
                <summary>Inspect response</summary>
                <pre>{JSON.stringify(r, null, 2)}</pre>
              </details>
              <div className="buttons">
                <Copy value={r.answer} />
                <a
                  download="response.json"
                  href={
                    "data:application/json," +
                    encodeURIComponent(JSON.stringify(r))
                  }
                >
                  Download ↓
                </a>
              </div>
            </>
          ) : (
            <p>
              Try a preset or enter your own text. This browser-only simulation
              uses the gateway classifier and sample answers.
            </p>
          )}
        </div>
      </div>
      {r && (
        <div className="buttons">
          <button
            disabled={selected >= rows.length - 1}
            onClick={() => selectRow(selected + 1)}
          >
            ← Older
          </button>
          <span>
            Request {rows.length - selected} / {rows.length}
          </span>
          <button
            disabled={selected === 0}
            onClick={() => selectRow(selected - 1)}
          >
            Newer →
          </button>
          <button onClick={() => run(r.prompt, false, r.settings)}>
            Replay prompt
          </button>
        </div>
      )}
      <div className="numbers">
        {["Requests", "Cache hits", "Spend", "Saved"].map((v, i) => (
          <div key={v}>
            {v}
            <b key={rows.length}>
              {
                [
                  rows.length,
                  rows.filter((x) => x.hit).length,
                  "$" + sum.toFixed(6),
                  "$" + (baseline - sum).toFixed(6),
                ][i]
              }
            </b>
          </div>
        ))}
      </div>
      <p>
        Last 20 simulations at run-time prices. Current USD per million input /
        output tokens · Reasoning {rates[5]} / {rates[6]} · Fast {rates[7]} /{" "}
        {rates[8]}. Edit rates in the calculator below.
      </p>
    </>
  );
}

export function Estimate() {
  const { rates: v, setRates: V } = useTrace();
  const labels = [
    "Monthly requests",
    "Input tokens / request",
    "Output tokens / request",
    "Fast share of misses (%)",
    "Cache hits (%)",
    "Baseline input ($/M)",
    "Baseline output ($/M)",
    "Fast input ($/M)",
    "Fast output ($/M)",
    "Monthly overhead ($)",
  ];
  const [draft, update] = useState(initial.map(String)),
    [message, notify] = useState("");
  const limit = (j: number) =>
    [1e9, 1e7, 1e7, 100, 100, 1e6, 1e6, 1e6, 1e6, 1e8][j];
  const valid = (s: string, j: number) =>
    s.trim() !== "" &&
    Number.isFinite(+s) &&
    +s >= 0 &&
    +s <= limit(j) &&
    (j >= 3 || Number.isInteger(+s));
  function change(values: string[]) {
    update(values);
    notify("");
    if (values.every(valid)) V(values.map(Number));
  }
  useEffect(() => {
    const raw = new URLSearchParams(location.search).get("estimate");
    if (raw === null) return;
    const values = raw.split(",");
    if (values.length === 10 && values.every(valid)) {
      update(values);
      V(values.map(Number));
    } else notify("Invalid shared estimate. Showing example values.");
  }, [V]);
  const [n, i, o, f, h, a, b, c, d, fee] = v,
    base = (n * (i * a + o * b)) / 1e6,
    after =
      (1 - h / 100) *
      ((1 - f / 100) * base + ((f / 100) * n * (i * c + o * d)) / 1e6),
    save = base - after - fee;
  const money = (x: number) =>
    x.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: Math.abs(x) < 0.01 ? 8 : 2,
    });
  const report = JSON.stringify(
    {
      inputs: Object.fromEntries(labels.map((l, j) => [l, v[j]])),
      currency: "USD",
      assumptions: "Constant volume, equal token counts, cache hits free",
      baseline: base,
      routed: after,
      fee,
      monthlySavings: save,
      annualSavings: save * 12,
    },
    null,
    2,
  );
  return (
    <div className="box duo">
      <div>
        <p>
          Illustrative USD rates per million tokens. Changing prices updates
          simulations for new requests.
        </p>
        {labels.map((l, j) => (
          <label key={l}>
            {l}
            <input
              type="number"
              min={0}
              max={limit(j)}
              step={j < 3 ? 1 : "any"}
              aria-invalid={!valid(draft[j], j)}
              value={draft[j]}
              onChange={(e) =>
                change(draft.map((x, k) => (j === k ? e.target.value : x)))
              }
            />
          </label>
        ))}
      </div>
      <div aria-live="polite">
        {!draft.every(valid) ? (
          <p role="alert">
            Enter{" "}
            {draft.findIndex((s, j) => !valid(s, j)) < 3
              ? "a whole number"
              : "a number"}{" "}
            between 0 and {limit(draft.findIndex((s, j) => !valid(s, j)))} for{" "}
            {labels[draft.findIndex((s, j) => !valid(s, j))]}.
          </p>
        ) : (
          <>
            <small>
              {save < 0
                ? "ESTIMATED EXTRA MONTHLY COST"
                : "ESTIMATED MONTHLY SAVINGS"}
            </small>
            <h2>{money(Math.abs(save))}</h2>
            <p>
              {money(Math.abs(save) * 12)} per year at constant volume ·{" "}
              {base
                ? ((Math.abs(save) * 100) / base).toFixed(1) +
                  "% " +
                  (save < 0 ? "increase" : "reduction")
                : "No baseline for a percentage"}
            </p>
            {["Baseline", "Routed + overhead"].map((s, j) => (
              <div key={s}>
                <h3>
                  {s} · {money(j ? after + fee : base)}
                </h3>
                <meter
                  aria-label={s}
                  max={Math.max(base, after + fee, 1)}
                  value={j ? after + fee : base}
                />
              </div>
            ))}
            <p>
              Assumes equal token counts across routes and free cache hits.
              Break-even volume is{" "}
              {base > after
                ? Math.max(
                    1,
                    Math.ceil((fee * n) / (base - after)),
                  ).toLocaleString("en-US") + " requests"
                : "unavailable at these rates"}
              .
            </p>
            <div className="buttons">
              <Projection
                base={base}
                after={after}
                cache={(base * h) / 100}
                fee={fee}
              />
              <button
                onClick={async () => {
                  const url =
                    location.origin + "/?estimate=" + v.join(",") + "#estimate";
                  try {
                    await navigator.clipboard.writeText(url);
                    notify("Estimate link copied");
                  } catch {
                    notify(url);
                  }
                }}
              >
                Share estimate
              </button>
              <a
                download="estimate.json"
                href={"data:application/json," + encodeURIComponent(report)}
              >
                Download ↓
              </a>
            </div>
          </>
        )}
        <p role="status" style={{ overflowWrap: "anywhere" }}>
          {message}
        </p>
        <button onClick={() => change(initial.map(String))}>
          Reset estimate
        </button>
      </div>
    </div>
  );
}
import { snippets } from "./snippets";
const examples = {
  ...snippets,
  JavaScript:
    'const response = await fetch("https://your-domain.com/api/v1/chat/completions", {\n  method: "POST",\n  headers: { "Content-Type": "application/json", Authorization: "Bearer " + process.env.TOKENGATE_API_KEY },\n  body: JSON.stringify({model:"tokengate",messages:[{role:"user",content:"Hello"}]})\n});\nconsole.log(await response.json());',
  TypeScript:
    'import OpenAI from "openai";\nconst client = new OpenAI({\n  baseURL: "https://your-domain.com/api/v1",\n  apiKey: process.env.TOKENGATE_API_KEY\n});\nconst result = await client.chat.completions.create({\n  model: "tokengate",\n  messages: [{ role: "user", content: "Hello" }]\n});',
  Python:
    'from openai import OpenAI\nimport os\nclient = OpenAI(\n    base_url="https://your-domain.com/api/v1",\n    api_key=os.environ["TOKENGATE_API_KEY"]\n)\nresult = client.chat.completions.create(\n    model="tokengate",\n    messages=[{"role":"user", "content":"Hello"}]\n)',
  cURL: `curl https://your-domain.com/api/v1/chat/completions \\
 -H "Authorization: Bearer $TOKENGATE_API_KEY" \\
 -H "Content-Type: application/json" \\
 -d '{"model":"tokengate","messages":[{"role":"user","content":"Hello"}]}'`,
};
export function Code() {
  const [size, Size] = useState(14),
    [wrap, Wrap] = useState(true),
    [lang, F] = useState("TypeScript"),
    code = examples[lang as keyof typeof examples];
  return (
    <div className="box">
      <div className="buttons">
        {[
          "TypeScript",
          "JavaScript",
          "Python",
          "cURL",
          ...Object.keys(snippets),
        ].map((l) => (
          <button key={l} aria-pressed={lang === l} onClick={() => F(l)}>
            {l}
          </button>
        ))}
        <Copy value={code} />
        <button onClick={() => Wrap(!wrap)} aria-pressed={wrap}>
          Wrap
        </button>
        <button onClick={() => Size(size === 18 ? 12 : size + 2)}>
          Aa {size}
        </button>
        <button
          onClick={async () => {
            const { zipSync, strToU8 } = await import("fflate");
            const ext: Record<string, string> = {
              JavaScript: "mjs",
              TypeScript: "ts",
              Go: "go",
              PHP: "php",
              Python: "py",
              Java: "java",
              Rust: "rs",
              Ruby: "rb",
              "C#": "cs",
              cURL: "sh",
            };
            const archive = zipSync(
              Object.fromEntries(
                Object.entries(examples).map(([lang, c]) => [
                  "example." + ext[lang],
                  strToU8(c),
                ]),
              ),
            );
            const a = document.createElement("a");
            a.download = "tokengate-examples.zip";
            a.href = URL.createObjectURL(new Blob([new Uint8Array(archive)]));
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 5000);
          }}
        >
          All examples ↓ ZIP
        </button>
      </div>
      <pre
        key={lang}
        className="editor"
        style={{
          fontSize: size,
          whiteSpace: wrap ? "pre-wrap" : "pre",
          overflow: "auto",
        }}
      >
        {code.split("\n").map((l, i) => (
          <div key={i} style={{ animationDelay: i * 55 + "ms" }}>
            <span>{String(i + 1).padStart(2, "0")} </span>
            {l}
          </div>
        ))}
      </pre>
      <a
        download={lang + ".txt"}
        href={"data:text/plain," + encodeURIComponent(code)}
      >
        Download snippet ↓
      </a>
      <a href="/docs">Read the integration guide →</a>
    </div>
  );
}
