import { redis } from "./cache";
import { mock } from "./config";
import { locked } from "./access";
import type { Version } from "./policy";
const g = globalThis as typeof globalThis & {
  tgPolicies?: Map<string, Version[]>;
};
const memory = (g.tgPolicies ??= new Map<string, Version[]>());
export async function versions(
  scope: string,
  append?: Version,
): Promise<Version[]> {
  if (scope === "default") return [];
  const k = "tg:policies:" + mock + ":" + locked + ":" + scope;
  if (redis) {
    if (append) await redis.multi().lpush(k, append).ltrim(k, 0, 9).exec();
    return redis.lrange<Version>(k, 0, 9);
  }
  if (append) memory.set(k, [append, ...(memory.get(k) ?? [])].slice(0, 10));
  return memory.get(k) ?? [];
}
