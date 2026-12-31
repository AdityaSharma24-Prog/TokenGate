"use client";
import { useEffect, useRef, useState } from "react";
import { useTrace } from "./trace";
import Scene from "./scene";
import { classify, tokens } from "@/lib/classify";
import {renderer} from "../renderer";
export default function Core({ paused }: { paused: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    params = useRef({
      lane: 1,
      start: -2000,
      zoom: 1,
      spin: 0,
      layer: -1,
      quality: 480,
    });
  const { runs, simulate } = useTrace();
  const [zoom, Z] = useState(1),
    [layer, L] = useState(-1),
    [quality, B] = useState(480),
    [tick, K] = useState(0);
  const pane = useRef<HTMLDivElement>(null);
  const layers = [
    "Usage and cost",
    "Provider response",
    "Exact match cache",
    "Model selection",
    "Prompt analysis",
  ];
  const info = [
    "Record the route, token usage and latency.",
    "Send a miss to the chosen model.",
    "Reuse an identical request when eligible.",
    "Select the fast or reasoning route.",
    "Inspect token count and complexity signals.",
  ];
  const trace = runs[0];
  useEffect(() => {
    Object.assign(params.current, { zoom, layer, quality });
  }, [zoom, layer, quality]);
  const [fallback, set] = useState(false),
    [q, Q] = useState("Explain an API"),
    [result, R] = useState(""),
    [active, A] = useState(-1);

  useEffect(() => {
    if (!fallback && canvas.current)
      return renderer(canvas.current, paused, params.current, () => set(true));
  }, [paused, fallback, paused ? tick : 0]);
  useEffect(() => {
    if (!trace) {
      R("");
      A(-1);
      return;
    }
    const { lane, input, base, cost } = trace;
    Q(trace.prompt);
    A(lane);
    Object.assign(params.current, { lane, start: performance.now() });
    K((n) => n + 1);
    R(
      ["Fast", "Reasoning", "Cache"][lane] +
        " · ~" +
        input +
        " input tokens · " +
        (base
          ? Math.abs(100 * (1 - cost / base)).toFixed(1) +
            "% modeled " +
            (cost > base ? "increase" : "savings")
          : "no baseline"),
    );
  }, [trace]);
  function run(text: string) {
    if (text.trim()) simulate(text);
  }
  return (
    <div className="visual" ref={pane}>
      <div
        className="orb"
        onDoubleClick={() => {
          params.current.spin = 0;
          Z(1);
          L(-1);
          K((n) => n + 1);
        }}
      >
        {trace && !paused && (
          <div className="motes" aria-hidden key={trace.id}>
            {trace.text
              .match(/.{1,5}/gu)
              ?.slice(0, 12)
              .map((word, i) => (
                <i
                  key={i}
                  style={{
                    left: 8 + i * 7 + "%",
                    animationDelay: i * 48 + "ms",
                  }}
                >
                  {word}
                </i>
              ))}
          </div>
        )}
        {fallback ? (
          <Scene paused={paused} lane={active} />
        ) : (
          <canvas
            width="600"
            height="522"
            ref={canvas}
            role="img"
            aria-label="Layered WebGL gateway with orbiting tokens"
          />
        )}
        {["Reasoning", "Fast route", "Repeat twice"].map((s, i) => (
          <button
            type="button"
            className={"tag t" + (i + 1)}
            key={s}
            aria-pressed={active === [1, 0, 2][i]}
            onClick={() => {
              const p = [
                "Architect an API",
                "Explain an API",
                q.trim() ? q : "Explain an API",
              ][i];
              if (i === 2) run(p);
              run(p);
            }}
          >
            {["◉", "ϟ", "◇"][i]} &nbsp;{s}
          </button>
        ))}
      </div>
      <form
        className="quick"
        onSubmit={(e) => {
          e.preventDefault();
          run(q);
        }}
      >
        <input
          aria-label="Simulate a route"
          maxLength={4000}
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        <button disabled={!q.trim()}>Route ↗</button>
      </form>
      <div className="readout" aria-live="polite">
        {result || "Try a model above or route a prompt twice."}{" "}
        <a href="#demo">Simulation</a>
      </div>
      <div className="coretools">
        {!fallback && (
          <>
            <button
              onClick={() => {
                params.current.spin = 0;
                Z(1);
                L(-1);
                K((n) => n + 1);
              }}
            >
              Reset view
            </button>
            <button
              onClick={() => {
                L(layer < 0 ? 4 : -1);
                K((n) => n + 1);
              }}
            >
              {layer < 0 ? "Explore layers" : "Collapse"}
            </button>
            <button
              aria-label="Zoom out"
              onClick={() => {
                Z(Math.max(0.75, zoom - 0.1));
                K((n) => n + 1);
              }}
            >
              −
            </button>
            <button
              aria-label="Zoom in"
              onClick={() => {
                Z(Math.min(1.25, zoom + 0.1));
                K((n) => n + 1);
              }}
            >
              +
            </button>
            <button
              onClick={() => {
                B(quality === 900 ? 480 : 900);
                K((n) => n + 1);
              }}
            >
              {quality === 900 ? "Eco mode" : "HD mode"}
            </button>
          </>
        )}
        <button
          onClick={async () => {
            try {
              if (document.fullscreenElement) await document.exitFullscreen();
              else if (pane.current?.requestFullscreen)
                await pane.current.requestFullscreen();
              else R("Full screen unavailable");
            } catch {
              R("Full screen unavailable");
            }
          }}
        >
          Full screen
        </button>
      </div>
      {layer >= 0 && (
        <div className="layerinfo">
          <div className="buttons">
            {layers.map((s, i) => (
              <button
                key={s}
                aria-label={s}
                aria-pressed={i === layer}
                onClick={() => {
                  L(i);
                  K((n) => n + 1);
                }}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <strong>{layers[layer]}</strong> · {info[layer]}
        </div>
      )}
    </div>
  );
}

