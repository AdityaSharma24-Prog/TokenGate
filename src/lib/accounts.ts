import { cookies } from "next/headers";
import { redis } from "./cache";
import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import { locked } from "./access";
import { mock } from "./config";
const derive = promisify(scrypt);
type User = { name: string; id: string; salt: string; hash: string };
type Session = Pick<User, "name" | "id">;
const g = globalThis as typeof globalThis & {
  accounts?: Map<string, { value: unknown; until: number }>;
};
const memory = (g.accounts ??= new Map());
const prefix = "tg:account:" + mock + ":" + locked + ":";
async function get<T>(k: string): Promise<T | null> {
  if (redis) return redis.get<T>(prefix + k);
  const item = memory.get(prefix + k);
  return item && item.until > Date.now() ? (item.value as T) : null;
}
async function save(k: string, value: unknown, ttl: number) {
  if (redis) return redis.set(prefix + k, value, { nx: true, ex: ttl });
  if (await get(k)) return false;
  memory.set(prefix + k, { value, until: Date.now() + ttl * 1000 });
  return true;
}
const digest = (v: string) => createHash("sha256").update(v).digest("hex");
export async function session() {
  const token = (await cookies()).get("tg_session")?.value;
  return token ? get<Session>("session:" + digest(token)) : null;
}
export async function account(req: Request) {
  const jar = await cookies();
  const fail = (error: string, status = 400) =>
    Response.json({ error }, { status });
  if (
    req.headers.get("origin") !== new URL(req.url).origin &&
    (!req.headers.get("origin") ||
      new URL(req.url).protocol + "//" + req.headers.get("host") !==
        req.headers.get("origin"))
  )
    return fail("Origin rejected", 403);
  if (
    req.headers.get("content-type") !== "application/json" ||
    Number(req.headers.get("content-length")) > 4096
  )
    return fail("Invalid request");
  const { action, email, password, name, invite } =
    (await req.json().catch(() => null)) ?? {};
  if (action === "logout") {
    const k = prefix + "session:" + digest(jar.get("tg_session")?.value ?? "");
    if (redis) await redis.del(k);
    else memory.delete(k);
    jar.delete("tg_session");
    return Response.json({ ok: true });
  }
  if (!redis && (locked || process.env.VERCEL))
    return fail("Configure Upstash Redis to enable hosted accounts.", 503);
  if (
    !["login", "signup"].includes(action) ||
    typeof email !== "string" ||
    email.length > 254 ||
    !/^\S+@\S+\.\S+$/.test(email) ||
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 256
  )
    return fail("Enter an email and a password of 12–256 characters.");
  const k = "user:" + digest(email.toLowerCase());
  const bucket = "attempt:" + Math.floor(Date.now() / 60);
  if (redis) {
    const n = await redis.incr(prefix + bucket);
    if (n === 1) await redis.expire(prefix + bucket, 120);
    if (n > 30) return fail("Try again next minute", 429);
  }
  const user = await get<User>(k);
  const salt = user?.salt ?? randomBytes(16).toString("hex");
  const hash = (await derive(password, salt, 64)) as Buffer;
  let profile: Session;
  if (action === "signup") {
    const code = process.env.WORKSPACE_INVITE;
    if (locked && (!code || code.length < 32 || invite !== code))
      return fail("A valid workspace invitation is required", 403);
    if (typeof name !== "string" || !name.trim() || name.length > 48)
      return fail("Enter a workspace name");
    profile = { name: name.trim(), id: randomBytes(16).toString("hex") };
    if (
      user ||
      !(await save(
        k,
        { ...profile, salt, hash: hash.toString("hex") },
        315360000,
      ))
    )
      return fail("Unable to register this address", 409);
  } else {
    if (!user || !timingSafeEqual(hash, Buffer.from(user.hash, "hex")))
      return fail("Invalid login", 401);
    profile = { name: user.name, id: user.id };
  }
  const token = randomBytes(32).toString("hex");
  await save("session:" + digest(token), profile, 28800);
  jar.set("tg_session", token, {
    httpOnly: true,
    sameSite: "strict",
    secure: !!process.env.VERCEL || req.url.startsWith("https:"),
    path: "/",
    maxAge: 28800,
  });
  return Response.json({ ok: true });
}
