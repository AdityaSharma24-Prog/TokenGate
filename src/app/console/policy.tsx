import { useState, useRef } from "react";
import { useConsole, download } from "./frame";
import { type Rule, decide, validRule } from "@/lib/policy";
import type { Message } from "@/lib/classify";
import { GripVertical, ArrowUp, ArrowDown, Trash2 } from "lucide-react";
export function Policy({ messages }: { messages: Message[] }) {
  const { data, refresh } = useConsole();
  const history = data?.policies || [];
  const [draft, D] = useState<Rule[] | null>(null),
    [notice, N] = useState(""),
    [busy, W] = useState(false);
  const drag = useRef(-1);
  const rules = draft ?? history[0]?.rules ?? [];
  const preview = decide(messages, "auto", rules, data?.cheap, data?.strong);
  function move(i: number, j: number) {
    if (i < 0 || j < 0 || j >= rules.length || i >= rules.length) return;
    const copy = rules.slice();
    copy.splice(j, 0, ...copy.splice(i, 1));
    D(copy);
  }
  async function publish() {
    if (
      !confirm(
        "Publish these rules for your account’s automatic requests? Changes can affect cost and quality.",
      )
    )
      return;
    W(true);
    try {
      const r = await fetch("/api/policy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rules),
      });
      if (!r.ok) {
        N((await r.json()).error);
        return;
      }
      refresh();
      N("Published. Forced routes still take priority.");
      D(null);
    } catch {
      N("Could not verify publication. Refresh before retrying.");
    } finally {
      W(false);
    }
  }
  return (
    <article>
      <div className="line">
        <h2>Automatic routing policy</h2>
        <small>{draft ? "DRAFT" : "CURRENT"}</small>
      </div>
      <p>
        First matching enabled rule wins. Otherwise TokenGate uses its default
        classifier. Test with the editor below. Only published rules apply to
        runs.
      </p>
      <p>
        {data?.redis
          ? "Account storage · last 10 versions"
          : "Temporary server memory · resets on restart"}{" "}
        · Sign in to publish. Avoid confidential keywords.
      </p>
      <fieldset disabled={busy}>
        {rules.map((r, i) => {
          const update = (patch: Partial<Rule>) =>
            D(rules.map((item, n) => (i === n ? { ...item, ...patch } : item)));
          return (
            <div
              key={i}
              draggable
              onDragStart={() => (drag.current = i)}
              onDragEnd={() => (drag.current = -1)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                move(drag.current, i);
              }}
              className="line tools ruleV"
            >
              <GripVertical />
              {i + 1}
              <input
                type="checkbox"
                aria-label="Enabled"
                checked={r.enabled}
                onChange={() => update({ enabled: !r.enabled })}
              />
              <select
                aria-label="Condition"
                value={r.kind}
                onChange={(e) =>
                  update({ kind: e.target.value as Rule["kind"], value: "" })
                }
              >
                <option value="contains">Contains</option>
                <option value="tokens">Tokens ≥</option>
                <option value="depth">Messages ≥</option>
              </select>
              <input
                aria-label="Rule value"
                aria-invalid={!validRule(r)}
                value={r.value}
                maxLength={80}
                placeholder={
                  r.kind === "contains" ? "Keyword" : "Positive integer"
                }
                onChange={(e) => update({ value: e.target.value })}
              />
              <select
                aria-label="Route"
                value={r.target}
                onChange={(e) =>
                  update({ target: e.target.value as Rule["target"] })
                }
              >
                <option value="cheap">Fast</option>
                <option value="strong">Reasoning</option>
              </select>
              <button
                title="Move earlier"
                disabled={!i}
                onClick={() => move(i, i - 1)}
              >
                <ArrowUp />
              </button>
              <button
                title="Move later"
                disabled={i === rules.length - 1}
                onClick={() => move(i, i + 1)}
              >
                <ArrowDown />
              </button>
              <button
                title="Remove rule"
                onClick={() => D(rules.filter((_, n) => i !== n))}
              >
                <Trash2 />
              </button>
            </div>
          );
        })}
        <div className="line tools">
          <button
            disabled={rules.length >= 12}
            onClick={() =>
              D([
                ...rules,
                {
                  enabled: true,
                  kind: "contains",
                  value: "",
                  target: "strong",
                },
              ])
            }
          >
            + Add rule
          </button>
          <button disabled={!draft} onClick={() => D(null)}>
            Discard draft
          </button>
          <button onClick={() => download(JSON.stringify(rules, null, 2))}>
            Export
          </button>
          {!!history.length && (
            <select
              value=""
              aria-label="Restore version as draft"
              onChange={(e) => D(history[+e.target.value].rules)}
            >
              <option value="" disabled>
                Restore as draft
              </option>
              {history.map((v, i) => (
                <option key={v.time} value={i}>
                  {new Date(v.time).toLocaleString()}
                </option>
              ))}
            </select>
          )}
          <button
            className="run"
            disabled={!draft || !rules.every(validRule)}
            onClick={publish}
          >
            Publish rules
          </button>
        </div>
      </fieldset>
      <p>
        Preview · {preview.reason} → {preview.selectedModel}
      </p>
      <span role="status">{notice}</span>
    </article>
  );
}
