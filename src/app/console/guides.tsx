"use client";
import { useState } from "react";
import Link from "next/link";
import { useConsole } from "./frame";
const guides = [
  [
    "dashboard",
    "Explore the dashboard",
    "Select Sample data to explore synthetic traffic. Layout saves your preferred panels in this browser. Filters apply to retained requests. The chart has its own time range.",
  ],
  [
    "playground",
    "Import and restore prompts",
    "Import plain text or an exported message array. Keep draft saves one conversation in memory for this session. Restore replaces the editor contents.",
  ],
  [
    "logs",
    "Find a request",
    "Search by ID, model or routing reason. Select the star next to a timestamp, then sort by Pinned first. Bookmarks disappear on reload.",
  ],
  [
    "costs",
    "Estimate monthly savings",
    "Set volume, cache hits, fast share and token counts. Compare projected spend with the all-reasoning baseline.",
  ],
  [
    "settings",
    "Control motion and density",
    "Change the theme, polling interval or animation quality. Disable animation for a quieter workspace.",
  ],
  [
    "routing",
    "Review routing rules",
    "Preview a prompt and inspect the route before publishing a policy. Review saved versions before rollback.",
  ],
  [
    "traces",
    "Investigate latency",
    "Open a retained request and check its recorded stages. Compare cache hits and misses separately.",
  ],
  [
    "docs",
    "Connect your client",
    "Use the gateway base URL ending in /api/v1. Keep gateway keys on your server.",
  ],
  [
    "alerts",
    "Review local alerts",
    "Set spend and latency thresholds. The console checks retained completions while it is open.",
  ],
];
export default function Guides() {
  const { path } = useConsole(),
    [q, Q] = useState("");
  const news = path === "changelog",
    items = (news ? guides.slice(0, 4) : guides).filter((g) =>
      g.join(" ").toLowerCase().includes(q.toLowerCase()),
    );
  return (
    <>
      {news ? (
        <p>
          Workspace update · Dashboard, prompt editing, bookmarks and
          projections
        </p>
      ) : (
        <input
          type="search"
          placeholder="Search workspace guides"
          aria-label="Search guides"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
      )}
      <div className="pair">
        {items.map(([href, title, body]) => (
          <article key={href}>
            <small>{href.toUpperCase()}</small>
            <h2>{title}</h2>
            <p>{body}</p>
            <Link href={"/" + href}>Open {href} ↗</Link>
          </article>
        ))}
      </div>
      {!items.length && <p>No matching guides.</p>}
    </>
  );
}
