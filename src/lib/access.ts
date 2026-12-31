import { rates } from "./pricing";
import { timingSafeEqual } from "node:crypto";
import { redis } from "./cache";
import { mock, base, cheap, strong, key } from "./config";
const secret = process.env.TOKENGATE_API_KEY?.trim();
export const locked = !mock || !!secret;
export const daily = Number(process.env.DAILY_REQUEST_LIMIT || 1000);
const minute = Number(process.env.REQUESTS_PER_MINUTE || 60);
export function problem(message: string, status: number, wait?: number) {
  return Response.json(
    {
      error: {
        message,
        type:
          status === 401
            ? "authentication_error"
            : status === 429
              ? "rate_limit_error"
              : "service_unavailable",
      },
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...(wait ? { "Retry-After": String(wait) } : {}),
      },
    },
  );
}
export function authorize(req: Request) {
  if (!locked) return;
  if (!secret || secret.length < 32 || secret === key)
    return problem(
      "Configure a separate gateway key of at least 32 characters",
      503,
    );
  const sent = Buffer.from(req.headers.get("authorization") || ""),
    expected = Buffer.from("Bearer " + secret);
  if (sent.length !== expected.length || !timingSafeEqual(sent, expected))
    return problem("A valid gateway key is required", 401);
}
const local = new Map<number, { window: number; count: number }>();
const script =
  "local n = redis.call('INCR', KEYS[1]); if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end; return n";
export async function admit() {
  if (
    Object.values(rates)
      .flat()
      .some((v) => !Number.isFinite(v) || v < 0)
  )
    return problem("Invalid pricing", 503);
  if (!mock && (!redis || !base.startsWith("https://") || cheap === strong))
    return problem("Live mode requires Redis, HTTPS and distinct models", 503);
  const now = Math.floor(Date.now() / 1000);
  for (const [seconds, limit] of [
    [60, minute],
    [86400, daily],
  ]) {
    if (!Number.isSafeInteger(limit) || limit < 1)
      return problem("Invalid request limits", 503);
    const window = Math.floor(now / seconds);
    let count: number;
    if (redis) {
      try {
        const result = await redis.eval(
          script,
          ["tg:quota:" + mock + ":" + seconds + ":" + window],
          [seconds + 5],
        );
        if (typeof result !== "number") throw Error();
        count = result;
      } catch {
        return problem("Quota service unavailable", 503);
      }
    } else {
      const previous = local.get(seconds);
      count = previous?.window === window ? previous.count + 1 : 1;
      local.set(seconds, { window, count });
    }
    if (count > limit)
      return problem(
        seconds === 60
          ? "Minute request limit reached"
          : "Daily request limit reached",
        429,
        seconds - (now % seconds),
      );
  }
}
