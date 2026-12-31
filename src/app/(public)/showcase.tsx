"use client";
import { useState } from "react";
import { price, useTrace } from "./trace";
export function Split() {
  const [pct, P] = useState(48),
    [volume, V] = useState(10000);
  const { rates } = useTrace();
  const baseline = volume * price(rates, 800, 250),
    cost = baseline * 0.25 + volume * 0.5 * price(rates, 800, 250, true);
  return (
    <section id="before">
      <small>WORKLOAD SIMULATOR / EXAMPLE PRICES</small>
      <h2>What changes with routing?</h2>
      <div className="box duo">
        <div>
          <p>
            Try a workload with 50% routine prompts, 25% cache hits and 25%
            complex requests.
          </p>
          <label>
            Monthly requests · {volume.toLocaleString("en-US")}
            <input
              type="range"
              min="1000"
              max="100000"
              step="1000"
              value={volume}
              onChange={(e) => V(+e.target.value)}
            />
          </label>
          <div className="totals">
            {[baseline, cost, baseline - cost].map((v, i) => (
              <div key={i}>
                {
                  [
                    "Direct",
                    "Routed",
                    cost > baseline ? "Added cost" : "Saved",
                  ][i]
                }
                <b key={v}>${Math.abs(v).toFixed(2)}</b>
              </div>
            ))}
          </div>
          <span>
            800 input and 250 output tokens per request. Uses calculator rates
            and free cache hits. Excludes hosting.
          </span>
        </div>
        <div>
          <div
            className="splitter"
            onPointerDown={(e) =>
              e.currentTarget.setPointerCapture(e.pointerId)
            }
            onPointerMove={(e) => {
              if (e.buttons) {
                const r = e.currentTarget.getBoundingClientRect();
                P(
                  Math.round(
                    Math.max(
                      0,
                      Math.min(100, (100 * (e.clientX - r.left)) / r.width),
                    ),
                  ),
                );
              }
            }}
          >
            {["Direct API", "TokenGate"].map((name, i) => (
              <div
                key={name}
                style={{ clipPath: i ? "inset(0 0 0 " + pct + "%)" : "none" }}
              >
                <strong>{name}</strong>
                {["FAQ", "Summary", "Repeat", "Design"].map((v, j) => (
                  <div key={v}>
                    {v}
                    <i />
                    <span>
                      {i ? ["Fast", "Fast", "Cache", "Strong"][j] : "Strong"}
                    </span>
                  </div>
                ))}
              </div>
            ))}
            <b style={{ left: pct + "%" }} />
          </div>
          <label>
            Reveal direct vs routed requests
            <input
              type="range"
              value={pct}
              onChange={(e) => P(+e.target.value)}
            />
          </label>
        </div>
      </div>
    </section>
  );
}
export function Mini({ index: i }: { index: number }) {
  return (
    <svg className={"mini mini" + i} aria-hidden viewBox="0 0 300 88">
      {i === 0 ? (
        [-1, 0, 1].map((n) => (
          <path
            key={n}
            d={
              "M8 44 H86 Q120 44 141 " +
              (44 + n * 18) +
              " T215 " +
              (44 + n * 30) +
              " H290"
            }
          />
        ))
      ) : i === 1 ? (
        [0, 1, 2].map((n) => (
          <ellipse key={n} cx="150" cy={25 + n * 18} rx="73" ry="17" />
        ))
      ) : i === 2 ? (
        Array.from({ length: 16 }, (_, j) => (
          <rect
            key={j}
            x={16 + j * 17}
            y={64 - j * 3 + Math.round(Math.sin(j * 2) * 11)}
            width="10"
            height={80 - (64 - j * 3 + Math.round(Math.sin(j * 2) * 11))}
            rx="3"
            style={{ animationDelay: j * 100 + "ms" }}
          />
        ))
      ) : i === 3 ? (
        <>
          <path d="M150 6L189 18Q189 68 150 82Q111 68 111 18Z" />
          <path d="M134 43L146 55L168 30" />
        </>
      ) : i === 4 ? (
        [0, 1, 2].map((n) => (
          <rect
            key={n}
            x="15"
            y={10 + n * 26}
            width={250 - n * 62}
            height="12"
            rx="6"
            style={{ animationDelay: n * 300 + "ms" }}
          />
        ))
      ) : (
        <text x="10" y="50" fill="currentColor" fontSize="18">
          $ route --auto ▋
        </text>
      )}
    </svg>
  );
}
const examples = [
  [
    "What is an API?",
    "A contract for communicating between programs.",
    "An API defines the requests one program can make of another and the results it can expect. A weather service might accept a city and return a forecast.",
  ],
  [
    "Design a rate limiter",
    "Use a per-user counter with an expiry and reject excess calls.",
    "Use token buckets keyed by tenant. Atomically refill and debit in Redis. Return 429 with Retry-After on exhaustion. Monitor false rejections and test concurrent bursts.",
  ],
  [
    "Summarize a cache hit",
    "The answer was already stored.",
    "A matching response was served from storage, avoiding another generation request.",
  ],
];
export function Blind() {
  const [choice, C] = useState(0),
    [vote, V] = useState(-1),
    [reverse, R] = useState(false);
  return (
    <div className="box blind">
      <small>BLIND REVIEW · ILLUSTRATIVE ANSWERS</small>
      <h3>Which response would you ship?</h3>
      <div className="buttons">
        {examples.map(([s], i) => (
          <button
            key={s}
            aria-pressed={i === choice}
            onClick={() => {
              C(i);
              V(-1);
              R(Math.random() > 0.5);
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="duo">
        {[0, 1].map((i) => {
          const j = reverse ? 1 - i : i;
          return (
            <button
              className="answercard"
              key={choice + "-" + i}
              aria-pressed={vote === i}
              onClick={() => V(i)}
            >
              <small>
                {vote < 0
                  ? "RESPONSE " + (i ? "B" : "A")
                  : j
                    ? "DETAILED SAMPLE"
                    : "SHORT SAMPLE"}
              </small>
              <p>{examples[choice][j + 1]}</p>
            </button>
          );
        })}
      </div>
      <div className="buttons">
        <button
          onClick={() => {
            V(-1);
            R(!reverse);
          }}
        >
          Shuffle & retry
        </button>
        <a href="/compare">Compare configured models ↗</a>
      </div>
      <p>
        {vote < 0
          ? "Choose an answer to reveal the sample style."
          : "You picked the " +
            ((reverse ? 1 - vote : vote) ? "detailed" : "short") +
            " answer."}{" "}
        These examples are written for this exercise. No model quality scores
        are inferred.
      </p>
    </div>
  );
}
export function Orbit() {
  const [pick, P] = useState(0);
  return (
    <div className="constellation">
      <div className="system">
        <div className="hub">TG</div>
        {["SDK", "HTTP", "Redis", "Vercel", "Next.js", "Python"].map((s, i) => (
          <button
            key={s}
            aria-pressed={pick === i}
            onClick={() => P(i)}
            style={{
              left: (50 + 39 * Math.cos((i * Math.PI) / 3)).toFixed(2) + "%",
              top: (50 + 39 * Math.sin((i * Math.PI) / 3)).toFixed(2) + "%",
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <div>
        <small>INTEGRATION MAP</small>
        <h2>From client to gateway.</h2>
        <p key={pick}>
          {
            [
              "Point your OpenAI SDK at the gateway base URL.",
              "Send JSON over HTTPS using a server-side bearer key.",
              "Share cached responses and quota counters across server instances.",
              "Deploy the Next.js project with server-only environment variables.",
              "Keep your provider key in the server runtime.",
              "Use the OpenAI Python client with base_url set to the gateway.",
            ][pick]
          }
        </p>
        <a href="#integrations">Browse setup guides ↓</a>
      </div>
    </div>
  );
}
