import assert from "node:assert/strict";
const url = "http://127.0.0.1:" + (process.env.PORT || 3000);
const metrics = async () => (await fetch(url + "/api/metrics")).json();
const before = await metrics();
assert.equal(before.mock, true);
for (const path of ["/", "/playground", "/dashboard"])
  assert.equal((await fetch(url + path)).status, 200);
const id = crypto.randomUUID();
async function send(prompt, mode = "auto") {
  const r = await fetch(url + "/api/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: [{ role: "user", content: prompt + id }],
      router_mode: mode,
    }),
  });
  if (mode === "bad") {
    assert.equal(r.status, 400);
    return;
  }
  assert.equal(r.status, 200);
  const data = await r.json();
  assert.ok(data.choices[0].message.content);
  const h = (s) => r.headers.get("x-tokengate-" + s);
  for (const s of [
    "model",
    "cache",
    "reason",
    "cost-usd",
    "baseline-cost-usd",
    "latency-ms",
  ])
    assert.ok(h(s));
  assert.equal(data.model, h("model"));
  return h;
}
const a = await send("Hello ");
assert.equal(a("cache"), "MISS");
const b = await send("Hello ");
assert.equal(b("cache"), "HIT");
assert.equal(Number(b("cost-usd")), 0);
const c = await send("Architect a service ");
assert.notEqual(a("model"), c("model"));
assert.equal((await send("Hello ", "strong"))("model"), c("model"));
assert.equal((await send("Debug ", "cheap"))("model"), a("model"));
await send("Hello ", "bad");
const after = await metrics();
assert.equal(after.totalRequests, Math.min(1000, before.totalRequests + 5));
assert.ok(after.totalSavings > 0);
console.log("Smoke checks passed");

