"use client";
import { useState, useEffect, useRef } from "react";
import { price, useTrace } from "./trace";
import { classify, tokens } from "@/lib/classify";

const flow = [
  [
    "Connect",
    "Send text messages to /api/v1/chat/completions. The gateway verifies access before accepting a private request.",
  ],
  [
    "Validate",
    "Check request size, text fields, routing mode and output limits. Apply minute and daily quotas.",
  ],
  [
    "Analyze",
    "Inspect length, conversation depth, code fences, JSON and reasoning keywords.",
  ],
  [
    "Route",
    "Choose the fast or reasoning model. Explicit mode overrides the automatic decision.",
  ],
  [
    "Cache",
    "Look for an exact match using the selected model and generation settings. Hits skip generation.",
  ],
  [
    "Measure",
    "Record usage, latency and the estimated cost relative to the strong route.",
  ],
];
export function Journey({ paused }: { paused: boolean }) {
  const [step, S] = useState(0),
    [hit, H] = useState(false),
    [auto, A] = useState(false);
  const trace = useTrace().runs[0];
  useEffect(() => {
    if (trace) H(trace.lane === 2);
  }, [trace]);
  const area = useRef<HTMLElement>(null);
  useEffect(() => {
    if (paused || !auto) return;
    const id = setInterval(() => {
      const r = area.current?.getBoundingClientRect();
      if (r && !document.hidden && r.bottom > 0 && r.top < innerHeight)
        S((n) => (n + 1) % 6);
    }, 2400);
    return () => clearInterval(id);
  }, [auto, paused]);
  useEffect(() => {
    if (paused || auto) return;
    const scroll = () => {
      const r = area.current?.getBoundingClientRect();
      if (r && r.top <= 0 && r.bottom >= innerHeight && r.height > innerHeight)
        S(Math.min(5, Math.floor((-6 * r.top) / (r.height - innerHeight))));
    };
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, [auto, paused]);
  return (
    <section ref={area} className="journey" id="features">
      <div className="pin">
        <small>01 / REQUEST EXPLORER</small>
        <h2>Follow a request.</h2>
        <div className="duo">
          <div>
            <div className="buttons">
              {flow.map(([s], i) => (
                <button
                  key={s}
                  aria-pressed={step === i}
                  onClick={() => {
                    A(false);
                    S(i);
                  }}
                >
                  {i + 1} · {s}
                </button>
              ))}
            </div>
            <div key={step} className="caption">
              <h3>{flow[step][0]}</h3>
              <p>{flow[step][1]}</p>
            </div>
            <div className="buttons">
              <button disabled={paused} onClick={() => A(!auto)}>
                {auto ? "Pause tour" : "Play tour"}
              </button>
              <button onClick={() => H(!hit)}>
                {hit ? "Cache hit" : "Cache miss"} ⇄
              </button>
              <a href="#demo">Skip to demo ↓</a>
            </div>
          </div>
          <div className="box graph">
            {trace && (
              <p>
                {trace.reason} · ~{trace.input} input tokens
              </p>
            )}
            <svg
              viewBox="0 0 440 290"
              role="img"
              aria-label="Request flow from access checks through cache and model to metrics"
            >
              {[
                "M70 50H220",
                "M220 50H370",
                "M370 50V145",
                "M370 145H220",
                hit ? "M220 145V245" : "M220 145H70V245H220",
              ].map((d, i) => (
                <path
                  key={d}
                  d={d}
                  fill="none"
                  strokeWidth="3"
                  stroke={i < step ? "#ac94ff" : "#44395e"}
                />
              ))}
              {[...flow.map((a) => a[0]), trace ? trace.model : "Provider"].map(
                (s, i) => (
                  <g
                    key={s}
                    transform={
                      "translate(" +
                      [70, 220, 370, 370, 220, 220, 70][i] +
                      "," +
                      [50, 50, 50, 145, 145, 245, 145][i] +
                      ")"
                    }
                  >
                    <rect
                      x="-57"
                      y="-22"
                      width="114"
                      height="44"
                      rx="12"
                      fill={step === i ? "#7b51ec" : "#171527"}
                      stroke={
                        step >= i || (i === 6 && !hit && step === 5)
                          ? "#b396ff"
                          : "#40365c"
                      }
                    />
                    <text
                      fill="#f6f1ff"
                      textAnchor="middle"
                      y="5"
                      fontSize="15"
                    >
                      {s}
                    </text>
                  </g>
                ),
              )}
            </svg>
            <small>
              {hit ? "HIT / SKIP PROVIDER" : "MISS / GENERATE RESPONSE"}
            </small>
          </div>
        </div>
      </div>
    </section>
  );
}
export function CompareLab() {
  const [q, Q] = useState("Architect an API gateway"),
    [volume, V] = useState(10000),
    [hits, H] = useState(25),
    [output, O] = useState(180);
  const { rates } = useTrace();
  const c = classify([{ role: "user", content: q }], "auto"),
    input = tokens(q) + 6,
    base = price(rates, input, output) * volume,
    fast = price(rates, input, output, true) * volume;
  const data = [
    ["Direct strong", base, 810],
    ["Direct fast", fast, 215],
    [
      "Auto + cache",
      (c.tier === "SIMPLE" ? fast : base) * (1 - hits / 100),
      Math.round(
        (c.tier === "SIMPLE" ? 215 : 810) * (1 - hits / 100) +
          (12 * hits) / 100,
      ),
    ],
  ] as const;
  return (
    <section id="compare">
      <small>ROUTE COMPARISON / SIMULATION</small>
      <h2>Same prompt, different trade-offs.</h2>
      <div className="box duo">
        <div>
          <label>
            Example prompt
            <input
              value={q}
              maxLength={3000}
              onChange={(e) => Q(e.target.value)}
            />
          </label>
          <div className="buttons">
            {["What is an API?", "Debug a cache miss"].map((v) => (
              <button key={v} onClick={() => Q(v)}>
                {v}
              </button>
            ))}
          </div>
          {[volume, hits, output].map((n, i) => (
            <label key={i}>
              {["Monthly requests", "Cache hit rate (%)", "Output tokens"][i]} ·{" "}
              {n}
              <input
                type="range"
                min={i === 0 ? 100 : 0}
                max={[100000, 100, 2048][i]}
                step={i === 0 ? 100 : 1}
                value={n}
                onChange={(e) => [V, H, O][i](+e.target.value)}
              />
            </label>
          ))}
        </div>
        <div>
          <small>
            {c.selectedModel} / {c.reason}
          </small>
          {data.map(([s, cost, ms]) => (
            <div key={s}>
              <h3>
                {s} · ${cost.toFixed(3)}
              </h3>
              <div className="track">
                <div
                  style={{
                    width: (100 * cost) / Math.max(fast, base, 1e-12) + "%",
                  }}
                />
              </div>
              <span>{ms} ms simulated average</span>
            </div>
          ))}
          <a
            download="comparison.csv"
            href={
              "data:text/csv," +
              encodeURIComponent(
                "Route,USD,Simulated ms\n" +
                  data.map((a) => a.join(",")).join("\n"),
              )
            }
          >
            Export CSV ↓
          </a>
        </div>
      </div>
      <p>
        Uses calculator prices and sample latencies of 12, 215 and 810 ms. Test
        output quality separately in the{" "}
        <a style={{ display: "inline" }} href="/compare">
          workspace comparison ↗
        </a>
      </p>
    </section>
  );
}
export function Console() {
  const [cmd, C] = useState("route Explain an API"),
    [history, R] = useState<string[]>([]),
    [index, I] = useState(0);
  return (
    <form
      className="box console"
      onSubmit={(e) => {
        e.preventDefault();
        const text = cmd.slice(6),
          r = classify([{ role: "user", content: text }], "auto");
        R(
          cmd === "clear"
            ? []
            : [
                "$ " +
                  cmd +
                  "\n" +
                  (cmd.startsWith("route ") && text
                    ? r.selectedModel +
                      " · " +
                      r.reason +
                      " · ~" +
                      tokens(text) +
                      " tokens"
                    : "Commands: route <prompt> / help / clear"),
                ...history,
              ].slice(0, 6),
        );
        I(0);
        C("");
      }}
    >
      <small>LOCAL TERMINAL / SIMULATION</small>
      <pre>
        {history.slice().reverse().join("\n") ||
          "Type route followed by a prompt. Use ↑ to recall a command."}
      </pre>
      <div className="buttons">
        <input
          aria-label="Terminal command"
          value={cmd}
          maxLength={500}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" && history.length) {
              e.preventDefault();
              C(history[index].split("\n")[0].slice(2));
              I((index + 1) % history.length);
            }
          }}
          onChange={(e) => C(e.target.value)}
        />
        <button>Run ↵</button>
      </div>
    </form>
  );
}
export function Directory() {
  const [q, Q] = useState("");
  const items = [
    [
      "OpenAI SDK",
      "Set baseURL to your gateway’s /api/v1 endpoint. Use the gateway key on your server.",
    ],
    [
      "Python",
      "Install openai and configure base_url. See the Python example above.",
    ],
    [
      "Next.js",
      "Use a server route to call the gateway. Never put secrets in NEXT_PUBLIC variables.",
    ],
    [
      "Upstash Redis",
      "Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN for shared quotas, cache and telemetry.",
    ],
    [
      "Vercel",
      "Import the Next.js repository and configure mock mode for a public demo.",
    ],
    [
      "HTTP API",
      "POST text messages as JSON. Inspect the X-TokenGate-Model and X-TokenGate-Cache response headers.",
    ],
  ].filter((a) => a.join(" ").toLowerCase().includes(q.toLowerCase()));
  return (
    <section id="integrations">
      <small>DEVELOPER RESOURCES</small>
      <h2>Connect your stack.</h2>
      <input
        type="search"
        aria-label="Search integrations"
        value={q}
        onChange={(e) => Q(e.target.value)}
        placeholder="Search setup guides…"
      />
      <div className="directory">
        {items.map(([s, d]) => (
          <details key={s}>
            <summary>{s}</summary>
            <p>{d}</p>
            <a href="#code">View quickstart ↑</a>
          </details>
        ))}
      </div>
      {!items.length && <p>No matching guide.</p>}
    </section>
  );
}
export function Projection({
  base,
  after,
  fee,
  cache,
}: {
  base: number;
  after: number;
  fee: number;
  cache: number;
}) {
  const [growth, G] = useState(0);
  const rows = Array.from({ length: 12 }, (_, i) => [
    i + 1,
    base * (1 + growth / 100) ** i,
    after * (1 + growth / 100) ** i + fee,
  ]);
  const total = rows.reduce((s, a) => s + a[1] - a[2], 0);
  return (
    <details>
      <summary>12-month forecast & exports</summary>
      <label>
        Monthly request growth · {growth}%
        <input
          type="range"
          max="25"
          value={growth}
          onChange={(e) => G(+e.target.value)}
        />
      </label>
      <div className="bars">
        {rows.map(([m, b, a]) => (
          <i
            key={m}
            tabIndex={0}
            data-value={"$" + (b - a).toFixed(2)}
            aria-label={"Month " + m + " savings " + (b - a).toFixed(2)}
            style={{
              height:
                (Math.abs(b - a) /
                  Math.max(1, ...rows.map((r) => Math.abs(r[1] - r[2])))) *
                  100 +
                "%",
              background: b < a ? "#fb7185" : undefined,
            }}
          />
        ))}
      </div>
      <p>
        Projected savings ${total.toFixed(2)} · Month one cache $
        {cache.toFixed(2)} · Routing ${(base - after - cache).toFixed(2)} before
        overhead. Red bars represent added cost.
      </p>
      <div className="buttons">
        <a
          download="forecast.csv"
          href={
            "data:text/csv," +
            encodeURIComponent(
              "Month,Baseline USD,Routed with overhead USD\n" +
                rows.map((a) => a.join(",")).join("\n"),
            )
          }
        >
          CSV ↓
        </a>
        <button onClick={() => window.print()}>Print / PDF</button>
      </div>
    </details>
  );
}
