import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { redis } from "./cache";
import { locked, authorize, problem } from "./access";
import { mock } from "./config";
import { session } from "./accounts";
type Key = {
  name: string;
  hash: string;
  expires: number;
  scope: "metrics" | "gateway";
  suffix: string;
};
const g = globalThis as typeof globalThis & {
  tgPersonal?: Map<string, Map<string, Key>>;
};
const all = (g.tgPersonal ??= new Map<string, Map<string, Key>>());
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export function vault(owner: string) {
  const k = "tg:personal:" + mock + ":" + locked + ":" + owner;
  const local = all.get(k) ?? new Map<string, Key>();
  return {
    async read(id: string) {
      return redis ? redis.hget<Key>(k, id) : local.get(id);
    },
    async list() {
      const records = redis
        ? await redis.hgetall<Record<string, Key>>(k)
        : Object.fromEntries(local);
      return Object.entries(records || {}).map(
        ([id, { name, scope, expires, suffix }]) => ({
          id,
          name,
          scope,
          expires,
          suffix,
        }),
      );
    },
    async remove(id: string) {
      if (redis) await redis.hdel(k, id);
      else local.delete(id);
    },
    async issue(name: string, scope: Key["scope"], days: number) {
      const id = randomBytes(12).toString("hex"),
        secret =
          "tg_v3_" + owner + "_" + id + "_" + randomBytes(32).toString("hex");
      const record = {
        name,
        scope,
        expires: Date.now() + days * 86400000,
        hash: digest(secret),
        suffix: secret.slice(-4),
      };
      if (redis) await redis.hset(k, { [id]: record });
      else {
        local.set(id, record);
        all.set(k, local);
      }
      return secret;
    },
  };
}
export async function identity(
  req: Request,
  write = false,
): Promise<{ scope: string; denied?: Response | null }> {
  const auth = req.headers.get("authorization");
  const user = auth === null ? await session() : null;
  if (user) return { scope: user.id };
  if (auth?.startsWith("Bearer tg_v3_")) {
    const parts =
      /^Bearer tg_v3_([a-f0-9]{32})_([a-f0-9]{24})_[a-f0-9]{64}$/.exec(auth);
    if (parts) {
      const item = await vault(parts[1]).read(parts[2]);
      if (
        item &&
        item.expires > Date.now() &&
        timingSafeEqual(
          Buffer.from(item.hash),
          Buffer.from(digest(auth.slice(7))),
        )
      ) {
        if (write && item.scope === "metrics")
          return { scope: "", denied: problem("Read-only key", 403) };
        return { scope: parts[1] };
      }
    }
    return {
      scope: "",
      denied: problem("Invalid or expired personal key", 401),
    };
  }
  return { scope: "default", denied: authorize(req) };
}
