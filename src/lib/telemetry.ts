import { redis } from "./cache";
import { mock } from "./config";
export type Entry = {
  requestId: string;
  stages?: Record<string, number>;
  bypass?: boolean;
  firstTokenMs?: number;
  input: number;
  output: number;
  time: number;
  model: string;
  hit: boolean;
  cost: number;
  baseline: number;
  latency: number;
  reason: string;
};
export interface Store {
  append(e: Entry): Promise<void>;
  list(): Promise<Entry[]>;
}
const state = globalThis as typeof globalThis & {
  tgLogs?: Map<string, Entry[]>;
};
export function store(scope: string): Store {
  const all = (state.tgLogs ??= new Map<string, Entry[]>());
  const logs = all.get(scope) ?? [];
  all.set(scope, logs);
  const id = "tg:logs:v2:" + mock + ":" + scope;
  return {
    async append(e) {
      logs.unshift(e);
      logs.length = Math.min(logs.length, 1000);
      if (redis)
        try {
          await redis.multi().lpush(id, e).ltrim(id, 0, 999).exec();
        } catch {}
    },
    async list() {
      if (redis)
        try {
          return await redis.lrange<Entry>(id, 0, 999);
        } catch {}
      return logs.slice();
    },
  };
}
export function summarize(rows: Entry[]) {
  const n = rows.length;
  const sum = (f: (e: Entry) => number) => rows.reduce((s, e) => s + f(e), 0);
  const actualCost = sum((e) => e.cost),
    baselineCost = sum((e) => e.baseline),
    totalSavings = baselineCost - actualCost;
  return {
    mock,
    totalRequests: n,
    totalTokens: sum((e) => e.input + e.output),
    models: Array.from(new Set(rows.map((e) => e.model))).map((model) => ({
      model,
      count: sum((e) => Number(e.model === model)),
      cost: sum((e) => (e.model === model ? e.cost : 0)),
    })),
    cacheHitRate: (100 * sum((e) => Number(e.hit))) / (n || 1),
    actualCost,
    baselineCost,
    totalSavings,
    savingsPercent: baselineCost ? (100 * totalSavings) / baselineCost : 0,
    cacheSavings: sum((e) => (e.hit ? e.baseline : 0)),
    avgLatency: Math.round(sum((e) => e.latency) / (n || 1)),
    p95Latency:
      rows.map((e) => e.latency).sort((a, b) => a - b)[
        Math.ceil(n * 0.95) - 1
      ] ?? 0,
    recent: rows.slice(0, 20),
  };
}
