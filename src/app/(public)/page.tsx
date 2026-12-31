"use client";
import Wordmark from "./wordmark";
import "@fontsource-variable/space-grotesk/index.css";
import { SignedIn } from "../shell";
import { useContext, useState, useEffect, useRef } from "react";
import {
  Search,
  Pause,
  Play,
  Menu,
  Layers,
  Database,
  ChartSpline,
  KeyRound,
  Workflow,
  Terminal,
} from "lucide-react";
import Preview from "./preview";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/geist-mono/index.css";
import { Traces } from "./trace";
import { Split, Mini, Blind, Orbit } from "./showcase";
import Core from "./core";
import { Journey, CompareLab, Console, Directory } from "./experience";
import Scene from "./scene";
import { Demo, Estimate, Code } from "./labs";
import "./landing.css";
import "./upgrade.css";
import { RouteMap, useLandingEffects } from "./route-map";
import "./motion.css";
const destinations = {
  Product: "#features",
  Playground: "#demo",
  Calculator: "#estimate",
  Developers: "#code",
  Pricing: "#pricing",
  FAQ: "#faq",
  Documentation: "/docs",
  Dashboard: "/dashboard",
  Compare: "#compare",
  Integrations: "#integrations",
  Security: "#security",
  Signup: "/signup",
  Login: "/login",
};
const faq = [
  [
    "How are savings estimated?",
    "We reprice the same tokens at the strong rate. Answer lengths, discounts and hosting costs can change actual savings.",
  ],
  [
    "Can I use my existing SDK?",
    "Use chat completions with text messages. Streaming, tools and multimodal inputs are unsupported.",
  ],
  [
    "Which providers work?",
    "Configure one HTTPS OpenAI-compatible endpoint with two distinct chat models. Verify compatibility and prices before going live.",
  ],
  [
    "What data is retained?",
    "Response caching defaults to one hour. Metrics include usage metadata without prompt text. Send Cache-Control: no-store to bypass response caching.",
  ],
  [
    "Can I self-host?",
    "Deploy Next.js with a dedicated Upstash database, a private gateway key and your own provider credentials.",
  ],
  [
    "What happens during outages?",
    "Live requests stop if quota checks are unavailable. Provider failures return an error. Automatic failover is not included.",
  ],
  [
    "Will routing preserve quality?",
    "Compare representative prompts on both routes before rollout. Force the strong model for sensitive tasks.",
  ],
];
function Brand() {
  return (
    <a href="#top" className="brand">
      <svg width="30" height="30" viewBox="0 0 48 48" fill="currentColor">
        <path d="M2 13 24 2l22 11-22 11zM2 19l22 11 22-11v7L24 37 2 26zM2 32l22 11 22-11v5L24 48 2 37z" />
      </svg>
      TokenGate
    </a>
  );
}
const preferences = {
  getItem(key: string) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* Keep session state when storage is disabled. */
    }
  },
};
export default function Home() {
  const signedIn = useContext(SignedIn);
  const links = Object.fromEntries(
    Object.entries(destinations).filter(
      ([, url]) => !signedIn || !["/login", "/signup"].includes(url),
    ),
  );
  const target = signedIn ? "/dashboard" : "/signup";

  const [paused, P] = useState(true),
    [theme, setTheme] = useState("violet"),
    [menu, M] = useState(false),
    [search, Q] = useState(""),
    [filter, G] = useState(""),
    [use, U] = useState(0),
    [expand, expandAll] = useState(false);
  useLandingEffects(paused);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    setTheme(preferences.getItem("tg-color") || "violet");
    P(
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
        preferences.getItem("tg-motion") === "off",
    );
    function reveal() {
      const item = document.getElementById(location.hash.slice(1));
      if (item instanceof HTMLDetailsElement) item.open = true;
    }
    reveal();
    const media = matchMedia("(max-width: 990px)");
    function closeMenus() {
      M(false);
      document.querySelector("details.mega")?.removeAttribute("open");
    }
    function outside(e: Event) {
      if (
        e.target instanceof Element &&
        !e.target.closest(".navlinks,.mobile,.mega")
      )
        closeMenus();
    }
    window.addEventListener("hashchange", reveal);
    media.addEventListener("change", closeMenus);
    document.addEventListener("pointerdown", outside);
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        dialog.current?.showModal();
      }
      if (e.key === "Escape") closeMenus();
    }
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("hashchange", reveal);
      media.removeEventListener("change", closeMenus);
      document.removeEventListener("pointerdown", outside);
    };
  }, []);
  return (
    <div
      className={"landing " + (paused ? "still" : "")}
      id="top"
      data-theme={theme}
    >
      <div className="progress" />
      <a href="#content" className="skip">
        Skip to content
      </a>
      <header>
        <nav>
          <Brand />
          <div
            className={"navlinks " + (menu ? "open" : "")}
            onClick={() => M(false)}
          >
            {Object.entries(links)
              .slice(0, menu ? undefined : 5)
              .map(([s, v]) => (
                <a key={s} href={v}>
                  {s}
                </a>
              ))}
          </div>
          <details className="mega">
            <summary>More ▾</summary>
            <div>
              {Object.entries(links)
                .slice(5)
                .map(([s, v]) => (
                  <a
                    key={s}
                    onClick={(e) =>
                      e.currentTarget
                        .closest("details")
                        ?.removeAttribute("open")
                    }
                    href={v}
                  >
                    {s} ↗
                  </a>
                ))}
            </div>
          </details>
          <button
            aria-label="Search navigation"
            onClick={() => dialog.current?.showModal()}
          >
            <Search />
          </button>
          {!signedIn && <a href="/login">Log in</a>}
          <a className="go" href={target}>
            {signedIn ? "Dashboard" : "Get started"} ↗
          </a>
          <button
            className="mobile"
            aria-label="Navigation"
            aria-expanded={menu}
            onClick={() => M(!menu)}
          >
            <Menu />
          </button>
        </nav>
      </header>
      <dialog
        ref={dialog}
        onClose={() => Q("")}
        aria-label="Command palette"
        onKeyDown={(e) => {
          if (e.target instanceof HTMLSelectElement) return;
          if (["ArrowDown", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            const nodes = Array.from(
              e.currentTarget.querySelectorAll<HTMLElement>(
                "input,a,button,select",
              ),
            );
            nodes[
              (nodes.indexOf(document.activeElement as HTMLElement) +
                (e.key === "ArrowUp" ? -1 : 1) +
                nodes.length) %
                nodes.length
            ].focus();
          }
        }}
      >
        <input
          onKeyDown={(e) => {
            if (e.key === "Enter") dialog.current?.querySelector("a")?.click();
          }}
          placeholder="Search TokenGate…"
          aria-label="Search pages"
          autoFocus
          value={search}
          onChange={(e) => Q(e.target.value)}
        />
        {!Object.keys(links).some((k) =>
          k.toLowerCase().includes(search.toLowerCase()),
        ) && <p role="status">No matching pages.</p>}
        {Object.entries(links)
          .filter(([s]) => s.toLowerCase().includes(search.toLowerCase()))
          .map(([s, v]) => (
            <a key={s} href={v} onClick={() => dialog.current?.close()}>
              {s} ↗
            </a>
          ))}
        <div className="buttons">
          <button
            onClick={() => {
              preferences.setItem("tg-motion", paused ? "on" : "off");
              P(!paused);
            }}
          >
            {paused ? "Play motion" : "Pause motion"}
          </button>
          <select
            aria-label="Color theme"
            value={theme}
            onChange={(e) => {
              setTheme(e.target.value);
              preferences.setItem("tg-color", e.target.value);
            }}
          >
            {["violet", "ice", "aurora", "graphite", "light", "system"].map(
              (v) => (
                <option key={v}>{v}</option>
              ),
            )}
          </select>
          <button onClick={() => dialog.current?.close()}>Close</button>
        </div>
      </dialog>
      <Traces>
        <main id="content">
          <section className="mast">
            <div>
              <small>✦ &nbsp; INTELLIGENT AI GATEWAY</small>
              <h1>
                Every prompt.
                <br />
                <em>Right model.</em>
              </h1>
              <p>
                Route everyday requests to a faster model. Save reasoning power
                for harder problems and track what each decision costs.
              </p>
              <div className="buttons">
                <a className="go" href={target}>
                  {signedIn ? "Dashboard" : "Start building"} ↗
                </a>
                <a className="secondary" href="#demo">
                  <Play /> Try simulation
                </a>
              </div>
              <span>OpenAI-compatible &nbsp; / &nbsp; Self-hostable</span>
              <RouteMap paused={paused} />
            </div>
            <Core paused={paused} />
          </section>
          <div className="ticker">
            {[0, 1].map((j) => (
              <div key={j} aria-hidden={!!j}>
                {[
                  "OpenAI SDK",
                  "Next.js",
                  "Upstash Redis",
                  "TypeScript",
                  "Python",
                  "REST API",
                ].map((s) => (
                  <strong key={s}>✧ &nbsp; {s}</strong>
                ))}
              </div>
            ))}
          </div>
          <Split />
          <Journey paused={paused} />
          <section id="demo">
            <small>02 / INTERACTIVE PLAYGROUND</small>
            <h2>Put a prompt through it.</h2>
            <Demo />
          </section>
          <CompareLab />
          <Blind />
          <section id="estimate">
            <small>03 / COST CALCULATOR</small>
            <h2>What could you save?</h2>
            <Estimate />
          </section>
          <section>
            <small>04 / INSIDE THE WORKSPACE</small>
            <h2>Inspect every decision.</h2>
            <div className="bento">
              {[
                Workflow,
                Database,
                ChartSpline,
                KeyRound,
                Layers,
                Terminal,
              ].map((Icon, i) => (
                <a
                  key={i}
                  href={
                    [
                      "/playground",
                      "#demo",
                      "/dashboard",
                      "#security",
                      "/compare",
                      "#code",
                    ][i]
                  }
                  onPointerMove={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    e.currentTarget.style.setProperty(
                      "--light",
                      e.clientX - r.left + "px " + (e.clientY - r.top) + "px",
                    );
                  }}
                >
                  <Icon />
                  <Mini index={i} />
                  <h3>
                    {
                      [
                        "Routing rules",
                        "Exact cache",
                        "Cost analytics",
                        "Private access",
                        "Compare models",
                        "API integration",
                      ][i]
                    }{" "}
                    ↗
                  </h3>
                  <p>
                    {
                      [
                        "Choose auto, fast or reasoning.",
                        "Run a repeat to see a cache hit.",
                        "Review request-level estimates.",
                        "Learn how access works.",
                        "Send one prompt to both models.",
                        "Connect your existing SDK.",
                      ][i]
                    }
                  </p>
                </a>
              ))}
            </div>
            <Preview />
          </section>

          <section id="code">
            <small>05 / DEVELOPERS</small>
            <h2>One endpoint for both routes.</h2>
            <Code />
            <Console />
          </section>
          <Orbit />
          <Directory />
          <section className="duo" id="security">
            <div>
              <small>06 / INFRASTRUCTURE</small>
              <h2>Your provider. Your controls.</h2>
              <p>
                Use your own upstream credentials. Configure per-minute and
                daily request limits, disable caching or bypass it for
                individual requests.
              </p>
              <div className="buttons">
                {["Support", "AI agents", "Developers"].map((s, i) => (
                  <button key={i} aria-pressed={use === i} onClick={() => U(i)}>
                    {s}
                  </button>
                ))}
              </div>
              <p key={use}>
                {
                  [
                    "Test routine FAQs on the fast route and review complex escalations separately.",
                    "Use the gateway for text generation steps. Keep tool execution in your application.",
                    "Compare code and debugging prompts across both routes before choosing a default.",
                  ][use]
                }
              </p>
            </div>
            <div>
              <Scene paused={paused} globe />
              <div className="text-center">Illustrative network simulation</div>
            </div>
          </section>
          <section id="pricing">
            <small>07 / ACCESS & COSTS</small>
            <h2>Choose how to try it.</h2>
            <div className="duo">
              {["Browser demo", "Private deployment"].map((v, i) => (
                <div className="box" key={v}>
                  <h3>{v}</h3>
                  <h2>{i ? "Usage based" : "Free"}</h2>
                  <p>
                    {i
                      ? "Your provider and hosting charges apply. Private registration requires an invitation. No subscription checkout is offered here."
                      : "Explore routing and cost estimates with simulated responses. No provider key or payment needed."}
                  </p>
                  <a className="go" href={i ? "/docs" : "#demo"}>
                    {i ? "View setup guide" : "Run a simulation"} ↗
                  </a>
                </div>
              ))}
            </div>
          </section>
          <section id="faq">
            <small>08 / FAQ</small>
            <h2>Common questions</h2>
            <button
              onClick={() => {
                document
                  .querySelectorAll<HTMLDetailsElement>("#faq details")
                  .forEach((d) => (d.open = !expand));
                expandAll(!expand);
              }}
            >
              {expand ? "Collapse all" : "Expand all"}
            </button>
            <input
              type="search"
              placeholder="Search questions…"
              aria-label="Search FAQ"
              value={filter}
              onChange={(e) => {
                G(e.target.value);
                expandAll(false);
              }}
            />
            {faq
              .filter((a) =>
                a.join(" ").toLowerCase().includes(filter.toLowerCase()),
              )
              .map(([q, a]) => (
                <details
                  onToggle={() =>
                    expandAll(
                      !document.querySelector("#faq details:not([open])"),
                    )
                  }
                  key={q}
                  id={q.toLowerCase().replace(/[^a-z]+/g, "-")}
                >
                  <summary>{q}</summary>
                  <p>{a}</p>
                  <a href={"#" + q.toLowerCase().replace(/[^a-z]+/g, "-")}>
                    Answer link ↗
                  </a>
                </details>
              ))}
            {!faq.some((a) =>
              a.join(" ").toLowerCase().includes(filter.toLowerCase()),
            ) && <p>No matching questions.</p>}
          </section>
          <section className="final">
            <h2>
              Make every <em>token count.</em>
            </h2>
            <a className="go" href={target}>
              {signedIn ? "Dashboard" : "Create workspace"} ↗
            </a>
          </section>
          <footer>
            <div className="footgrid">
              {Object.entries({
                Product: ["Product", "Compare", "Pricing", "FAQ"],
                "Try it": ["Playground", "Calculator"],
                Developers: [
                  "Developers",
                  "Documentation",
                  "Integrations",
                  "Security",
                ],
                Workspace: ["Dashboard", "Signup", "Login"],
              }).map(([heading, labels]) => (
                <div key={heading}>
                  <h3>{heading}</h3>
                  {labels
                    .filter((label) => links[label])
                    .map((label) => (
                      <a key={label} href={links[label]}>
                        {label} ↗
                      </a>
                    ))}
                </div>
              ))}
            </div>
            <Brand />
            <a href="#top">Back to top ↑</a>
            <a href="/benchmarks">Benchmark guide</a>
            <a href="/privacy">Data handling</a>
            <a href="/solutions">Solutions</a>
            <button onClick={() => dialog.current?.showModal()}>
              Ctrl / ⌘ K
            </button>
          </footer>
        </main>
        <Wordmark />
      </Traces>
      <button
        className="motion"
        aria-label={paused ? "Enable animations" : "Pause animations"}
        title={paused ? "Enable animations" : "Pause animations"}
        onClick={() => {
          preferences.setItem("tg-motion", paused ? "on" : "off");
          P(!paused);
        }}
      >
        {paused ? <Play /> : <Pause />}
      </button>
    </div>
  );
}

