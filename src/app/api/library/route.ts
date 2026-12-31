import { session } from "@/lib/accounts";
import { redis } from "@/lib/cache";
import { mock } from "@/lib/config";
import type { Message } from "@/lib/classify";
type Book = { id: string; messages: Message[]; created: number };
const state = globalThis as typeof globalThis & {
  tgBooks?: Map<string, Book[]>;
};
const local = (state.tgBooks ??= new Map());
const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
async function handle(req: Request) {
  const user = await session();
  if (!user)
    return reply({ error: "Sign in to use the account library." }, 401);
  const key = "tg:books:" + mock + ":" + user.id;
  let items: Book[] = redis
    ? ((await redis.get<Book[]>(key)) ?? [])
    : (local.get(key) ?? []);
  if (req.method === "POST") {
    const origin = req.headers.get("origin");
    if (
      !origin ||
      ![
        new URL(req.url).origin,
        new URL(req.url).protocol + "//" + req.headers.get("host"),
      ].includes(origin)
    )
      return reply({ error: "Origin rejected" }, 403);
    const size = Number(req.headers.get("content-length"));
    if (
      !size ||
      size > 65000 ||
      req.headers.get("content-type") !== "application/json"
    )
      return reply({ error: "Expected JSON below 65 KB" }, 400);
    const body = await req.json().catch(() => null);
    if (typeof body?.remove === "string")
      items = items.filter((x: Book) => x.id !== body.remove);
    else {
      const ms = body?.messages;
      if (
        !Array.isArray(ms) ||
        !ms.length ||
        ms.length > 128 ||
        !ms.every(
          (v) =>
            ["system", "user", "assistant"].includes(v?.role) &&
            typeof v.content === "string",
        ) ||
        !ms.some((v) => v.content.trim())
      )
        return reply({ error: "Invalid conversation" }, 400);
      if (items.length >= 25)
        return reply(
          { error: "Library full. Remove a conversation first." },
          409,
        );
      items = [
        {
          id: crypto.randomUUID(),
          created: Date.now(),
          messages: ms.map(({ role, content }) => ({ role, content })),
        },
        ...items,
      ];
    }
    if (redis) await redis.set(key, items);
    else local.set(key, items);
  }
  return reply({ items, persistent: !!redis });
}
export { handle as GET, handle as POST };
