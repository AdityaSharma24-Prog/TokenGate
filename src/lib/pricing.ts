import { cheap, strong } from "./config";
export const rates: Record<string, [number, number]> = {
  [cheap]: [
    Number(process.env.CHEAP_INPUT_USD ?? 0.15),
    Number(process.env.CHEAP_OUTPUT_USD ?? 0.6),
  ],
  [strong]: [
    Number(process.env.STRONG_INPUT_USD ?? 2.5),
    Number(process.env.STRONG_OUTPUT_USD ?? 10),
  ],
};
export function cost(model: string, input: number, output: number) {
  const [i, o] = rates[model];
  return (input * i + output * o) / 1e6;
}
