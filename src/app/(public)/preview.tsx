"use client";
import { price, useTrace, ActivityFeed } from "./trace";
import { useEffect, useState, useRef } from "react";
export default function Preview() {
  const [period, D] = useState(7),
    [tab, T] = useState(0),
    [day, S] = useState(0),
    [wide, W] = useState(false);
  useEffect(() => {
    if (!wide || !el.current) return;
    const node = el.current,
      prior = document.activeElement as HTMLElement;
    const blocked: HTMLElement[] = [];
    for (
      let n: HTMLElement | null = node;
      n && n !== document.body;
      n = n.parentElement
    ) {
      for (const child of Array.from(n.parentElement?.children || [])) {
        if (child !== n && child instanceof HTMLElement && !child.inert) {
          child.inert = true;
          blocked.push(child);
        }
      }
    }
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    node.focus();
    return () => {
      blocked.forEach((e) => (e.inert = false));
      document.body.style.overflow = old;
      prior?.focus();
    };
  }, [wide]);
  const el = useRef<HTMLDivElement>(null);
  const { rates } = useTrace();
  const baseline = price(rates, 800, 250);
  const data = Array.from({ length: period }, (_, i) => {
    const count = 1200 + Math.round(420 * Math.cos(i * 4.6)) + i * 17;
    const hits = Math.round(count * (0.16 + 0.08 * Math.sin(i)));
    const fast = Math.round((count - hits) * (0.57 + 0.15 * Math.cos(i * 3.2)));
    const strong = count - fast - hits;
    return {
      count,
      hits,
      fast,
      strong,
      cost: fast * price(rates, 800, 250, true) + strong * baseline,
      ms: Math.round((hits * 12 + fast * 215 + strong * 810) / count),
    };
  });
  const total = data.reduce((n, v) => n + v.count, 0),
    cost = data.reduce((n, v) => n + v.cost, 0),
    r = data[day];
  const values = data.map((d) => [d.cost, d.count, d.ms][tab]);
  const fmt = (n: number) =>
    tab === 0 ? "$" + n.toFixed(2) : n + (tab === 2 ? " ms" : "");
  return (
    <div
      ref={el}
      tabIndex={-1}
      role={wide ? "dialog" : "region"}
      aria-modal={wide || undefined}
      aria-label="Dashboard sample"
      className={"box preview " + (wide ? "expanded" : "")}
      onKeyDown={(e) => {
        if (e.key === "Escape") W(false);
      }}
    >
      <small>WORKSPACE PREVIEW · SAMPLE DATA</small>
      <div className="buttons">
        {[7, 14, 30].map((n) => (
          <button
            key={n}
            aria-pressed={period === n}
            onClick={() => {
              D(n);
              S(0);
            }}
          >
            {n} days
          </button>
        ))}
        <button
          onClick={() => {
            W(!wide);
            if (wide) el.current?.scrollIntoView();
          }}
        >
          {wide ? "Close" : "Expand"}
        </button>
        <a href="/dashboard">Open dashboard ↗</a>
      </div>
      <div className="numbers">
        <div>
          Requests<b>{total.toLocaleString("en-US")}</b>
        </div>
        <div>
          Spend<b>${cost.toFixed(2)}</b>
        </div>
        <div>
          Estimated savings<b>${(total * baseline - cost).toFixed(2)}</b>
        </div>
        <div>
          Cache hits
          <b>
            {((100 * data.reduce((n, v) => n + v.hits, 0)) / total).toFixed(1)}%
          </b>
        </div>
      </div>
      <div className="buttons">
        {["Daily spend", "Requests", "Avg. latency"].map((s, i) => (
          <button key={s} aria-pressed={tab === i} onClick={() => T(i)}>
            {s}
          </button>
        ))}
      </div>
      <div className="duo">
        <div>
          <div className="bars" key={tab + "-" + period}>
            {values.map((n, i) => (
              <i
                role="button"
                key={i}
                tabIndex={i === day ? 0 : -1}
                aria-pressed={i === day}
                onClick={() => S(i)}
                onFocus={() => S(i)}
                onKeyDown={(e) => {
                  if (["Enter", " "].includes(e.key)) {
                    e.preventDefault();
                    S(i);
                  }
                  if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
                    e.preventDefault();
                    (
                      e.currentTarget.parentElement?.children[
                        (i + (e.key === "ArrowLeft" ? -1 : 1) + period) % period
                      ] as HTMLElement
                    )?.focus();
                  }
                }}
                onMouseEnter={() => {
                  if (!el.current?.contains(document.activeElement)) S(i);
                }}
                data-value={fmt(n)}
                aria-label={"Day " + (i + 1) + " " + fmt(n)}
                style={{
                  animationDelay: 20 * i + "ms",
                  height: (85 * n) / Math.max(1e-12, ...values) + "%",
                  background: i === day ? "#92ddff" : undefined,
                }}
              />
            ))}
          </div>
          <h3>
            Day {day + 1} · {fmt(values[day])}
          </h3>
        </div>
        <div className="mixchart">
          <div
            className="donut"
            style={{
              background:
                "conic-gradient(#9475ff " +
                (100 * r.fast) / r.count +
                "%,#81e2ff 0 " +
                (100 * (r.fast + r.hits)) / r.count +
                "%,#44508a 0)",
            }}
          />
          <div>
            <h3>Day {day + 1} routes</h3>
            <p>
              Fast · {r.fast}
              <br />
              Cache · {r.hits}
              <br />
              Reasoning · {r.strong}
            </p>
          </div>
        </div>
      </div>
      <details>
        <summary>Daily sample data</summary>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                {[
                  "Day",
                  "Requests",
                  "USD",
                  "Avg ms",
                  "Cache",
                  "Fast",
                  "Strong",
                ].map((v) => (
                  <th key={v}>{v}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((v, i) => (
                <tr key={i}>
                  {[
                    i + 1,
                    v.count,
                    v.cost.toFixed(5),
                    v.ms,
                    v.hits,
                    v.fast,
                    v.strong,
                  ].map((n, k) => (
                    <td key={k}>{n}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <ActivityFeed />
      <details>
        <summary>Sample assumptions</summary>
        <p>
          Each request uses 800 input and 250 output tokens at the example
          prices in the calculator. Select a bar to inspect a day.
        </p>
      </details>
    </div>
  );
}
