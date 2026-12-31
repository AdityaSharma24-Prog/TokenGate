import { versions } from "@/lib/versions";
import { identity } from "@/lib/personal";
import { cheap, strong } from "@/lib/config";
import { rates } from "@/lib/pricing";
import { redis } from "@/lib/cache";

import { store, summarize } from "@/lib/telemetry";
export async function GET(req: Request) {
  const { scope, denied } = await identity(req, false);
  if (denied) return denied;
  const rows = await store(scope).list();
  const cursor = new URL(req.url).searchParams.get("after");
  const index = cursor ? rows.findIndex((e) => e.requestId === cursor) : -1;
  return Response.json(
    new URL(req.url).searchParams.get("view") === "workspace"
      ? {
          rows: index < 0 ? rows : rows.slice(0, index),
          incremental: index >= 0,
          retained: rows.length,
          policies: req.headers.has("authorization")
            ? []
            : await versions(scope),
          cheap,
          strong,
          rates,
          redis: !!redis,
          cache: process.env.CACHE_ENABLED !== "false",
        }
      : summarize(rows),
    {
      headers: { "Cache-Control": "no-store" },
    },
  );
}
