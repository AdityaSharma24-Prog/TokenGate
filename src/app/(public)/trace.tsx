"use client";
import { createContext, useContext, useState, type ReactNode } from "react";

import { useRef } from "react";
import { classify, tokens, type Mode } from "@/lib/classify";
export const initial = [100000, 800, 250, 65, 15, 2.5, 10, 0.15, 0.6, 0];
export const defaults = {
  mode: "auto" as Mode,
  cap: 256,
  temperature: 0.7,
  skip: false,
};
export function price(
  v: number[],
  input: number,
  output: number,
  fast = false,
) {
  const index = fast ? 7 : 5;
  return (input * v[index] + output * v[index + 1]) / 1e6;
}
function useSimulation() {
  const [rates, setRates] = useState(initial);
  const cache = useRef(new Map<string, number>()),
    seq = useRef(0);
  function simulate(prompt: string, settings = defaults) {
    const { selectedModel: model, reason } = classify(
      [{ role: "user", content: prompt }],
      settings.mode,
    );
    const key = JSON.stringify([
      model,
      prompt,
      settings.temperature,
      settings.cap,
    ]);
    const hit = !settings.skip && (cache.current.get(key) ?? 0) > Date.now();
    if (!hit && !settings.skip) {
      cache.current.delete(key);
      if (cache.current.size >= 50)
        cache.current.delete(cache.current.keys().next().value!);
      cache.current.set(key, Date.now() + 3600000);
    }
    const answer = (
      /what is an api|explain an api/i.test(prompt)
        ? "An API defines how software systems exchange requests and responses."
        : /rate limiter/i.test(prompt)
          ? "Use a token bucket per tenant with atomic Redis updates and return 429 when the bucket is empty."
          : "Sample response via the " +
            model +
            " route. Connect a provider in a private workspace for generated text."
    ).slice(0, settings.cap * 4);
    const input = tokens(prompt) + 6,
      output = tokens(answer),
      lane = hit ? 2 : model === "Fast" ? 0 : 1;
    const row = {
      prompt,
      text: prompt,
      settings,
      model,
      reason: hit ? "Exact repeat" : reason,
      input,
      output,
      answer,
      lane,
      hit,
      ms: hit ? 12 : lane ? 810 : 215,
      base: price(rates, input, output),
      cost: hit ? 0 : price(rates, input, output, !lane),
      id: ++seq.current,
    };
    set((rows) => [row, ...rows].slice(0, 20));
    return row;
  }
  const [runs, set] = useState<ReturnType<typeof simulate>[]>([]);
  return {
    runs,
    rates,
    setRates,
    simulate,
    reset: () => {
      cache.current.clear();
      set([]);
    },
  };
}
const Context = createContext<ReturnType<typeof useSimulation> | null>(null);
export const useTrace = () => useContext(Context)!;
export function Traces({ children }: { children: ReactNode }) {
  const value = useSimulation();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function ActivityFeed() {
  const { runs } = useTrace();
  return (
    <div className="tracefeed">
      <small>YOUR ROUTES · THIS TAB ONLY</small>
      {runs.length ? (
        runs.slice(0, 5).map((r) => (
          <div key={r.id}>
            <strong>{["Fast", "Reasoning", "Cache"][r.lane]}</strong>
            <span>{r.reason}</span>
            <span>~{r.input} tokens</span>
          </div>
        ))
      ) : (
        <p>
          Run a prompt in the gateway to see your own simulation history here.
        </p>
      )}
      <a href="#top">Route another prompt ↑</a>
    </div>
  );
}
