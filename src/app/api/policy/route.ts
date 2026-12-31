import { session } from "@/lib/accounts";
import { validRule, type Rule } from "@/lib/policy";
import { versions } from "@/lib/versions";
function reply(obj: unknown, status = 200) {
  return Response.json(obj, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function POST(req: Request) {
  const user = await session();
  if (!user) return reply({ error: "Sign in to publish rules." }, 401);
  const origin = req.headers.get("origin"),
    u = new URL(req.url);
  if (
    !origin ||
    ![u.origin, u.protocol + "//" + req.headers.get("host")].includes(origin)
  )
    return reply({ error: "Invalid origin" }, 403);
  const size = Number(req.headers.get("content-length"));
  if (
    !size ||
    size > 8192 ||
    req.headers.get("content-type") !== "application/json"
  )
    return reply({ error: "Invalid request" }, 400);
  const rules = await req.json().catch(() => null);
  if (!Array.isArray(rules) || rules.length > 12 || !rules.every(validRule))
    return reply({ error: "Invalid rules" }, 400);
  const history = await versions(user.id, {
    time: Date.now(),
    rules: rules.map(({ kind, value, target, enabled }: Rule) => ({
      kind,
      value,
      target,
      enabled,
    })),
  });
  return reply(history);
}
