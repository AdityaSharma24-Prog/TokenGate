import { session } from "@/lib/accounts";
import { vault } from "@/lib/personal";
import { redis } from "@/lib/cache";
function reply(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
async function handle(req: Request) {
  const user = await session();
  if (!user) return reply({ error: "Sign in to manage personal keys." }, 401);
  const keys = vault(user.id);
  let secret: string | undefined;
  if (req.method === "POST") {
    const url = new URL(req.url),
      origin = req.headers.get("origin");
    if (
      !origin ||
      ![url.origin, url.protocol + "//" + req.headers.get("host")].includes(
        origin,
      )
    )
      return reply({ error: "Invalid origin" }, 403);
    const size = Number(req.headers.get("content-length"));
    if (
      !size ||
      size > 2048 ||
      req.headers.get("content-type") !== "application/json"
    )
      return reply({ error: "Invalid request" }, 400);
    const body = await req.json().catch(() => null);
    if (typeof body?.remove === "string" && /^[a-f0-9]{24}$/.test(body.remove))
      await keys.remove(body.remove);
    else {
      if (
        typeof body?.name !== "string" ||
        !body.name.trim() ||
        body.name.length > 48 ||
        ![1, 7, 30, 90].includes(body.days) ||
        !["metrics", "gateway"].includes(body.scope)
      )
        return reply({ error: "Check name, permissions and expiration." }, 400);
      if ((await keys.list()).length >= 20)
        return reply({ error: "Revoke an existing key first." }, 409);
      secret = await keys.issue(body.name.trim(), body.scope, body.days);
    }
  }
  return reply({ secret, items: await keys.list(), persistent: !!redis });
}
export { handle as GET, handle as POST };
