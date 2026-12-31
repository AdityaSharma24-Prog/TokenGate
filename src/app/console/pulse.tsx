"use client";
import { useState, useRef } from "react";
import Link from "next/link";
import { download, useConsole } from "./frame";
import { Breakdown, Engine, Inspector } from "./instruments";
import type { Entry } from "@/lib/telemetry";
import { Download, Activity, ArrowUpRight, Maximize } from "lucide-react";
const money = (n: number) => "$" + n.toFixed(n >= 1 ? 2 : 7);
const times = [
  ["15m", 900000],
  ["1h", 3600000],
  ["24h", 86400000],
  ["7d", 604800000],
  ["30d", 2592000000],
] as const;
export function Timeline({
  rows,
  hours = 0,
  sample = false,
}: {
  rows: Entry[];
  hours?: number;
  sample?: boolean;
}) {
  const { stamp, data } = useConsole();
  const [period, T] = useState(
      Math.max(
        1,
        times.findIndex((t) => t[1] === hours * 3600000),
      ),
    ),
    [metric, M] = useState("Requests"),
    [hover, H] = useState(-1),
    [bars, B] = useState(false),
    [overlay, O] = useState(false);
  const [pin, Pin] = useState(false);
  const root = useRef<HTMLElement>(null);
  const step = times[period][1] / 30;
  const end = stamp;
  const bins = Array.from({ length: 60 }, () => [] as Entry[]);
  for (const r of rows) {
    const i = 59 - Math.max(0, Math.floor((end - r.time) / step));
    if (i >= 0) bins[i].push(r);
  }
  function value(group: Entry[]) {
    return group.reduce(
      (n, r) =>
        n +
        (metric === "Cost"
          ? r.cost
          : metric === "Tokens"
            ? r.input + r.output
            : metric === "Hits"
              ? Number(r.hit)
              : 1),
      0,
    );
  }
  const series = bins.map(value),
    current = series.slice(30),
    previous = series.slice(0, 30);
  const max = Math.max(...(overlay ? series : current)) || 1;
  const x = (i: number) => 16 + i * 20,
    y = (v: number) => 166 - (v / max) * 148;
  const path = (s: number[]) =>
    s.map((v, i) => (i ? "L" : "M") + x(i) + " " + y(v)).join(" ");
  const fmt = (n: number) =>
    metric === "Cost" ? money(n) : n.toLocaleString();
  const date = (t: number) =>
    new Date(t).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  const start = end - step * 30;
  const total = current.reduce((a, b) => a + b, 0);
  return (
    <article className="timelineV" ref={root}>
      <div className="line">
        <h2>
          <Activity />
          {sample ? "Sample traffic" : "Traffic over time"}
        </h2>
        <div className="line tools">
          {times.map(([label], i) => (
            <button key={i} aria-pressed={period === i} onClick={() => T(i)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="line">
        <div>
          <small>
            {hover < 0 ? "WINDOW TOTAL" : date(start + hover * step)}
          </small>
          <div className="bigV">{fmt(hover < 0 ? total : current[hover])}</div>
        </div>
        <div className="line tools">
          <select
            aria-label="Metric"
            value={metric}
            onChange={(e) => M(e.target.value)}
          >
            {["Requests", "Tokens", "Cost", "Hits"].map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <button aria-pressed={bars} onClick={() => B(!bars)}>
            {bars ? "Line" : "Bars"}
          </button>
          <button
            title="Export time series"
            onClick={() =>
              download(
                "start_utc," +
                  metric +
                  ",previous_period\n" +
                  current
                    .map((v, i) =>
                      [
                        new Date(start + i * step).toISOString(),
                        v,
                        previous[i],
                      ].join(","),
                    )
                    .join("\n"),
                "csv",
              )
            }
          >
            <Download />
          </button>
          <button
            title="Expand chart"
            onClick={() => {
              if (document.fullscreenElement) document.exitFullscreen();
              else root.current?.requestFullscreen?.().catch(() => {});
            }}
          >
            <Maximize />
          </button>
        </div>
      </div>
      <svg
        tabIndex={0}
        role="img"
        aria-label={metric + " per time interval. Use arrows to explore."}
        className="waveV"
        viewBox="0 0 612 180"
        preserveAspectRatio="none"
        onClick={() => Pin(!pin)}
        onPointerLeave={() => !pin && H(-1)}
        onBlur={() => {
          Pin(false);
          H(-1);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            H(
              Math.max(
                0,
                Math.min(29, hover + (e.key === "ArrowRight" ? 1 : -1)),
              ),
            );
          }
        }}
        onPointerMove={(e) => {
          if (pin) return;
          const b = e.currentTarget.getBoundingClientRect();
          H(
            Math.min(
              29,
              Math.max(
                0,
                Math.round((((e.clientX - b.left) * 612) / b.width - 16) / 20),
              ),
            ),
          );
        }}
      >
        <defs>
          <linearGradient id="volumeV" x2="0" y2="1">
            <stop stopColor="var(--v)" stopOpacity=".45" />
            <stop offset="1" stopColor="var(--v)" stopOpacity=".01" />
          </linearGradient>
        </defs>
        {[18, 55, 92, 129, 166].map((v) => (
          <path
            key={v}
            d={"M0 " + v + "H612"}
            stroke="#acb0ff25"
            strokeDasharray="3 5"
          />
        ))}
        {bars ? (
          current.map((v, i) => (
            <rect
              key={i}
              x={x(i) - 6}
              y={y(v)}
              width="12"
              height={166 - y(v)}
              rx="3"
              fill={hover === i ? "white" : "var(--v)"}
            />
          ))
        ) : (
          <>
            <path d={path(current) + "V166H16Z"} fill="url(#volumeV)" />
            <path
              className="draw"
              key={metric + period}
              d={path(current)}
              stroke="var(--v)"
              strokeWidth="2.5"
              pathLength="1"
              fill="none"
            />
          </>
        )}
        {overlay && (
          <path
            d={path(previous)}
            stroke="#57dfd4"
            strokeDasharray="5 4"
            strokeWidth="2"
            fill="none"
          />
        )}
        {hover >= 0 && (
          <>
            <path d={"M" + x(hover) + " 0V170"} stroke="#fff7" />
            <circle cx={x(hover)} cy={y(current[hover])} r="5" fill="white" />
          </>
        )}
      </svg>
      <div className="line">
        <span>{date(start)}</span>
        <span>{date(end)}</span>
      </div>
      <label>
        <input type="checkbox" checked={overlay} onChange={() => O(!overlay)} />{" "}
        Compare previous period{" "}
        {overlay && (
          <span style={{ color: "#57dfd4" }}>
            {fmt(
              hover < 0 ? previous.reduce((a, b) => a + b, 0) : previous[hover],
            )}
          </span>
        )}
      </label>
      <p>
        {pin ? "Pinned · click to release" : "Click to pin"} · Independent chart
        window · {step / 1000}s intervals ·{" "}
        {sample
          ? "Illustrative events only."
          : data?.rows.length === 1000
            ? "Retention limit reached, totals may be partial."
            : "Only retained events are counted."}
      </p>
    </article>
  );
}
export function Mix({ rows }: { rows: Entry[] }) {
  const { data } = useConsole();
  const counts = [0, 0, 0];
  for (const r of rows) counts[r.hit ? 2 : r.model === data?.cheap ? 0 : 1]++;
  const n = rows.length,
    p = 100 / (n || 1);
  return (
    <article className="mixV">
      <h2>Route mix</h2>
      <div
        className="ringV"
        style={{
          background: n
            ? "conic-gradient(var(--v) " +
              counts[0] * p +
              "%, #61d6ff 0 " +
              (counts[0] + counts[1]) * p +
              "%,#54dfba 0)"
            : "#29283b",
        }}
      >
        <div>
          <strong>{n}</strong>
          <span>requests</span>
        </div>
      </div>
      {["Fast", "Reasoning", "Cache"].map((label, i) => (
        <div key={label} className="line">
          <strong>
            <i style={{ background: ["var(--v)", "#61d6ff", "#54dfba"][i] }} />
            {label}
          </strong>
          <span>
            {counts[i]} · {n ? (counts[i] * p).toFixed(1) + "%" : "—"}
          </span>
        </div>
      ))}
      <Link href="/traffic">
        Traffic monitor <ArrowUpRight />
      </Link>
    </article>
  );
}
export function Stages({ row }: { row: Entry }) {
  const stages = Object.entries(row.stages || {}),
    total = stages.reduce((n, [, ms]) => n + ms, 0);
  let elapsed = 0;
  return (
    <div>
      <h2>Request waterfall</h2>
      {row.firstTokenMs !== undefined && (
        <p>First token · {row.firstTokenMs} ms</p>
      )}
      {!total && <p>Stage timings unavailable for this completion.</p>}
      {stages.map(([label, v]) => {
        const left = elapsed;
        elapsed += v;
        return (
          <div key={label}>
            <div className="line">
              {label}
              <span>{v.toFixed(2)} ms</span>
            </div>
            <div className="track">
              <div
                style={{
                  marginLeft: (100 * left) / total + "%",
                  width: (100 * v) / total + "%",
                  minWidth: 2,
                  background: "var(--v)",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
export default function Pulse() {
  const { path, data, mock, pause } = useConsole();
  const [id, I] = useState(""),
    [topic, A] = useState("Spend");
  if (!data) return <p>Loading retained activity…</p>;
  const rows = data.rows,
    r = rows.find((v) => v.requestId === id) || rows[0];
  const sum = (key: "input" | "output" | "cost" | "baseline") =>
    rows.reduce((n, v) => n + v[key], 0);
  const peak = [...rows].sort((a, b) => b.latency - a.latency)[0];
  return (
    <>
      <p>
        {mock ? "Simulation" : "Live gateway"} ·{" "}
        {pause ? "Polling paused" : "Polling enabled"} · {rows.length} retained
        successful requests
      </p>
      {path === "traffic" && (
        <>
          <div className="pair wide">
            <Timeline rows={rows} />
            <Mix rows={rows} />
          </div>
          <Engine rows={rows} />
        </>
      )}
      {path === "traces" && r && (
        <>
          <article>
            <label>
              Request
              <select value={r.requestId} onChange={(e) => I(e.target.value)}>
                {rows.map((v) => (
                  <option key={v.requestId} value={v.requestId}>
                    {new Date(v.time).toLocaleTimeString()} · {v.model} ·{" "}
                    {v.requestId.slice(-8)}
                  </option>
                ))}
              </select>
            </label>
          </article>
          <div className="pair">
            <article>
              <Stages row={r} />
            </article>
            <article>
              <Inspector key={r.requestId} r={r} />
            </article>
          </div>
        </>
      )}
      {path === "usage" && (
        <>
          <div className="tileset">
            {Object.entries({
              "Input tokens": sum("input"),
              "Output tokens": sum("output"),
              "Estimated spend": money(sum("cost")),
              "Estimated savings": money(sum("baseline") - sum("cost")),
            }).map(([k, v]) => (
              <article className="tile" key={k}>
                {k}
                <strong>{v}</strong>
              </article>
            ))}
          </div>
          <Timeline rows={rows} />
          <Breakdown rows={rows} />
        </>
      )}
      {path === "assistant" && (
        <article>
          <h2>Workspace insights</h2>
          <p>
            Calculated locally from retained activity. No prompt content is sent
            to a model.
          </p>
          <div className="line tools">
            {["Spend", "Latency", "Caching"].map((t) => (
              <button key={t} aria-pressed={topic === t} onClick={() => A(t)}>
                {t}
              </button>
            ))}
          </div>
          {r && (
            <div key={topic} className="enter">
              <p>
                {topic === "Spend"
                  ? "Compared with " +
                    money(sum("baseline")) +
                    " on the strong route, estimated spend was " +
                    money(sum("cost")) +
                    ". Benchmark model quality before changing the route mix."
                  : topic === "Latency"
                    ? "The slowest request took " +
                      peak.latency +
                      " ms on " +
                      peak.model +
                      ". Inspect its stages to locate the bottleneck."
                    : rows.filter((e) => e.hit).length +
                      " cache hits saved " +
                      money(
                        rows
                          .filter((e) => e.hit)
                          .reduce((n, e) => n + e.baseline, 0),
                      ) +
                      " against the strong baseline. " +
                      rows.filter((e) => e.bypass).length +
                      " recorded requests bypassed caching."}
              </p>
              <Link
                href={
                  topic === "Spend"
                    ? "/costs"
                    : topic === "Latency"
                      ? "/traces"
                      : "/cache"
                }
              >
                Investigate ↗
              </Link>
            </div>
          )}
        </article>
      )}
      {!r && <Link href="/playground">Run your first prompt ↗</Link>}
    </>
  );
}
