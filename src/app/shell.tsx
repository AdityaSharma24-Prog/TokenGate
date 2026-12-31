"use client";
import { createContext } from "react";
export const SignedIn = createContext(false);
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Waypoints, ArrowUpRight, LogOut } from "lucide-react";
import { ConsoleFrame, pages } from "./console/frame";
import { Workspace } from "./workspace";
export default function Shell({
  children,
  name,
  locked,
  mock,
}: {
  children: React.ReactNode;
  name?: string;
  locked: boolean;
  mock: boolean;
}) {
  const path = usePathname(),
    app = pages.some(([slug]) => path === "/" + slug);
  if (app)
    return (
      <Workspace locked={locked && !name}>
        <ConsoleFrame name={name} mock={mock}>
          {children}
        </ConsoleFrame>
      </Workspace>
    );
  if (path === "/")
    return (
      <SignedIn.Provider value={Boolean(name)}>{children}</SignedIn.Provider>
    );
  return (
    <>
      <header>
        <nav>
          <Link className="brand" href="/">
            <Waypoints />
            TokenGate
          </Link>
          <>
            <Link href="/#features">Features</Link>
            <Link href="/#estimate">Calculator</Link>
            <Link href="/docs">Docs</Link>
          </>
          {name ? (
            <>
              <Link href="/dashboard">Dashboard</Link>
              <button
                aria-label="Log out"
                onClick={async () => {
                  const r = await fetch("/api/account", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "logout" }),
                  });
                  if (r.ok) location.assign("/");
                }}
              >
                <LogOut />
              </button>
            </>
          ) : (
            <>
              <Link href="/login">Log in</Link>
              <Link className="cta" href="/signup">
                Sign up <ArrowUpRight />
              </Link>
            </>
          )}
        </nav>
      </header>
      <main>{children}</main>
    </>
  );
}
