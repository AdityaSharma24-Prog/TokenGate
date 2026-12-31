"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import { LockKeyhole } from "lucide-react";
const Session = createContext("");
export const useGateway = () => useContext(Session);
export function Workspace({
  locked,
  children,
}: {
  locked: boolean;
  children: ReactNode;
}) {
  const [token, set] = useState(""),
    [status, update] = useState("");
  if (!locked) return children;
  if (token)
    return (
      <Session.Provider value={token}>
        <button className="ml-auto mt-4" onClick={() => set("")}>
          Lock workspace
        </button>
        {children}
      </Session.Provider>
    );
  return (
    <form
      className="panel unlock"
      onSubmit={async (e) => {
        e.preventDefault();
        const value = String(new FormData(e.currentTarget).get("key")).trim();
        update("Checking access…");
        try {
          const res = await fetch("/api/metrics", {
            headers: { Authorization: "Bearer " + value },
          });
          if (!res.ok) {
            update((await res.json()).error.message);
            return;
          }
          update("");
          set(value);
        } catch {
          update("Gateway unavailable. Try again.");
        }
      }}
    >
      <LockKeyhole color="#69f5c1" />
      <h1 className="dash">Private workspace</h1>
      <p>
        Enter your TokenGate key. It stays in memory until you lock or reload
        this tab.
      </p>
      <input
        required
        type="password"
        autoComplete="off"
        aria-label="Gateway key"
        name="key"
        placeholder="Gateway key"
      />
      <button className="primary">Unlock workspace</button>
      <p role="status">{status}</p>
    </form>
  );
}
