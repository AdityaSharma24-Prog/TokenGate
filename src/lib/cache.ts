import { Redis } from "@upstash/redis";
export const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? Redis.fromEnv({ retry: false })
    : null;
export type Completion = {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: {
    index: number;
    message: { role: string; content: string };
    finish_reason: string;
  }[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
};
const state = globalThis as typeof globalThis & {
  tgCache?: Map<string, { expires: number; value: Completion }>;
};
const memory = (state.tgCache ??= new Map());
export async function read(k: string): Promise<Completion | null> {
  if (redis)
    try {
      return await redis.get<Completion>(k);
    } catch {}
  const item = memory.get(k);
  return item && item.expires > Date.now() ? item.value : null;
}
export async function write(k: string, value: Completion) {
  if (redis)
    try {
      await redis.set(k, value, { ex: 3600 });
      return;
    } catch {}
  if (memory.size >= 256) memory.delete(memory.keys().next().value!);
  memory.set(k, { expires: Date.now() + 3600000, value });
}
