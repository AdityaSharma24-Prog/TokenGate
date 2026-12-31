"use client";
import { Signal, samples, Forecast } from "./signal";
import { Timeline, Mix } from "./pulse";
import { Engine, Inspector, Spark, Breakdown } from "./instruments";
import { Flow } from "./flow";
import { useState, useRef } from "react";
import Link from "next/link";
import {
  Activity,
  Coins,
  Database,
  Zap,
  ArrowUpRight,
  Download,
} from "lucide-react";
import type { Entry } from "@/lib/telemetry";
import { useConsole, download } from "./frame";
const usd = (n: number) =>
  "$" +
  n
    .toFixed(n === 0 || Math.abs(n) >= 1 ? 2 : 8)
    .replace(/(\.\d\d\d*?)0+$/, "$1");
const sum = (
  rows: Entry[],
  key: "cost" | "baseline" | "input" | "output" | "latency",
) => rows.reduce((a, b) => a + b[key], 0);
function Graph({ rows }: { rows: Entry[] }) {
  const [key, K] = useState<"latency" | "cost" | "input" | "output">("latency"),
    [spot, H] = useState(-1);
  const [limit, limitTo] = useState(60);
  const points = rows.slice(0, limit).reverse(),
    max = Math.max(...points.map((r) => r[key]), 0.000000001);
  const x = (i: number) =>
      points.length === 1 ? 320 : 8 + (624 * i) / (points.length - 1),
    y = (r: Entry) => 176 - (r[key] / max) * 150;
  const path = points
    .map((r, i) => (i ? "L" : "M") + x(i) + " " + y(r))
    .join(" ");
  const idx = spot >= 0 && spot < points.length ? spot : points.length - 1,
    r = points[idx];
  return (
    <article>
      <div className="line">
        <h2>Request trend</h2>
        <select
          aria-label="Chart range"
          value={limit}
          onChange={(e) => limitTo(+e.target.value)}
        >
          {[15, 60, 250, 1000].map((n) => (
            <option key={n} value={n}>
              Last {n}
            </option>
          ))}
        </select>
        <select
          aria-label="Chart metric"
          value={key}
          onChange={(e) => K(e.target.value as typeof key)}
        >
          {["latency", "cost", "input", "output"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      {r ? (
        <>
          <p>
            {new Date(r.time).toLocaleTimeString()} ·{" "}
            {key === "cost"
              ? usd(r.cost)
              : r[key] + (key === "latency" ? " ms" : " tokens")}{" "}
            · {r.model}
          </p>
          <svg
            className="trend"
            role="img"
            aria-label={
              "Last " +
              points.length +
              " requests by " +
              key +
              ". Use arrow keys to inspect"
            }
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowRight")
                H(
                  Math.min(
                    points.length - 1,
                    Math.max(0, idx + (e.key === "ArrowLeft" ? -1 : 1)),
                  ),
                );
            }}
            viewBox="0 0 640 190"
            onPointerLeave={() => H(-1)}
            onPointerMove={(e) => {
              const b = e.currentTarget.getBoundingClientRect();
              H(
                Math.round(
                  ((e.clientX - b.left) / b.width) * (points.length - 1),
                ),
              );
            }}
          >
            <defs>
              <linearGradient id="fillTrend" x2="0" y2="1">
                <stop stopColor="var(--v)" stopOpacity=".38" />
                <stop offset="1" stopColor="var(--v)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[26, 76, 126, 176].map((n) => (
              <path
                key={n}
                d={"M0 " + n + "h640"}
                stroke="#ffffff20"
                strokeDasharray="4 5"
              />
            ))}
            <path
              d={path + " L" + x(points.length - 1) + " 176 L" + x(0) + " 176Z"}
              fill="url(#fillTrend)"
            />
            <path
              key={key}
              className="draw"
              d={path}
              stroke="var(--v)"
              fill="none"
              strokeWidth={3}
              pathLength="1"
            />
            <path d={"M" + x(idx) + " 0V180"} stroke="#aaa5" />
            <circle
              cx={x(idx)}
              cy={y(r)}
              r="6"
              fill="var(--v)"
              stroke="white"
            />
          </svg>
          <span>Oldest → newest · last {points.length} in selection</span>
        </>
      ) : (
        <Flow />
      )}
    </article>
  );
}
export default function Monitor() {
  const [sample, setSample] = useState(false);
  const {
    data: source,
    error,
    path,
    prefs,
    save,
    stamp,
    mock,
    pins,
    pin,
  } = useConsole();
  const dashboard = path === "dashboard";
  const demo = dashboard && sample;
  const d =
    demo && source ? { ...source, rows: samples(source, stamp) } : source;
  const [volume, X] = useState(10000);
  const [from, From] = useState(""),
    [to, To] = useState(""),
    [minMs, Ms] = useState(0),
    [minCost, Cost] = useState(0);
  const [q, Q] = useState(""),
    [hours, T] = useState(0),
    [cache, C] = useState("All"),
    [model, M] = useState(""),
    [size, Z] = useState(20),
    [sort, S] = useState("Newest"),
    [selected, A] = useState<Entry>();
  const drawer = useRef<HTMLDialogElement>(null);
  const thresholds = (
    <article>
      <h2>Local alert thresholds</h2>
      {(["budget", "slow"] as const).map((k) => (
        <label key={k}>
          {k === "budget" ? "Retained spend in USD" : "Slow request in ms"} ·
          zero disables
          <input
            type="number"
            min="0"
            step="any"
            value={prefs[k]}
            onChange={(e) => save({ [k]: Math.max(0, +e.target.value) })}
          />
        </label>
      ))}
      <p>Browser preferences only. These alerts do not block spending.</p>
    </article>
  );
  if (path === "settings")
    return (
      <div className="pair">
        <article>
          <h2>Appearance & polling</h2>
          <label>
            Surface theme
            <select
              value={prefs.theme}
              onChange={(e) => save({ theme: e.target.value })}
            >
              {["Midnight", "Ocean", "Carbon", "Nebula", "High contrast"].map(
                (t) => (
                  <option key={t}>{t}</option>
                ),
              )}
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={prefs.privacy}
              onChange={() => save({ privacy: !prefs.privacy })}
            />{" "}
            Hide financial KPI values
          </label>
          <label>
            Sidebar width · {prefs.width}px
            <input
              type="range"
              min="216"
              max="300"
              value={prefs.width}
              onChange={(e) => save({ width: +e.target.value })}
            />
          </label>
          <label>
            Motion quality{" "}
            <select
              value={prefs.intensity}
              onChange={(e) => save({ intensity: e.target.value })}
            >
              {["Eco", "Balanced", "Cinematic"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={prefs.engine}
              onChange={() => save({ engine: !prefs.engine })}
            />{" "}
            Show dashboard routing engine
          </label>
          <label>
            Accent
            <select
              value={prefs.accent}
              onChange={(e) => save({ accent: e.target.value })}
            >
              {Object.entries({
                Violet: "#b59aff",
                Ice: "#69dcff",
                Nebula: "#e9a6fe",
                Ocean: "#65c3ff",
                Amber: "#f8c772",
                Aurora: "#65e8bd",
                Graphite: "#d5d6df",
              }).map(([n, v]) => (
                <option value={v} key={v}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Update interval
            <select
              value={prefs.interval}
              onChange={(e) => save({ interval: +e.target.value })}
            >
              {[3, 5, 15, 30, 60].map((n) => (
                <option key={n} value={n}>
                  {n} seconds
                </option>
              ))}
            </select>
          </label>
          {(["motion", "compact"] as const).map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={prefs[k]}
                onChange={() => save({ [k]: !prefs[k] })}
              />{" "}
              {k === "motion" ? "Enable animations" : "Compact panels"}
            </label>
          ))}
          <p>Ctrl K searches pages. Ctrl B toggles navigation.</p>
        </article>
        {thresholds}
      </div>
    );
  if (!d)
    return (
      <article role="status">
        {error ? "Metrics unavailable. Try Refresh." : "Loading workspace…"}
      </article>
    );
  const models = Array.from(
    new Set([d.cheap, d.strong, ...d.rows.map((r) => r.model)]),
  );
  const matching = d.rows.filter(
    (r) =>
      (!from || r.time >= new Date(from).getTime()) &&
      (!to || r.time <= new Date(to).getTime() + 59999) &&
      r.cost >= minCost &&
      r.latency >= minMs &&
      (!model || r.model === model) &&
      (cache === "All" || r.hit === (cache === "Hits")) &&
      [r.model, r.requestId, r.reason]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const rows = matching.filter(
    (r) => !hours || stamp - r.time <= hours * 3600000,
  );
  const n = rows.length,
    hits = rows.filter((r) => r.hit),
    cost = sum(rows, "cost"),
    base = sum(rows, "baseline"),
    saved = base - cost,
    lat = rows.map((r) => r.latency).sort((a, b) => a - b),
    pct = (p: number) => lat[Math.ceil(p * n) - 1] ?? 0;
  const stats = {
    requests: n,
    cost,
    base,
    saved,
    cacheSavings: sum(hits, "baseline"),
    input: sum(rows, "input"),
    output: sum(rows, "output"),
    avgMs: Math.round(sum(rows, "latency") / (n || 1)),
    p50: pct(0.5),
    p95: pct(0.95),
    p99: pct(0.99),
  };
  const exportJson = () =>
    download(
      JSON.stringify({ sample: demo, mock, stamp, stats, rows }, null, 2),
    );
  const cards = [
    ["Requests", n, Activity, "logs"],
    ["Estimated spend", usd(cost), Coins, "costs"],
    [
      "Savings",
      base ? ((saved * 100) / base).toFixed(1) + "%" : "—",
      ArrowUpRight,
      "costs",
    ],
    [
      "Cache hits",
      n ? ((100 * hits.length) / n).toFixed(1) + "%" : "—",
      Database,
      "cache",
    ],
    ["P95 latency", n ? stats.p95 + " ms" : "—", Zap, "analytics"],
  ] as const;
  if (path === "status")
    return (
      <article>
        <h2>Metrics connection</h2>
        <p>
          {error ||
            "Last successful refresh · " + new Date(stamp).toLocaleString()}
        </p>
        <p>
          {d.redis
            ? "Redis configured · availability not probed"
            : "In-memory history · resets on restart"}
        </p>
        <p>
          {mock ? "Simulation only" : "Gateway in live mode"} · Upstream
          availability is not probed.
        </p>
        <Link href="/logs">Inspect requests ↗</Link>
      </article>
    );
  if (path === "models")
    return (
      <div className="pair">
        {[d.cheap, d.strong].map((m, i) => {
          const list = d.rows.filter((r) => r.model === m);
          return (
            <article key={i}>
              <small>{i ? "REASONING" : "FAST"}</small>
              <h2>{m}</h2>
              <p>
                Input / output per million · {d.rates[m].map(usd).join(" / ")}
              </p>
              <p>
                {list.length} requests · {usd(sum(list, "cost"))}
              </p>
              <Link href="/compare">Compare routes ↗</Link>
            </article>
          );
        })}
      </div>
    );
  if (path === "integrations")
    return (
      <article>
        <h2>OpenAI-compatible REST</h2>
        <p>
          Set TOKENGATE_KEY to your gateway key for protected deployments. This
          example calls the configured gateway.
        </p>
        <pre>
          {'curl "' +
            locationSafe() +
            '/api/v1/chat/completions" -H "Content-Type: application/json" -H "Authorization: Bearer $TOKENGATE_KEY" -d ' +
            String.fromCharCode(39) +
            JSON.stringify({
              router_mode: "auto",
              messages: [{ role: "user", content: "Explain an API" }],
            }) +
            String.fromCharCode(39)}
        </pre>
        <Link href="/docs">SDK examples ↗</Link>
      </article>
    );
  if (path === "providers")
    return (
      <article>
        <h2>OpenAI-compatible upstream</h2>
        <p>
          {mock
            ? "Mock mode · no upstream traffic"
            : "Live mode · requests may incur charges"}
        </p>
        <p>
          Fast · {d.cheap} / Reasoning · {d.strong}
        </p>
        <p>
          Configure OPENAI_BASE_URL, OPENAI_API_KEY, CHEAP_MODEL and
          STRONG_MODEL on the server. Redeploy to apply changes.
        </p>
        <Link href="/models">Model catalog ↗</Link>
      </article>
    );
  if (path === "onboarding")
    return (
      <div className="pair">
        <article>
          <h2>Gateway configuration</h2>
          <p>
            {mock
              ? "Simulated completions · no upstream calls"
              : "Live gateway · provider calls may incur charges"}
          </p>
          <p>
            Cache {d.cache ? "enabled" : "off"} ·{" "}
            {d.redis
              ? "Redis configured with memory fallback"
              : "Process memory only"}
          </p>
          <p>Prices per million input / output tokens</p>
          {[d.cheap, d.strong].map((m, i) => (
            <div className="line" key={i}>
              <strong>
                {i ? "Reasoning" : "Fast"} · {m}
              </strong>
              <span>{d.rates[m].map(usd).join(" / ")}</span>
            </div>
          ))}
          <p>
            Provider credentials and pricing are managed by the deployment
            operator.
          </p>
        </article>
        <article>
          <h2>Connect your application</h2>
          <p>1. Test a route and inspect its response.</p>
          <Link href="/playground">Open playground ↗</Link>
          <p>2. Point your compatible client at the gateway.</p>
          <pre>{locationSafe()}/api/v1</pre>
          <Link href="/docs">Integration guide ↗</Link>
          <p>3. Verify your first request.</p>
          <Link href="/logs">{d.rows.length} retained requests ↗</Link>
        </article>
      </div>
    );
  const sorted = [...rows].sort((a, b) =>
    sort === "Pinned first"
      ? Number(pins.includes(b.requestId)) - Number(pins.includes(a.requestId))
      : sort === "Tokens"
        ? b.input + b.output - a.input - a.output
        : sort === "Spend"
          ? b.cost - a.cost
          : sort === "Latency"
            ? b.latency - a.latency
            : b.time - a.time,
  );
  const slow = prefs.slow ? rows.filter((r) => r.latency >= prefs.slow) : [];
  return (
    <>
      {dashboard && (
        <Signal
          active={demo}
          toggle={() => {
            setSample(!sample);
            Q("");
            M("");
            T(0);
            C("All");
            From("");
            To("");
            Ms(0);
            Cost(0);
            A(undefined);
          }}
          rows={d.rows}
        />
      )}
      <details className="deskFilters" open={!dashboard}>
        <summary>
          Filters & export · {n} / {d.rows.length} requests{" "}
          {q ||
          model ||
          hours ||
          from ||
          to ||
          minCost ||
          minMs ||
          cache !== "All"
            ? "· Filtered"
            : ""}
        </summary>
        <div className="line tools">
          <input
            aria-label="Search logs"
            placeholder="Search ID, model, reason…"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
          <select
            aria-label="History"
            value={hours}
            onChange={(e) => T(+e.target.value)}
          >
            {[0, 1, 24, 168, 720].map((h) => (
              <option key={h} value={h}>
                {h === 1
                  ? "1 hour"
                  : h >= 24
                    ? h / 24 + " days"
                    : "All retained"}
              </option>
            ))}
          </select>
          <select
            aria-label="Model"
            value={model}
            onChange={(e) => M(e.target.value)}
          >
            <option value="">All models</option>
            {models.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <select
            aria-label="Cache"
            value={cache}
            onChange={(e) => C(e.target.value)}
          >
            {["All", "Hits", "Misses"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <button onClick={exportJson}>
            <Download /> JSON
          </button>
          <button
            onClick={() => {
              const keys = Object.keys(rows[0]) as (keyof Entry)[];
              download(
                [
                  keys.join(","),
                  ...rows.map((r) =>
                    keys
                      .map(
                        (k) =>
                          '"' +
                          String(r[k])
                            .replace(/^[=+@-]/, "'$&")
                            .replaceAll('"', '""') +
                          '"',
                      )
                      .join(","),
                  ),
                ].join("\n"),
                "csv",
              );
            }}
            disabled={!n}
          >
            CSV
          </button>
        </div>
        <details className="filterV">
          <summary>
            Advanced filters {from || to || minMs || minCost ? "· active" : ""}
          </summary>
          <div className="line tools">
            <label>
              From
              <input
                type="datetime-local"
                value={from}
                onChange={(e) => From(e.target.value)}
              />
            </label>
            <label>
              Through
              <input
                type="datetime-local"
                value={to}
                onChange={(e) => To(e.target.value)}
              />
            </label>
            <label>
              Min ms
              <input
                type="number"
                min="0"
                value={minMs}
                onChange={(e) => Ms(Math.max(0, +e.target.value))}
              />
            </label>
            <label>
              Min USD
              <input
                type="number"
                step="any"
                min="0"
                value={minCost}
                onChange={(e) => Cost(Math.max(0, +e.target.value))}
              />
            </label>
            <button
              onClick={() => {
                From("");
                To("");
                Ms(0);
                Cost(0);
                Q("");
                T(0);
                M("");
                C("All");
              }}
            >
              Reset filters
            </button>
          </div>
        </details>
      </details>
      {path === "costs" && <Forecast />}
      <p>
        {n} of {d.rows.length} successful requests · up to 1,000 retained ·{" "}
        {mock || demo ? "simulated" : "estimated"} costs
      </p>

      {path === "activity" && (
        <article>
          <h2>Completion timeline</h2>
          {rows.slice(0, 12).map((r) => (
            <p key={r.requestId}>
              {new Date(r.time).toLocaleString()} · {r.model} ·{" "}
              {r.hit ? "Cache hit" : r.reason}
            </p>
          ))}
        </article>
      )}
      {path === "analytics" && (
        <article>
          <h2>Routing paths · selected requests</h2>
          <Flow
            counts={[
              rows.filter((r) => !r.hit && r.model === d.cheap).length,
              rows.filter((r) => !r.hit && r.model !== d.cheap).length,
              hits.length,
            ]}
          />
        </article>
      )}
      {path === "costs" && (
        <article>
          <h2>What-if calculator</h2>
          <label>
            Projected requests
            <input
              type="number"
              min={0}
              max={1000000000}
              value={volume}
              onChange={(e) => X(Math.min(1e9, Math.max(0, +e.target.value)))}
            />
          </label>
          <p>
            {n
              ? "At the selected average cost and cache mix · spend " +
                usd((cost / n) * volume) +
                " · savings " +
                usd((saved / n) * volume)
              : "Run a request to calculate projections."}
          </p>
        </article>
      )}
      {path === "reports" && (
        <article>
          <h2>Filtered report</h2>
          <p>
            Use JSON for totals and rows, CSV for a spreadsheet or print to save
            a PDF.
          </p>
          <button onClick={() => window.print()}>Print report</button>
        </article>
      )}
      {path === "cache" && (
        <article>
          <h2>
            {d.cache ? "Cache enabled" : "Cache disabled"} ·{" "}
            {d.redis ? "Redis configured" : "Local memory"}
          </h2>
          <p>
            {hits.length} hits · {usd(stats.cacheSavings)} saved ·{" "}
            {hits.length
              ? Math.round(sum(hits, "latency") / hits.length) +
                " ms average hit latency"
              : "No hits in selection"}
          </p>
          <button onClick={() => C("Hits")}>Inspect hits</button>
        </article>
      )}
      {path === "alerts" && (
        <div className="pair">
          {thresholds}
          <article>
            <h2>Current selection</h2>
            <p>
              {prefs.budget && cost >= prefs.budget
                ? "Spend threshold reached"
                : "No spend warning"}
            </p>
            <p>{slow.length} slow requests</p>
            {slow.slice(0, 5).map((r) => (
              <p key={r.requestId}>
                {r.model} · {r.latency} ms
              </p>
            ))}
          </article>
        </div>
      )}
      {!["logs", "activity", "alerts"].includes(path) && (
        <>
          {(!dashboard || prefs.tiles) && (
            <div className="tileset">
              {cards.map(([label, value, Icon, url], index) => (
                <Link className="tile" href={"/" + url} key={label}>
                  <Icon />
                  {label}
                  <strong key={value}>
                    {prefs.privacy && (index === 1 || index === 2)
                      ? "••••"
                      : value}
                  </strong>
                  <Spark rows={rows} index={index} />
                </Link>
              ))}
            </div>
          )}
          {dashboard && (
            <div className="deckV">
              {prefs.charts && (
                <div
                  className="pair wide"
                  style={{ order: prefs.engineFirst ? 1 : 0 }}
                >
                  <Timeline
                    key={String(demo) + hours}
                    rows={matching}
                    hours={hours}
                    sample={demo}
                  />
                  <Mix rows={rows} />
                </div>
              )}
              {prefs.engine && <Engine key={String(demo)} rows={rows} />}
            </div>
          )}
          {["analytics", "reports", "costs"].includes(path) && (
            <Breakdown rows={rows} />
          )}
          {!d.rows.length && !(path === "dashboard" && prefs.engine) && (
            <article className="starter">
              <div>
                <h2>Trace your first request</h2>
                <p>
                  Run a prompt twice to test cache reuse and see the cost
                  breakdown.
                </p>
              </div>
              <Link className="run" href="/playground">
                Open playground ↗
              </Link>
            </article>
          )}
          {path !== "dashboard" && (
            <div className="pair wide">
              <Graph rows={rows} />
              <Mix rows={rows} />
            </div>
          )}
          <div className="pair">
            <article>
              <h2>Estimated savings · {usd(saved)}</h2>
              {Object.entries({
                "Strong baseline": base,
                "Model routing": saved - stats.cacheSavings,
                "Cache reuse": stats.cacheSavings,
              }).map(([k, v]) => (
                <div className="line" key={k}>
                  {k}
                  <span>{usd(v)}</span>
                </div>
              ))}
            </article>
            <article>
              <h2>Performance</h2>
              <div className="line">
                Input / output
                <span>
                  {stats.input} / {stats.output} tokens
                </span>
              </div>
              <div className="line">
                Mean latency<span>{stats.avgMs} ms</span>
              </div>
              <div className="line">
                P50 / P95 / P99
                <span>
                  {stats.p50} / {stats.p95} / {stats.p99} ms
                </span>
              </div>
            </article>
          </div>
        </>
      )}
      <article>
        <div className="line">
          <h2>{demo ? "Sample requests" : "Request stream"}</h2>
          <select
            aria-label="Sort by"
            value={sort}
            onChange={(e) => S(e.target.value)}
          >
            {["Newest", "Spend", "Latency", "Tokens", "Pinned first"].map(
              (s) => (
                <option key={s}>{s}</option>
              ),
            )}
          </select>
        </div>
        {n ? (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "Time",
                    "Model",
                    "Reason",
                    "Cache",
                    "Tokens",
                    "Cost",
                    "Latency",
                  ].map((s) => (
                    <th key={s}>{s}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.slice(0, size).map((r) => (
                  <tr
                    key={r.requestId}
                    onClick={() => {
                      A(r);
                      drawer.current?.showModal();
                    }}
                  >
                    <td>
                      {!demo && (
                        <button
                          title="Pin request for this session"
                          aria-pressed={pins.includes(r.requestId)}
                          onClick={(e) => {
                            e.stopPropagation();
                            pin(
                              pins.includes(r.requestId)
                                ? pins.filter((id) => id !== r.requestId)
                                : [r.requestId, ...pins].slice(0, 100),
                            );
                          }}
                        >
                          {pins.includes(r.requestId) ? "★" : "☆"}
                        </button>
                      )}
                      <button>{new Date(r.time).toLocaleTimeString()}</button>
                    </td>
                    <td>{r.model}</td>
                    <td>{r.reason}</td>
                    <td>{r.hit ? "HIT" : r.bypass ? "BYPASS" : "MISS"}</td>
                    <td>{r.input + r.output}</td>
                    <td>{prefs.privacy ? "••••" : usd(r.cost)}</td>
                    <td>{r.latency} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {n > size && (
              <button onClick={() => Z(size + 30)}>Show more</button>
            )}
          </div>
        ) : (
          <p>No matching requests.</p>
        )}
      </article>
      <dialog ref={drawer} className="inspector" aria-label="Request inspector">
        <div className="line">
          <h2>Request inspector</h2>
          <button onClick={() => drawer.current?.close()}>Close</button>
        </div>
        {selected && <Inspector key={selected.requestId} r={selected} />}
      </dialog>
    </>
  );
}
function locationSafe() {
  return typeof window === "undefined" ? "" : window.location.origin;
}
