"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Layers,
  PanelLeft,
  LayoutDashboard,
  Terminal,
  GitCompare,
  Library,
  ChartSpline,
  Logs,
  Route,
  Database,
  Coins,
  Boxes,
  Bell,
  Settings,
  FileText,
  Activity,
  Plug,
  Server,
  ClipboardCheck,
  Rocket,
  BookOpen,
  Search,
  Pause,
  Play,
  RefreshCw,
  LogOut,
  Maximize,
} from "lucide-react";
import { useGateway } from "../workspace";
import type { Entry } from "@/lib/telemetry";
import "./console.css";
import "./v2.css";
import "./v3.css";
import "./workspace.css";
import {
  Radio,
  Waypoints,
  BrainCircuit,
  KeyRound,
  FolderClock,
  ChartColumn,
  ChevronDown,
  Star,
} from "lucide-react";
import sections from "./sections.json";
const catalog = [
  ["dashboard", "Overview", LayoutDashboard],
  ["playground", "Playground", Terminal],
  ["compare", "Compare", GitCompare],
  ["prompts", "Prompt library", Library],
  ["analytics", "Analytics", ChartSpline],
  ["logs", "Request logs", Logs],
  ["costs", "Costs", Coins],
  ["cache", "Cache", Database],
  ["alerts", "Alerts", Bell],
  ["reports", "Reports", FileText],
  ["routing", "Routing", Route],
  ["evaluations", "Evaluations", ClipboardCheck],
  ["models", "Models", Boxes],
  ["providers", "Providers", Server],
  ["integrations", "Integrations", Plug],
  ["status", "System status", Activity],
  ["activity", "Activity", Logs],
  ["onboarding", "Setup", Rocket],
  ["settings", "Settings", Settings],
  ["traffic", "Live traffic", Radio],
  ["traces", "Traces", Waypoints],
  ["usage", "Usage", ChartColumn],
  ["assistant", "Insights", BrainCircuit],
  ["sessions", "Sessions", FolderClock],
  ["keys", "API keys", KeyRound],
  ["help", "Help center", Library],
  ["changelog", "What’s new", Rocket],
] as const;
const ordered = Object.values(sections).flat();
export const pages = [...catalog].sort(
  ([a], [b]) => ordered.indexOf(a) - ordered.indexOf(b),
);
const sectionOf = (slug: string) =>
  Object.entries(sections).find(([, ids]) => ids.includes(slug))?.[0] ??
  "Workspace";
type Snapshot = {
  policies: import("@/lib/policy").Version[];
  rows: Entry[];
  cheap: string;
  strong: string;
  rates: Record<string, number[]>;
  redis: boolean;
  cache: boolean;
};
const initial = {
  accent: "#b59aff",
  favorites: [] as string[],
  hidden: [] as string[],
  theme: "Midnight",
  privacy: false,
  motion: true,
  folded: false,
  intensity: "Balanced",
  width: 232,
  engine: true,
  charts: true,
  tiles: true,
  engineFirst: false,
  compact: false,
  interval: 5,
  budget: 0,
  slow: 1000,
};
function useData(mock: boolean) {
  const token = useGateway(),
    path = usePathname().slice(1);
  const [recovery, recover] = useState<import("@/lib/classify").Message[]>([]);
  const [pins, pin] = useState<string[]>([]);
  const latest = useRef<Entry[]>([]);
  const [data, D] = useState<Snapshot>(),
    [error, E] = useState(""),
    [stamp, T] = useState(0),
    [pause, P] = useState(false),
    [tick, R] = useState(0),
    [prefs, S] = useState(initial),
    [library, L] = useState<string[]>([]),
    [draft, F] = useState(""),
    [scores, V] = useState<string[]>([]);
  useEffect(() => {
    try {
      S({ ...initial, ...JSON.parse(localStorage.getItem("tg-ui") || "{}") });
    } catch {}
  }, []);
  function save(next: Partial<typeof initial>) {
    const v = { ...prefs, ...next };
    S(v);
    try {
      localStorage.setItem("tg-ui", JSON.stringify(v));
    } catch {}
  }
  useEffect(() => {
    let stop = false,
      timer: number,
      ctrl: AbortController;
    async function read() {
      ctrl = new AbortController();
      const limit = setTimeout(() => ctrl.abort(), 12000);
      try {
        const r = await fetch(
          "/api/metrics?view=workspace&after=" +
            encodeURIComponent(latest.current[0]?.requestId || ""),
          {
            headers: token ? { Authorization: "Bearer " + token } : {},
            signal: ctrl.signal,
            cache: "no-store",
          },
        );
        if (r.status === 401 || r.status === 403) {
          latest.current = [];
          D(undefined);
        }
        if (!r.ok) throw Error("Metrics unavailable · HTTP " + r.status);
        const snap = await r.json();
        if (!stop) {
          latest.current = snap.incremental
            ? [...snap.rows, ...latest.current].slice(0, snap.retained)
            : snap.rows;
          D({ ...snap, rows: latest.current });
          E("");
          T(Date.now());
        }
      } catch (e) {
        if (!stop) E(e instanceof Error ? e.message : "Offline");
      } finally {
        clearTimeout(limit);
        if (!stop && !pause)
          timer = window.setTimeout(() => {
            if (!document.hidden) read();
          }, prefs.interval * 1000);
      }
    }
    function wake() {
      if (!document.hidden && !pause) {
        clearTimeout(timer);
        ctrl.abort();
        R((v) => v + 1);
      }
    }
    read();
    document.addEventListener("visibilitychange", wake);
    return () => {
      stop = true;
      clearTimeout(timer);
      ctrl.abort();
      document.removeEventListener("visibilitychange", wake);
    };
  }, [tick, pause, prefs.interval, token]);
  return {
    path,
    recovery,
    recover,
    pins,
    pin,
    mock,
    data,
    stamp,
    error,
    pause,
    P,
    prefs,
    save,
    refresh: () => R((v) => v + 1),
    library,
    L,
    draft,
    F,
    scores,
    V,
  };
}
const Context = createContext<ReturnType<typeof useData> | null>(null);
export const useConsole = () => useContext(Context)!;
export function download(content: string, ext = "json") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
  a.download = "tokengate-" + Date.now() + "." + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function ConsoleFrame({
  children,
  name,
  mock,
}: {
  children: ReactNode;
  name?: string;
  mock: boolean;
}) {
  const state = useData(mock),
    { path, prefs, save, error, stamp, pause, P, refresh } = state;
  const mini = prefs.folded;
  const groups: [string, string[]][] = [
    ["Favorites", prefs.favorites],
    ...Object.entries(sections),
  ];
  function flip(key: "favorites" | "hidden", value: string) {
    save({
      [key]: prefs[key].includes(value)
        ? prefs[key].filter((v) => v !== value)
        : [...prefs[key], value],
    });
  }

  const [open, O] = useState(false),
    [query, Q] = useState(""),
    [notice, N] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  function toggle() {
    if (matchMedia("(max-width:900px)").matches) O((v) => !v);
    else save({ folded: !mini });
  }
  useEffect(() => {
    const mq = matchMedia("(max-width:900px)");
    function close() {
      O(false);
    }
    mq.addEventListener("change", close);
    O(false);
    dialog.current?.close();
    return () => mq.removeEventListener("change", close);
  }, [path]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") O(false);
      if (
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !document.querySelector("dialog[open]") &&
        !/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName) &&
        ["/", "?"].includes(e.key)
      ) {
        e.preventDefault();
        dialog.current?.showModal();
      }
      if (e.ctrlKey || e.metaKey) {
        if (e.key === "k") {
          e.preventDefault();
          dialog.current?.showModal();
        }
        if (
          e.key === "b" &&
          !(
            e.target instanceof HTMLInputElement ||
            e.target instanceof HTMLTextAreaElement
          )
        ) {
          e.preventDefault();
          toggle();
        }
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [prefs]);
  return (
    <Context.Provider value={state}>
      <div
        className={[
          "tg",
          mini ? "fold" : "",
          open ? "shown" : "",
          prefs.motion ? "" : "quiet",
          prefs.compact ? "dense" : "",
        ].join(" ")}
        data-theme={prefs.theme}
        data-power={prefs.intensity}
        style={
          {
            "--v": prefs.accent,
            "--side": prefs.width + "px",
          } as React.CSSProperties
        }
      >
        {open && (
          <button
            className="shade"
            aria-label="Close menu"
            onClick={() => O(false)}
          />
        )}
        <aside
          onClick={(e) => {
            if ((e.target as Element).closest("a")) O(false);
          }}
        >
          <Link className="identity" href="/">
            <Layers />
            <strong>TokenGate</strong>
          </Link>
          <Link href="/playground" className="quickV" title="New request">
            <Terminal />
            <strong>New request</strong>
          </Link>
          {groups.map(
            ([group, slugs]) =>
              slugs.length > 0 && (
                <div key={group} className="groupV">
                  <button
                    className="groupTrigger"
                    aria-expanded={!prefs.hidden.includes(group)}
                    onClick={() => flip("hidden", group)}
                  >
                    {group}
                    <ChevronDown />
                  </button>
                  <div
                    className={prefs.hidden.includes(group) ? "closedV" : ""}
                  >
                    {pages
                      .filter(([slug]) => slugs.includes(slug))
                      .map(([slug, label, Icon]) => (
                        <div className="navV" key={slug}>
                          <Link
                            title={label}
                            aria-current={path === slug ? "page" : undefined}
                            href={"/" + slug}
                          >
                            <Icon />
                            <strong>{label}</strong>
                          </Link>
                          <button
                            className="starV"
                            title={"Favorite " + label}
                            aria-pressed={prefs.favorites.includes(slug)}
                            onClick={() => flip("favorites", slug)}
                          >
                            <Star />
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
              ),
          )}
          <Link href="/docs" title="API guide">
            <BookOpen />
            <strong>API guide</strong>
          </Link>
        </aside>
        <div className="desk" inert={open}>
          <div className="bar">
            <button title="Toggle menu" onClick={toggle}>
              <PanelLeft />
            </button>
            <strong>{name || "Gateway"}</strong>
            <span className="crumb">
              {" "}
              / {pages.find(([id]) => id === path)?.[1]}
            </span>
            <small className="mode">{mock ? "Mock" : "Live · paid"}</small>
            <button
              style={{ marginLeft: "auto" }}
              title="Search pages"
              onClick={() => dialog.current?.showModal()}
            >
              <Search />
              <span>Search · Ctrl K</span>
            </button>
            <button
              title="Fullscreen"
              onClick={async () => {
                try {
                  if (document.fullscreenElement)
                    await document.exitFullscreen();
                  else await document.documentElement.requestFullscreen();
                } catch {
                  N("Fullscreen unavailable");
                }
              }}
            >
              <Maximize />
            </button>
            <Link href="/alerts" title="Alerts">
              <Bell />
              {state.data &&
                ((prefs.budget > 0 &&
                  state.data.rows.reduce((n, r) => n + r.cost, 0) >=
                    prefs.budget) ||
                  (prefs.slow > 0 &&
                    state.data.rows.some((r) => r.latency >= prefs.slow))) && (
                  <i className="dot" />
                )}
            </Link>
            {name ? (
              <button
                title="Sign out"
                onClick={async () => {
                  try {
                    if (
                      (
                        await fetch("/api/account", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "logout" }),
                        })
                      ).ok
                    )
                      return location.assign("/");
                  } catch {}
                  N("Sign out failed. Retry.");
                }}
              >
                <LogOut />
              </button>
            ) : (
              <Link href="/login">Login</Link>
            )}
          </div>
          <main>
            <div className="ambient" aria-hidden />
            <div className="line">
              <div>
                <small className="overV">
                  {path === "dashboard"
                    ? "WORKSPACE OVERVIEW"
                    : "TOKENGATE / " + sectionOf(path).toUpperCase()}
                </small>
                <h1>
                  {path === "dashboard"
                    ? name
                      ? (stamp
                          ? ["Good morning", "Good afternoon", "Good evening"][
                              Math.min(
                                2,
                                Math.max(
                                  0,
                                  Math.floor(
                                    (new Date(stamp).getHours() - 6) / 6,
                                  ),
                                ),
                              )
                            ]
                          : "Welcome") +
                        ", " +
                        name
                      : "Gateway overview"
                    : pages.find(([id]) => id === path)?.[1]}
                </h1>
              </div>
              <div className="line">
                <span className="sync">
                  {error
                    ? "Stale"
                    : pause
                      ? "Paused"
                      : stamp
                        ? "Synced " + new Date(stamp).toLocaleTimeString()
                        : "Connecting…"}
                </span>
                <button
                  title={pause ? "Resume polling" : "Pause polling"}
                  onClick={() => P(!pause)}
                >
                  {pause ? <Play /> : <Pause />}
                </button>
                <button title="Refresh" onClick={refresh}>
                  <RefreshCw key={stamp} />
                </button>
              </div>
            </div>
            {(error || notice) && <p role="alert">{error || notice}</p>}
            <div key={path} className="enter">
              {children}
            </div>
          </main>
          <div className="dock">
            {pages
              .filter(([id]) =>
                ["dashboard", "playground", "compare"].includes(id),
              )
              .map(([s, l, I]) => (
                <Link
                  key={s}
                  aria-current={path === s ? "page" : undefined}
                  href={"/" + s}
                >
                  <I />
                  {l}
                </Link>
              ))}
            <button onClick={toggle}>
              <PanelLeft />
              More
            </button>
          </div>
        </div>
        <dialog
          onKeyDown={(e) => {
            if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
            e.preventDefault();
            const items = Array.from(
              e.currentTarget.querySelectorAll<HTMLElement>("input,a,button"),
            );
            items[
              (items.indexOf(document.activeElement as HTMLElement) +
                (e.key === "ArrowUp" ? -1 : 1) +
                items.length) %
                items.length
            ]?.focus();
          }}
          ref={dialog}
          onClose={() => Q("")}
          aria-label="Page search"
        >
          <div className="line">
            <input
              autoFocus
              placeholder="Search pages or actions…"
              aria-label="Search workspace"
              value={query}
              onChange={(e) => Q(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter")
                  dialog.current
                    ?.querySelector<HTMLElement>("a,button:not(.dismiss)")
                    ?.click();
              }}
            />
            <button className="dismiss" onClick={() => dialog.current?.close()}>
              Close
            </button>
          </div>
          {pages
            .filter(([id, l]) =>
              [sectionOf(id), l, id]
                .join(" ")
                .toLowerCase()
                .includes(query.trim().toLowerCase()),
            )
            .map(([s, l, I]) => (
              <Link
                key={s}
                href={"/" + s}
                onClick={() => dialog.current?.close()}
              >
                <I />
                {l}
                <small style={{ marginLeft: "auto" }}>{sectionOf(s)}</small>
              </Link>
            ))}
          {[
            ["Refresh metrics", refresh],
            ["Toggle motion", () => save({ motion: !prefs.motion })],
            ["Toggle density", () => save({ compact: !prefs.compact })],
            ["Toggle polling", () => P(!pause)],
          ].map(
            ([title, action]) =>
              String(title).toLowerCase().includes(query.toLowerCase()) && (
                <button
                  key={String(title)}
                  onClick={() => {
                    (action as () => void)();
                    dialog.current?.close();
                  }}
                >
                  {String(title)}
                </button>
              ),
          )}{" "}
        </dialog>
      </div>
    </Context.Provider>
  );
}
