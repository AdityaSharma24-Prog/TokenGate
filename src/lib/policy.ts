import { classify, tokens, type Message, type Mode } from "./classify";
export type Rule = {
  kind: "contains" | "tokens" | "depth";
  value: string;
  target: "cheap" | "strong";
  enabled: boolean;
};
export type Version = { time: number; rules: Rule[] };
export function validRule(r: Rule) {
  return (
    typeof r?.enabled === "boolean" &&
    ["cheap", "strong"].includes(r.target) &&
    typeof r.value === "string" &&
    r.value.length <= 80 &&
    (r.kind === "contains"
      ? !!r.value.trim()
      : ["tokens", "depth"].includes(r.kind) &&
        Number.isInteger(+r.value) &&
        +r.value > 0 &&
        +r.value <= 64000)
  );
}
export function decide(
  messages: Message[],
  mode: Mode,
  rules: Rule[] = [],
  fast = "Fast",
  strong = "Reasoning",
) {
  const text = messages
    .map((m) => m.content)
    .join("\n")
    .toLowerCase();
  const index =
    mode === "auto"
      ? rules.findIndex(
          (r) =>
            r.enabled &&
            validRule(r) &&
            (r.kind === "contains"
              ? text.includes(r.value.trim().toLowerCase())
              : r.kind === "tokens"
                ? tokens(text) >= +r.value
                : messages.length >= +r.value),
        )
      : -1;
  if (index < 0) return classify(messages, mode, fast, strong);
  return {
    ...classify(messages, rules[index].target, fast, strong),
    reason: "Workspace rule " + (index + 1) + " (" + rules[index].kind + ")",
  };
}
