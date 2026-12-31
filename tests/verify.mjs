import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import assert from "node:assert/strict";
import next from "next";
if (!process.argv[2]) {
  for (const mode of ["public", "private", "live"]) {
    const child = spawnSync(process.execPath, [process.argv[1], mode], {
      stdio: "inherit",
      timeout: 60000,
      env: {
        ...process.env,
        NODE_ENV: "production",
        MOCK_MODE: mode === "live" ? "false" : "true",
        OPENAI_API_KEY: mode === "live" ? "dummy" : "",
        TOKENGATE_API_KEY: mode === "public" ? "" : crypto.randomUUID(),
        UPSTASH_REDIS_REST_URL: "",
        UPSTASH_REDIS_REST_TOKEN: "",
        CACHE_ENABLED: "true",
        DAILY_REQUEST_LIMIT: "100",
        REQUESTS_PER_MINUTE: mode === "public" ? "60" : "2",
      },
    });
    assert.equal(child.status, 0, mode + " checks failed");
  }
  process.exit(0);
}
const app = next({ dev: false });
await app.prepare();
const server = createServer(app.getRequestHandler());
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
process.env.PORT = String(server.address().port);
const url = "http://127.0.0.1:" + process.env.PORT;
if (process.argv[2] === "public") {
  await import("./smoke.mjs");
  const home = await fetch(url);
  assert.equal(home.status, 200);
  const html = (await home.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
  for (const lane of ["Fast", "Reasoning", "Cache"]) {
    assert.ok(html.includes('aria-label="Preview ' + lane + ' route"'), lane);
  }
  assert.ok(html.includes("ROUTE EXAMPLE"));
  assert.equal(new Set(ids).size, ids.length, "Duplicate landing page IDs");
  assert.ok(html.includes("</footer>") && html.indexOf('id="wordmark"') > html.indexOf("</footer>"));
  const links = new Set([...html.matchAll(/<a\s[^>]*?href="([^"]*)"/g)].map(match => match[1]));
  for (const href of links) {
    if (href.startsWith("#")) assert.ok(ids.includes(href.slice(1)), href);
    if (/^\/(?!\/)/.test(href)) assert.equal((await fetch(url + href)).status, 200, href);
  }
  console.log("Landing checks passed", ids.length, "IDs and", links.size, "links");
for(const p of ["login","signup","compare"])assert.equal((await fetch(url+"/"+p)).status,200)
const email=crypto.randomUUID()+"@example.com"
const account=(action,cookie="")=>fetch(url+"/api/account",{method:"POST",headers:{origin:url,cookie,"Content-Type":"application/json"},body:JSON.stringify({action,email,password:"test-only-password",name:"Test workspace"})})
const signup=await account("signup")
assert.equal(signup.status,200)
const cookie=signup.headers.get("set-cookie").split(";")[0]
assert.match(await (await fetch(url,{headers:{cookie}})).text(), /href="\/dashboard">Dashboard/);
const stats=async()=> (await fetch(url+"/api/metrics",{headers:{cookie}})).json()
assert.equal((await stats()).totalRequests,0)
assert.equal((await fetch(url+"/api/v1/chat/completions",{method:"POST",headers:{cookie,"Content-Type":"application/json"},body:JSON.stringify({messages:[{role:"user",content:"hello"}]})})).status,200)
assert.equal((await stats()).totalRequests,1)
const details=await (await fetch(url+"/api/metrics?view=workspace",{headers:{cookie}})).json()
assert.equal(details.rows.length,1)
assert.ok(details.rows[0].stages.Routing>=0)
const manage=async body=>fetch(url+"/api/keys",{method:"POST",headers:{cookie,origin:url,"Content-Type":"application/json"},body:JSON.stringify(body)})
assert.equal((await fetch(url+"/api/keys")).status,401)
const created=await (await manage({name:"usage",scope:"metrics",days:1})).json()
const h={Authorization:"Bearer "+created.secret}
assert.equal((await (await fetch(url+"/api/metrics",{headers:h})).json()).totalRequests,1)
assert.equal((await fetch(url+"/api/v1/chat/completions",{method:"POST",headers:h})).status,403)
assert.equal((await manage({remove:created.items[0].id})).status,200)
assert.equal((await fetch(url+"/api/metrics",{headers:h})).status,401)
const delta=await (await fetch(url+"/api/metrics?view=workspace&after="+details.rows[0].requestId,{headers:{cookie}})).json()
assert.equal(delta.incremental,true)
assert.equal(delta.rows.length,0)
const publish=rules=>fetch(url+"/api/policy",{method:"POST",headers:{cookie,origin:url,"Content-Type":"application/json"},body:JSON.stringify(rules)})
assert.equal((await publish([{}])).status,400)
assert.equal((await publish([{kind:"contains",value:"hello",target:"strong",enabled:true}])).status,200)
const gateway=await (await manage({name:"client",scope:"gateway",days:7})).json()
const example=await fetch(url+"/api/v1/chat/completions",{method:"POST",headers:{Authorization:"Bearer "+gateway.secret,"Content-Type":"application/json"},body:JSON.stringify({messages:[{role:"user",content:"hello"}]})})
assert.equal(example.status,200)
assert.equal(example.headers.get("X-TokenGate-Model"),details.strong)
assert.equal((await stats()).totalRequests,2)
assert.equal((await publish([])).status,200)
assert.equal((await fetch(url+"/api/library")).status,401)
const books=async body=>fetch(url+"/api/library",{method:"POST",headers:{cookie,origin:url,"Content-Type":"application/json"},body:JSON.stringify(body)})
const saved=await (await books({messages:[{role:"system",content:"Test"},{role:"user",content:"Example"}]})).json()
assert.equal(saved.items[0].messages.length,2)
assert.equal((await (await books({remove:saved.items[0].id})).json()).items.length,0)
assert.ok(!JSON.stringify(details).includes("hello"))
for(const page of Object.values(JSON.parse((await import("node:fs")).readFileSync("src/app/console/sections.json","utf8"))).flat()){
const response=await fetch(url+"/"+page)
assert.equal(response.status,200,page)
assert.ok((await response.text()).includes("Toggle menu"),page)
}
assert.equal((await account("logout",cookie)).status,200)
assert.equal((await stats()).totalRequests,5)
assert.equal((await account("login")).status,200)
console.log("Account checks passed")
  assert.equal((await fetch(url + "/docs")).status, 200);
} else {
  const auth = { Authorization: "Bearer " + process.env.TOKENGATE_API_KEY };
  const send = (headers = auth, max_tokens = 3) =>
    fetch(url + "/api/v1/chat/completions", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
      body: JSON.stringify({
        messages: [{ role: "user", content: "Hello" }],
        max_tokens,
      }),
    });
  assert.equal((await fetch(url + "/api/metrics")).status, 401);
  assert.equal((await send({})).status, 401);
assert.equal((await fetch(url+"/api/metrics?view=workspace")).status,401);
  assert.equal((await send(auth, 4096)).status, 400);
  assert.match(
    await (await fetch(url + "/dashboard")).text(),
    /Private workspace/,
  );
  if (process.argv[2] === "live") assert.equal((await send()).status, 503);
  else {
    for (let i = 0; i < 2; i++) {
      const r = await send();
      assert.equal(r.headers.get("X-TokenGate-Cache"), "MISS");
      assert.equal((await r.json()).usage.completion_tokens, 3);
    }
    const limited = await send();
    assert.equal(limited.status, 429);
    assert.ok(limited.headers.has("Retry-After"));
    const stats = await (
      await fetch(url + "/api/metrics", { headers: auth })
    ).json();
    assert.equal(stats.models[0].count, 2);
    assert.ok(stats.recent[0].requestId);
    assert.ok(!JSON.stringify(stats).includes("Hello"));
  }
  console.log(process.argv[2] + " checks passed");
}
server.close();
process.exit(0);

