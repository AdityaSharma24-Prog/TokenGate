"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { KeyRound, Copy } from "lucide-react";
export default function Keys() {
  const [items, I] = useState<
      {
        name: string;
        id: string;
        suffix: string;
        expires: number;
        scope: string;
      }[]
    >([]),
    [secret, S] = useState(""),
    [info, N] = useState("Checking account…"),
    [busy, W] = useState(true),
    [ready, A] = useState(false);
  async function send(body?: object) {
    W(true);
    S("");
    try {
      const r = await fetch(
        "/api/keys",
        body
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            }
          : { cache: "no-store" },
      );
      const data = await r.json();
      if (!r.ok) {
        N(data.error);
        if (r.status === 401) {
          A(false);
          I([]);
        }
        return;
      }
      A(true);
      I(data.items);
      S(data.secret || "");
      N(
        (data.persistent
          ? "Redis"
          : "Temporary memory · keys expire on restart") +
          " · " +
          data.items.length +
          " / 20",
      );
    } catch {
      N("Unable to refresh keys. Check your connection.");
    } finally {
      W(false);
    }
  }
  useEffect(() => {
    send();
  }, []);
  return (
    <>
      <p role="status">{info}</p>
      {ready ? (
        <>
          <article>
            <h2>
              <KeyRound /> Create personal key
            </h2>
            <p>
              Metrics access is read-only. Gateway access also allows requests
              that can incur charges in live mode.
            </p>
            <form
              className="line tools"
              onSubmit={(e) => {
                e.preventDefault();
                const v = Object.fromEntries(new FormData(e.currentTarget));
                send({ ...v, days: Number(v.days) });
              }}
            >
              <input
                required
                placeholder="Key name"
                aria-label="Key name"
                name="name"
                maxLength={48}
              />
              <select name="scope" aria-label="Permission">
                <option value="metrics">Metrics only</option>
                <option value="gateway">Gateway + metrics</option>
              </select>
              <select name="days" aria-label="Expires in">
                {[1, 7, 30, 90].map((n) => (
                  <option key={n} value={n}>
                    {n} day{n > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
              <button disabled={busy || !!secret} className="run">
                Create key
              </button>
            </form>
            {secret && (
              <>
                <p>Copy now. Only the last four characters are shown later.</p>
                <pre>{secret}</pre>
                <div className="line tools">
                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(secret);
                        N("Key copied");
                      } catch {
                        N("Select and copy the key manually.");
                      }
                    }}
                  >
                    <Copy />
                    Copy
                  </button>
                  <button onClick={() => S("")}>Hide permanently</button>
                </div>
              </>
            )}
          </article>
          <article>
            <h2>Credentials</h2>
            {items.map((x) => (
              <div className="line" key={x.id}>
                <strong>{x.name}</strong>
                <span>
                  ••••{x.suffix} · {x.scope} ·{" "}
                  {x.expires < Date.now()
                    ? "Expired"
                    : "Expires " + new Date(x.expires).toLocaleDateString()}
                </span>
                <button
                  disabled={busy || !!secret}
                  onClick={() => {
                    if (
                      confirm(
                        "Revoke " +
                          x.name +
                          "? Applications using it will lose access.",
                      )
                    )
                      send({ remove: x.id });
                  }}
                >
                  Revoke
                </button>
              </div>
            ))}
          </article>
        </>
      ) : (
        <Link href="/login">Sign in ↗</Link>
      )}
    </>
  );
}
