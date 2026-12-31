import { useState, useEffect, useRef } from "react";
import { RotateCcw, Maximize, Pause, Play, Move3d } from "lucide-react";
import Link from "next/link";
import type { Entry } from "@/lib/telemetry";
import { useConsole, download } from "./frame";
import { Flow } from "./flow";

export function Engine({ rows }: { rows: Entry[] }) {
  const { prefs, data } = useConsole();
  const [speed, Speed] = useState(1);
  const [full, Full] = useState(false);
  useEffect(() => Full(!!document.fullscreenEnabled), []);
  const [two, flat] = useState(false),
    [paused, pause] = useState(false),
    [reduce, setReduce] = useState(true),
    [layer, L] = useState(-1),
    [zoom, Z] = useState(1),
    [playing, P] = useState(false),
    [cursor, C] = useState(0),
    [history, B] = useState<Entry[]>([]);
  const el = useRef<HTMLCanvasElement>(null),
    box = useRef<HTMLElement>(null),
    params = useRef({
      lane: 0,
      spin: 0,
      zoom: 1,
      quality: 420,
      layer: -1,
      start: -2000,
    });
  const row = history.length ? history[cursor] : rows[0],
    lane = row?.hit ? 2 : row?.model === data?.strong ? 1 : 0;
  const still = paused || reduce || !prefs.motion;
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    function update() {
      setReduce(media.matches);
    }
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!playing || still) return;
    const timer = setTimeout(() => {
      if (cursor + 1 >= history.length) P(false);
      else C(cursor + 1);
    }, 1600 / speed);
    return () => clearTimeout(timer);
  }, [playing, cursor, history, still, speed]);
  useEffect(() => {
    Object.assign(params.current, {
      lane,
      start: row ? performance.now() : -2000,
    });
  }, [lane, row?.requestId]);
  useEffect(() => {
    Object.assign(params.current, {
      zoom,
      layer,
      quality:
        prefs.intensity === "Cinematic"
          ? 900
          : prefs.intensity === "Eco"
            ? 300
            : 480,
    });
  }, [zoom, layer, prefs.intensity]);
  useEffect(() => {
    if (two || !el.current) return;
    let gone = false,
      cleanup: (() => void) | void;
    import("../renderer")
      .then(({ renderer }) => {
        if (!gone && el.current)
          cleanup = renderer(el.current, still, params.current, () =>
            flat(true),
          );
      })
      .catch(() => flat(true));
    return () => {
      gone = true;
      cleanup?.();
    };
  }, [two, still, still ? zoom : 0, still ? layer : 0, still ? lane : 0]);
  return (
    <article ref={box} className="engineV">
      <div className="line">
        <small>ROUTING ENGINE</small>
        <div className="line tools">
          <button title="Switch visualization" onClick={() => flat(!two)}>
            {two ? "3D" : "2D"}
          </button>
          {!two && (
            <>
              <button
                disabled={!prefs.motion || reduce}
                title={paused ? "Resume animation" : "Pause animation"}
                onClick={() => pause(!paused)}
              >
                {paused ? <Play /> : <Pause />}
              </button>
              <button
                title="Reset camera"
                onClick={() => {
                  params.current.spin = 0;
                  Z(1);
                  L(-1);
                }}
              >
                <RotateCcw />
              </button>
            </>
          )}
          {full && (
            <button
              title="Full screen"
              onClick={() =>
                document.fullscreenElement
                  ? document.exitFullscreen()
                  : box.current?.requestFullscreen()
              }
            >
              <Maximize />
            </button>
          )}
        </div>
      </div>
      <div className="engineLayout">
        <div>
          <h2>
            {history.length
              ? "Request replay"
              : row
                ? "Latest route"
                : "Explore the gateway"}
          </h2>
          {row ? (
            <>
              <div className="signalName">
                {["Fast", "Reasoning", "Cache"][lane]}
              </div>
              <p>
                {row.model} · {row.reason}
              </p>
              <span>
                {row.latency} ms · {row.input + row.output} tokens · $
                {row.cost.toFixed(7)}
              </span>
            </>
          ) : (
            <p>
              Route a prompt, inspect the selected model and repeat the request
              to test caching.
            </p>
          )}
          <div className="line tools">
            <Link className="run" href="/playground">
              Run a prompt ↗
            </Link>
            {rows.length > 0 && !history.length && (
              <button
                onClick={() => {
                  B(rows.slice(0, 30).reverse());
                  C(0);
                  P(!still);
                }}
              >
                Replay last {Math.min(30, rows.length)}
              </button>
            )}
          </div>
          {history.length > 0 && (
            <>
              <div className="line tools">
                <button
                  disabled={still}
                  onClick={() => {
                    if (cursor === history.length - 1) C(0);
                    P(!playing);
                  }}
                >
                  {playing ? "Pause replay" : "Play replay"}
                </button>
                <button
                  disabled={!cursor}
                  onClick={() => {
                    P(false);
                    C(cursor - 1);
                  }}
                >
                  Previous
                </button>
                <button
                  disabled={cursor === history.length - 1}
                  onClick={() => {
                    P(false);
                    C(cursor + 1);
                  }}
                >
                  Next
                </button>
                <select
                  aria-label="Playback speed"
                  value={speed}
                  onChange={(e) => Speed(+e.target.value)}
                >
                  {[0.5, 1, 2, 5].map((v) => (
                    <option key={v} value={v}>
                      {v}×
                    </option>
                  ))}
                </select>
              </div>
              <input
                aria-label="Recorded request"
                type="range"
                min="0"
                max={history.length - 1}
                value={cursor}
                onChange={(e) => {
                  P(false);
                  C(+e.target.value);
                }}
              />
              <div className="line">
                <span>
                  {cursor + 1} / {history.length}
                </span>
                <button
                  onClick={() => {
                    B([]);
                    C(0);
                    P(false);
                  }}
                >
                  Exit replay
                </button>
              </div>
            </>
          )}
          {!two && (
            <div className="line tools">
              <select
                aria-label="Engine layer"
                value={layer}
                onChange={(e) => L(+e.target.value)}
              >
                {[
                  "All layers",
                  "Cost",
                  "Response",
                  "Cache",
                  "Routing",
                  "Analysis",
                ].map((v, i) => (
                  <option key={v} value={i - 1}>
                    {v}
                  </option>
                ))}
              </select>
              <button disabled={zoom <= 0.75} onClick={() => Z(zoom - 0.125)}>
                −
              </button>
              <button disabled={zoom >= 1.375} onClick={() => Z(zoom + 0.125)}>
                +
              </button>
            </div>
          )}
        </div>
        {two ? (
          <Flow active={row ? lane : undefined} />
        ) : (
          <div className="stageV">
            <canvas aria-label="Illustrative layered gateway" ref={el} />
            <span>
              <Move3d /> {still ? "Still view" : "Drag to orbit"} · illustrative
            </span>
          </div>
        )}
      </div>
    </article>
  );
}

export function Spark({ rows, index }: { rows: Entry[]; index: number }) {
  const list = rows.slice(0, 32).reverse();
  if (list.length < 2) return <div className="baselineV" aria-hidden />;
  const values = list.map(
    (r, i) =>
      [
        list.filter(
          (p) => Math.abs(p.time - r.time) < 60000 && p.time <= r.time,
        ).length,
        r.cost,
        r.baseline - r.cost,
        +r.hit,
        r.latency,
      ][index],
  );
  const lo = Math.min(...values),
    range = Math.max(...values) - lo;
  return (
    <svg
      viewBox="0 0 164 36"
      preserveAspectRatio="none"
      className="sparkV"
      role="img"
      aria-label={
        ["Nearby request volume", "Cost", "Savings", "Cache hits", "Latency"][
          index
        ] +
        " · last " +
        values.length +
        " requests"
      }
    >
      <polyline
        className="draw"
        pathLength="1"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
        points={values
          .map(
            (n, i) =>
              (i * 164) / (values.length - 1) +
              "," +
              (range ? 32 - (28 * (n - lo)) / range : 18),
          )
          .join(" ")}
      />
    </svg>
  );
}
export function Inspector({ r }: { r: Entry }) {
  const [tab, A] = useState("Summary"),
    [msg, M] = useState("");
  return (
    <>
      <div className="line tools">
        {["Summary", "Cost", "JSON"].map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => A(t)}>
            {t}
          </button>
        ))}
      </div>
      <p>{new Date(r.time).toLocaleString()}</p>
      {tab === "JSON" ? (
        <pre>{JSON.stringify(r, null, 2)}</pre>
      ) : (
        Object.entries(
          tab === "Cost"
            ? {
                "Strong baseline": r.baseline,
                "Estimated cost": r.cost,
                Difference: r.baseline - r.cost,
              }
            : {
                Model: r.model,
                Reason: r.reason,
                Cache: r.hit ? "Hit" : "Miss",
                Input: r.input,
                Output: r.output,
                Latency: r.latency + " ms",
              },
        ).map(([k, v]) => (
          <div className="line" key={k}>
            {k}
            <span>{tab === "Cost" ? "$" + Number(v).toFixed(8) : v}</span>
          </div>
        ))
      )}
      <pre>{r.requestId}</pre>
      <div className="line tools">
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(r.requestId);
              M("Copied");
            } catch {
              M("Select the ID above");
            }
          }}
        >
          {msg || "Copy ID"}
        </button>
        <button onClick={() => download(JSON.stringify(r, null, 2))}>
          Export metadata
        </button>
      </div>
    </>
  );
}
export function Breakdown({ rows }: { rows: Entry[] }) {
  const groups = Array.from(new Set(rows.map((r) => r.model))).map((m) => ({
    m,
    list: rows.filter((r) => r.model === m),
  }));
  const max = Math.max(1, ...groups.map((g) => g.list.length));
  return (
    <article>
      <h2>Model usage</h2>
      {!rows.length && <p>No completed requests in this selection.</p>}
      {groups.map(({ m, list }) => (
        <div key={m}>
          <div className="line">
            <strong>{m}</strong>
            <span>
              {list.length} requests · $
              {list.reduce((a, r) => a + r.cost, 0).toFixed(7)}
            </span>
          </div>
          <div className="track">
            <div
              style={{
                width: (list.length * 100) / max + "%",
                background: "var(--v)",
              }}
            />
          </div>
        </div>
      ))}
    </article>
  );
}
