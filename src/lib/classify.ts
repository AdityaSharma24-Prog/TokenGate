export type Message = {
  role: "system" | "assistant" | "user" | "developer";
  content: string;
};
export type Mode = "auto" | "cheap" | "strong";
export const tokens = (text: string) => Math.ceil(text.length / 4);
export function classify(
  messages: Message[],
  mode: Mode,
  cheap = "Fast",
  strong = "Reasoning",
) {
  const text = messages.map((m) => m.content).join("\n");
  const signal =
    messages.length >= 8
      ? "Deep conversation"
      : tokens(text) >= 500
        ? "Long context"
        : /\x60{3}|~~~/.test(text)
          ? "Code block"
          : /\bjson\b|\{\s*"/i.test(text)
            ? "Structured JSON"
            : /\b(architect\w*|proof|prove|debug\w*|optimi[sz]\w*|compare|reasoning|system design|analyze)\b/i.test(
                  text,
                )
              ? "Reasoning keyword"
              : "";
  const complex = mode === "auto" ? !!signal : mode === "strong";
  return {
    tier: complex ? ("COMPLEX" as const) : ("SIMPLE" as const),
    selectedModel: complex ? strong : cheap,
    reason:
      mode === "auto"
        ? signal || "Short conversational prompt"
        : "Forced " + mode + " route",
  };
}
