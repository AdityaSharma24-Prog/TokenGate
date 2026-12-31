"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
export default function Auth() {
  const signup = usePathname() === "/signup";
  const [error, set] = useState(""),
    [busy, B] = useState(false);
  return (
    <section className="auth">
      <div>
        <small>01 / WORKSPACE ACCESS</small>
        <h1>{signup ? "Start routing." : "Welcome back."}</h1>
        <p>
          Track requests, compare model responses and measure your savings in
          one workspace.
        </p>
      </div>
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          B(true);
          set("");
          try {
            const res = await fetch("/api/account", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...Object.fromEntries(new FormData(e.currentTarget)),
                action: signup ? "signup" : "login",
              }),
            });
            if (res.ok) {
              location.assign(signup ? "/playground" : "/dashboard");
              return;
            }
            set((await res.json()).error);
          } catch {
            set("Account service unavailable");
          }
          B(false);
        }}
      >
        <h2>{signup ? "Create workspace" : "Log in"}</h2>
        {signup && (
          <label>
            Workspace
            <input
              name="name"
              required
              maxLength={48}
              placeholder="Acme Labs"
            />
          </label>
        )}
        <label>
          Email
          <input type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            required
            minLength={12}
            maxLength={256}
            placeholder="12 characters minimum"
            autoComplete={signup ? "new-password" : "current-password"}
          />
        </label>
        {signup && (
          <label>
            Invitation for private deployments
            <input name="invite" type="password" autoComplete="off" />
          </label>
        )}
        <button className="cta" disabled={busy}>
          {busy ? "Please wait…" : signup ? "Create account →" : "Log in →"}
        </button>
        <p role="alert">{error}</p>
        <Link href={signup ? "/login" : "/signup"}>
          {signup ? "Already registered? Log in" : "Create an account"}
        </Link>
      </form>
    </section>
  );
}
