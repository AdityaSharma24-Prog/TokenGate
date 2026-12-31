"use client";
import { useEffect, useRef, useState } from "react";
import { useTrace } from "./trace";
import { RotateCcw } from "lucide-react";

const lanes = ["Fast", "Reasoning", "Cache"];
const examples = [
  "What is an API?",
  "Compare two rate limiter designs",
  "Repeat the first request",
];
const paths = [
  "M8 42H52C95 42 79 10 122 10H194",
  "M8 42H194",
  "M8 42H52C95 42 79 74 122 74H194",
];

export function RouteMap({ paused }: { paused: boolean }) {
  const { runs } = useTrace();
  const latest = runs[0];
  const [demo, select] = useState(0);
  const [manual, pin] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const [visible, show] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      show(entry.isIntersecting),
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    pin(null);
  }, [latest]);
  useEffect(() => {
    if (paused || latest || manual !== null || !visible) return;
    const timer = setInterval(() => {
      if (!document.hidden) select((n) => (n + 1) % 3);
    }, 3600);
    return () => clearInterval(timer);
  }, [paused, latest, manual, visible]);
  const actual = manual === null ? latest : undefined;
  const index = manual ?? actual?.lane ?? demo;
  return (
    <div
      className="routeMap"
      ref={ref}
      role="group"
      aria-label="Explore simulated routes"
    >
      <div className="routeInfo">
        <div>{actual ? "YOUR SIMULATION" : "ROUTE EXAMPLE"}</div>
        <strong key={actual?.id ?? index}>
          {actual ? actual.reason + " · " + actual.ms + " ms" : examples[index]}
        </strong>
        {manual !== null && (
          <button onClick={() => pin(null)}>
            <RotateCcw size={12} />
            {latest ? "Latest" : "Reset"}
          </button>
        )}
      </div>
      <svg viewBox="0 0 200 84" aria-hidden="true" preserveAspectRatio="none">
        {paths.map((d, i) => (
          <path
            key={d}
            d={d}
            stroke={i === index ? "var(--accent)" : "#38364e"}
            fill="none"
          />
        ))}
        <path
          key={index}
          className="signalPacket"
          d={paths[index]}
          pathLength="100"
          strokeDasharray="9 91"
          strokeWidth="2.5"
          strokeLinecap="round"
          stroke="white"
          fill="none"
        />
        <circle cx="8" cy="42" r="4" fill="var(--accent)" />
      </svg>
      <div className="routeChoices">
        {lanes.map((name, i) => (
          <button
            key={name}
            aria-label={"Preview " + name + " route"}
            aria-pressed={index === i}
            onClick={() => pin(i)}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function useLandingEffects(paused: boolean) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".landing");
    if (!root) return;
    const links = Array.from(
      root.querySelectorAll<HTMLAnchorElement>("nav a[href^='#']"),
    );
    const sections = Array.from(root.querySelectorAll("main section[id]"));
    let frame = 0;
    function update() {
      frame = 0;
      const active = sections.find((el) => {
        const box = el.getBoundingClientRect();
        return box.top <= innerHeight * 0.38 && box.bottom > innerHeight * 0.38;
      });
      for (const link of links) {
        if (active && link.hash === "#" + active.id)
          link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      }
    }
    function scroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function light(e: PointerEvent) {
      if (e.pointerType !== "mouse" || !(e.target instanceof Element)) return;
      const panel = e.target.closest<HTMLElement>(
        ".mast,.landing .bento a,.landing .box,.landing .final",
      );
      if (!panel) return;
      const rect = panel.getBoundingClientRect();
      panel.style.setProperty("--beam-x", e.clientX - rect.left + "px");
      panel.style.setProperty("--beam-y", e.clientY - rect.top + "px");
    }
    update();
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", scroll);
    if (!paused) root.addEventListener("pointermove", light);
    return () => {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", scroll);
      root.removeEventListener("pointermove", light);
      cancelAnimationFrame(frame);
    };
  }, [paused]);
}
