"use client";
import { useState } from "react";
import Link from "next/link";
import { SlidersHorizontal, ArrowUpRight, FlaskConical } from "lucide-react";
import type { Entry } from "@/lib/telemetry";
import { useConsole } from "./frame";
type Models = {
  cheap: string;
  strong: string;
  rates: Record<string, number[]>;
};
function price(d: Models, m: string, i: number, o: number) {
  const [a, b] = d.rates[m] ?? [0, 0];
  return (a * i + b * o) / 1e6;
}
export function samples(d: Models, stamp: number): Entry[] {
  return Array.from({ length: 480 }, (_, i) => {
    const hit = i % 7 < 2,
      model = i % 5 < 2 ? d.strong : d.cheap,
      input = 220 + ((i * 131) % 1300),
      output = 70 + ((i * 73) % 460);
    return {
      hit,
      model,
      input,
      output,
      time: stamp - Math.floor((i + 7 * Math.sin(i / 8)) * 15000),
      requestId: "sample-" + i,
      reason: "Synthetic example",
      latency: hit
        ? 12 + (i % 20)
        : Math.round(output * (model === d.strong ? 3 : 1.2)),
      cost: hit ? 0 : price(d, model, input, output),
      baseline: price(d, d.strong, input, output),
    };
  });
}
export function Signal({
  active,
  toggle,
  rows,
}: {
  active: boolean;
  toggle: () => void;
  rows: Entry[];
}) {
  const { prefs, save, data } = useConsole(),
    [open, setOpen] = useState(false);
  return (
    <article className="signalV">
      <div className="signalBody">
        <div>
          <small>
            {active
              ? "SAMPLE DATA  /  ISOLATED PREVIEW"
              : "ROUTING  /  " + (data?.redis ? "REDIS" : "LOCAL MEMORY")}
          </small>
          <h2>
            {active
              ? "Explore simulated traffic"
              : rows.length
                ? "Gateway activity"
                : "Trace your first request"}
          </h2>
          <p>
            {active
              ? "480 synthetic requests · No API calls or stored logs"
              : rows.length
                ? rows.length +
                  " retained completions · " +
                  rows.filter((x) => x.hit).length +
                  " cache hits"
                : "Send a prompt twice to see how cache reuse affects latency."}
          </p>
          <div className="line tools">
            <Link href="/playground" className="run">
              Playground <ArrowUpRight />
            </Link>
            <button aria-pressed={active} onClick={toggle}>
              <FlaskConical />
              {active ? "Exit sample" : "Sample data"}
            </button>
            <button aria-expanded={open} onClick={() => setOpen(!open)}>
              <SlidersHorizontal />
              Layout
            </button>
          </div>
        </div>
        <svg className="circuitV" viewBox="0 0 400 152" aria-hidden>
          {["#bda3ff", "#68ceff", "#55e5bf"].map((c, i) => (
            <g key={c} stroke={c} fill="none">
              {[false, true].map((on) => (
                <path
                  key={String(on)}
                  className={on ? "packetV" : ""}
                  pathLength="100"
                  opacity={on ? 1 : 0.32}
                  strokeWidth={on ? 2 : 1}
                  style={{ animationDelay: -i * 0.68 + "s" }}
                  d={
                    "M5 " +
                    (52 + i * 24) +
                    " H54 C105 " +
                    (52 + i * 24) +
                    " 100 76 150 76 H194 C255 76 240 " +
                    (24 + i * 52) +
                    " 294 " +
                    (24 + i * 52) +
                    " H316"
                  }
                />
              ))}
              <circle cx="316" cy={24 + i * 52} r="4" fill={c} />
              <text
                stroke="none"
                fill={c}
                x="331"
                y={28 + i * 52}
                fontSize="11"
              >
                {["FAST", "REASON", "CACHE"][i]}
              </text>
            </g>
          ))}
          <circle
            cx="168"
            cy="76"
            r="42"
            stroke="var(--v)"
            strokeDasharray="1 5"
            fill="none"
          />
          <circle
            cx="168"
            cy="76"
            r="30"
            fill="var(--panel)"
            stroke="var(--v)"
          />
          {[0, 7, 14].map((y) => (
            <path
              key={y}
              d={"M152 " + (69 + y) + "l16 -8 16 8 -16 8Z"}
              fill="var(--v)"
              stroke="var(--panel)"
            />
          ))}
        </svg>
      </div>
      {open && (
        <div className="line tools">
          {(["tiles", "charts", "engine", "engineFirst"] as const).map(
            (k, i) => (
              <button
                key={k}
                aria-pressed={prefs[k]}
                onClick={() => save({ [k]: !prefs[k] })}
              >
                {["Metrics", "Charts", "Routing engine", "Engine first"][i]}
              </button>
            ),
          )}
          <button
            onClick={() =>
              save({
                tiles: true,
                charts: true,
                engine: true,
                engineFirst: false,
              })
            }
          >
            Reset layout
          </button>
        </div>
      )}
    </article>
  );
}
export function Forecast() {
  const { data: d, prefs } = useConsole(),
    [volume, V] = useState(100000),
    [fast, F] = useState(60),
    [cache, C] = useState(20),
    [input, I] = useState(800),
    [output, O] = useState(300);
  if (!d) return null;
  const base = volume * price(d, d.strong, input, output),
    actual =
      (1 - cache / 100) *
      (base * (1 - fast / 100) +
        (volume * price(d, d.cheap, input, output) * fast) / 100);
  const usd = (n: number) => (prefs.privacy ? "••••" : "$" + n.toFixed(2));
  return (
    <article>
      <h2>Monthly cost simulator</h2>
      <p>
        Assumes equal token counts across tiers and free cache hits. Changes
        stay in this view.
      </p>
      <div className="pair">
        {(
          [
            ["Requests", volume, V, 1000000],
            ["Fast share of misses (%)", fast, F, 100],
            ["Cache hits (%)", cache, C, 100],
            ["Input tokens", input, I, 8000],
            ["Output tokens", output, O, 4000],
          ] as const
        ).map(([label, v, set, max]) => (
          <label key={label}>
            {label} · {v.toLocaleString()}
            <input
              type="range"
              min="0"
              max={max}
              value={v}
              onChange={(e) => set(+e.target.value)}
            />
          </label>
        ))}
        <div>
          <small>PROJECTED SAVINGS</small>
          <div className="bigV">{usd(base - actual)}</div>
          {usd(actual)} routed / {usd(base)} baseline
        </div>
      </div>
    </article>
  );
}
