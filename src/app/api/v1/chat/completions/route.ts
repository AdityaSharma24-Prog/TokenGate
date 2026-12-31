import { decide } from "@/lib/policy";
import { versions } from "@/lib/versions";
import { cheap } from "@/lib/config";
import { identity } from "@/lib/personal";
import { stream } from "./stream";

import { admit } from "@/lib/access";
import { createHash, randomUUID } from "node:crypto";
import { mock, base, key, strong } from "@/lib/config";
import { tokens, type Message } from "@/lib/router";
import { read, write, type Completion } from "@/lib/cache";
import { cost } from "@/lib/pricing";
import { store } from "@/lib/telemetry";

function error(message: string, status = 400) {
  return Response.json(
    {
      error: {
        message,
        type: status === 400 ? "invalid_request_error" : "upstream_error",
      },
    },
    { status },
  );
}
function valid(m: unknown): m is Message {
  return (
    !!m &&
    typeof m === "object" &&
    "role" in m &&
    typeof m.role === "string" &&
    ["user", "assistant", "system", "developer"].includes(m.role) &&
    "content" in m &&
    typeof m.content === "string"
  );
}
async function simulate(
  messages: Message[],
  model: string,
): Promise<Completion> {
  const prompt = messages.at(-1)!.content;
  const complex = model === strong;
  await new Promise((resolve) =>
    setTimeout(resolve, (complex ? 800 : 180) + Math.random() * 180),
  );
  const content = /what is an api/i.test(prompt)
    ? "An API is a set of rules that lets applications communicate. For example, a weather app uses an API to request your local forecast."
    : /capital of france/i.test(prompt)
      ? "Paris is the capital of France."
      : /rate limiter/i.test(prompt)
        ? "Use a token bucket per tenant. Store each balance and refill timestamp in Redis and update them atomically. Return HTTP 429 with Retry-After when a bucket is empty. Partition by tenant and monitor rejection rates."
        : "Simulated " +
          (complex ? "reasoning" : "quick") +
          " response to “" +
          prompt.slice(0, 140) +
          "”. Connect an upstream model to generate a full answer.";
  const input = messages.reduce((n, m) => n + tokens(m.content) + 4, 2),
    output = tokens(content);
  return {
    id: "chatcmpl-" + randomUUID(),
    object: "chat.completion",
    model,
    created: Math.floor(Date.now() / 1000),
    choices: [
      {
        index: 0,
        message: { role: "assistant", content },
        finish_reason: "stop",
      },
    ],
    usage: {
      prompt_tokens: input,
      completion_tokens: output,
      total_tokens: input + output,
    },
  };
}
export async function POST(req: Request) {
  const start = performance.now();
  const { scope, denied } = await identity(req, true);
  if (denied) return denied;
  if (
    !req.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("application/json")
  )
    return error("Expected application/json");
  const reader = req.body?.getReader();
  if (!reader) return error("Missing request body");
  const chunks: Uint8Array[] = [];
  let length = 0;
  let body;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      length += chunk.value.length;
      if (length > 98304) {
        await reader.cancel();
        return error("Request exceeds 96 KiB", 413);
      }
      chunks.push(chunk.value);
    }
    body = JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    return error("Malformed JSON");
  }
  if (
    !body ||
    typeof body !== "object" ||
    Object.keys(body).some(
      (k) =>
        ![
          "model",
          "messages",
          "router_mode",
          "temperature",
          "stream",
          "max_tokens",
        ].includes(k),
    )
  )
    return error("Unsupported request fields");
  const max_tokens = body.max_tokens ?? 1024;
  if (!Number.isInteger(max_tokens) || max_tokens < 1 || max_tokens > 2048)
    return error("max_tokens must be between 1 and 2048");

  const {
    messages,
    temperature = 0.7,
    router_mode = "auto",
    model,
  } = body ?? {};
  if (
    !Array.isArray(messages) ||
    !messages.length ||
    messages.length > 128 ||
    !messages.every(valid) ||
    !messages.some((m) => m.content.trim()) ||
    !["auto", "cheap", "strong"].includes(router_mode) ||
    typeof temperature !== "number" ||
    temperature < 0 ||
    temperature > 2 ||
    (body.stream !== undefined && typeof body.stream !== "boolean") ||
    (model !== undefined && typeof model !== "string")
  )
    return error(
      "Expected text messages, temperature 0–2 and auto, cheap or strong mode.",
    );
  if (JSON.stringify(messages).length > 64000)
    return error("Conversation too long");
  const blocked = await admit();
  if (blocked) return blocked;
  const requestId = randomUUID();
  const clean = messages.map(({ role, content }) => ({ role, content }));
  const validated = performance.now();
  const { selectedModel, reason } = decide(
    clean,
    router_mode,
    router_mode === "auto" ? (await versions(scope))[0]?.rules : [],
    cheap,
    strong,
  );
  const classified = performance.now();
  const payload = JSON.stringify({
    model: selectedModel,
    messages: clean,
    max_tokens,
    temperature,
  });
  if (body.stream) {
    if (mock) return error("Streaming requires a live provider");
    try {
      return await stream(
        req,
        payload,
        scope,
        requestId,
        selectedModel,
        reason,
        start,
      );
    } catch {
      return error("Provider streaming unavailable", 502);
    }
  }
  const k =
    "tg:v1:" +
    createHash("sha256")
      .update(JSON.stringify([mock, scope, base, payload]))
      .digest("hex");
  const cacheable =
    process.env.CACHE_ENABLED !== "false" &&
    !req.headers.get("cache-control")?.includes("no-store");
  let result = cacheable ? await read(k) : null;
  const checked = performance.now();
  const hit = !!result;
  if (!result) {
    if (mock) result = await simulate(clean, selectedModel);
    else
      try {
        const response = await fetch(base + "/chat/completions", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + key,
            "Content-Type": "application/json",
          },
          body: payload,
          redirect: "error",
          signal: AbortSignal.any([req.signal, AbortSignal.timeout(25000)]),
        });
        if (!response.ok)
          return error(
            "Provider returned HTTP " + response.status,
            response.status === 429 ? 429 : 502,
          );
        const data: Completion = await response.json();
        if (
          typeof data?.choices?.[0]?.message?.content !== "string" ||
          !Number.isSafeInteger(data.usage?.prompt_tokens) ||
          !Number.isSafeInteger(data.usage?.completion_tokens) ||
          data.usage.prompt_tokens < 0 ||
          data.usage.completion_tokens < 0
        )
          return error("Invalid provider response", 502);
        result = data;
      } catch {
        return error("Provider unavailable", 502);
      }
    if (mock && result.usage.completion_tokens > max_tokens) {
      result.choices[0].message.content =
        result.choices[0].message.content.slice(0, max_tokens * 4);
      result.choices[0].finish_reason = "length";
      result.usage.completion_tokens = max_tokens;
      result.usage.total_tokens = result.usage.prompt_tokens + max_tokens;
    }
    if (cacheable) await write(k, result);
  }
  const { prompt_tokens: i, completion_tokens: o } = result.usage;
  const actual = hit ? 0 : cost(selectedModel, i, o),
    baseline = cost(strong, i, o),
    latency = Math.max(1, Math.round(performance.now() - start));
  const finished = performance.now();
  await store(scope).append({
    bypass: !cacheable,
    stages: {
      Validation: validated - start,
      Routing: classified - validated,
      "Cache lookup": checked - classified,
      [hit
        ? "Finalize"
        : mock
          ? "Simulation and storage"
          : "Provider and storage"]: finished - checked,
    },
    requestId,
    input: i,
    output: o,
    model: selectedModel,
    hit,
    cost: actual,
    baseline,
    latency,
    time: Date.now(),
    reason,
  });
  return Response.json(result, {
    headers: {
      "Cache-Control": "no-store",
      "X-Request-Id": requestId,
      "X-TokenGate-Model": selectedModel,
      "X-TokenGate-Cache": hit ? "HIT" : "MISS",
      "X-TokenGate-Cost-USD": actual.toFixed(8),
      "X-TokenGate-Baseline-Cost-USD": baseline.toFixed(8),
      "X-TokenGate-Latency-Ms": String(latency),
      "X-TokenGate-Reason": reason,
    },
  });
}
