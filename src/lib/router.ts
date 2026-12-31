import { cheap, strong } from "./config";
import { classify, type Message, type Mode } from "./classify";
export { tokens, type Message, type Mode } from "./classify";
export function route(messages: Message[], mode: Mode) {
  return classify(messages, mode, cheap, strong);
}
