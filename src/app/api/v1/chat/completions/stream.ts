import { base, key, strong } from "@/lib/config";
import { cost } from "@/lib/pricing";
import { store } from "@/lib/telemetry";
export async function stream(
  req: Request,
  payload: string,
  scope: string,
  requestId: string,
  model: string,
  reason: string,
  start: number,
) {
  const abort = new AbortController();
  const response = await fetch(base + "/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + key,
    },
    body: JSON.stringify({
      ...JSON.parse(payload),
      stream: true,
      stream_options: { include_usage: true },
    }),
    redirect: "error",
    signal: AbortSignal.any([
      abort.signal,
      req.signal,
      AbortSignal.timeout(60000),
    ]),
  });
  if (
    !response.ok ||
    !response.body ||
    !response.headers.get("content-type")?.includes("text/event-stream")
  ) {
    abort.abort();
    throw Error();
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      let buffer = "",
        input = -1,
        output = -1,
        first = 0;
      const emit = (data: unknown) =>
        controller.enqueue(
          encoder.encode("data: " + JSON.stringify(data) + "\n\n"),
        );
      try {
        while (true) {
          const chunk = await reader.read();
          if (chunk.done) throw Error();
          buffer += chunk.value;
          if (buffer.length > 1024 * 1024) throw Error();
          const lines = buffer.split("\n");
          buffer = lines.pop()!;
          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (data === "[DONE]") {
              if (
                ![input, output].every((x) => Number.isSafeInteger(x) && x >= 0)
              )
                throw Error();
              const entry = {
                requestId,
                input,
                output,
                model,
                reason,
                hit: false,
                bypass: true,
                firstTokenMs: first,
                cost: cost(model, input, output),
                baseline: cost(strong, input, output),
                latency: Math.round(performance.now() - start),
                time: Date.now(),
              };
              await store(scope).append(entry);
              emit({ metrics: entry, firstTokenMs: first });
              controller.enqueue(encoder.encode("data: [DONE]\n\n"));
              controller.close();
              return;
            }
            const obj = JSON.parse(data);
            if (obj.error) throw Error();
            const text = obj.choices?.[0]?.delta?.content;
            if (typeof text === "string" && text) {
              if (!first) first = Math.round(performance.now() - start);
              emit({ choices: [{ index: 0, delta: { content: text } }] });
            }
            if (obj.usage) {
              input = obj.usage.prompt_tokens;
              output = obj.usage.completion_tokens;
            }
          }
        }
      } catch {
        if (!abort.signal.aborted) {
          emit({
            error:
              "Stream interrupted or missing usage data. Charges may still apply.",
          });
          controller.close();
        }
      } finally {
        await reader.cancel().catch(() => {});
      }
    },
    cancel() {
      abort.abort();
    },
  });
  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-store",
      "X-Request-Id": requestId,
      "X-TokenGate-Model": model,
      "X-TokenGate-Reason": reason,
      "X-TokenGate-Cache": "MISS",
    },
  });
}
