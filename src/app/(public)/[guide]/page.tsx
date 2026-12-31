import { notFound } from "next/navigation";
const guides: Record<string, string[]> = {
  benchmarks: [
    "Benchmark your workload",
    "Use a fixed prompt set with expected answers. Run it through strong and auto modes with Cache-Control: no-store. Keep model versions, temperature, concurrency and output limits identical.",
    "Record wall-clock latency, errors, provider usage and billed cost. Sort durations and report the values at ranks ceil(0.50n), ceil(0.95n) and ceil(0.99n). Include the sample size, region, provider and date.",
    "Review answers without route labels using a quality rubric. Replay duplicates separately with caching enabled. The homepage shows illustrative calculations. No provider benchmarks have been published.",
  ],
  privacy: [
    "Data handling",
    "The landing simulators run in browser memory. Reloading clears the prompts. Theme, motion and announcement preferences use local storage.",
    "The private workspace uses an HTTP-only session cookie. Configured upstream requests send message content to the provider. Responses can be cached for one hour. Send Cache-Control: no-store to bypass response caching.",
    "Metrics retain metadata for up to 1,000 successful requests per scope. The operator controls hosting, account retention and provider settings. Confirm their policies before sending sensitive data.",
  ],
  solutions: [
    "Routing by use case",
    "Support teams can try predictable FAQ traffic on the fast route and measure repeat rates. Separate cache scopes for unrelated customers.",
    "For code assistants, compare a short explanation with a debugging task. Review both answers before enabling automatic routing.",
    "For agents, route individual text steps and handle tools in your own application. Force the strong route for critical decisions.",
  ],
  security: [
    "Deployment controls",
    "Set a separate gateway credential, a private signup invitation and dedicated Redis credentials. Keep them on the server.",
    "Apply deployment-wide quotas and provider-side spending caps. Use separate deployments per customer. Quotas are shared and do not guarantee a dollar ceiling.",
    "Configure cache behavior and audit retention before enabling live traffic. Test unauthorized calls and provider outages.",
  ],
  quickstart: [
    "Your first request",
    "Start in the browser simulator. Enter a short prompt and submit it twice to see an exact cache hit.",
    "Configure a private server with its own provider and Redis credentials. Replace the example URL in the SDK snippet.",
    "Compare the returned X-TokenGate-Model and X-TokenGate-Cost-USD headers with your baseline.",
  ],
  pricing: [
    "Deployment costs",
    "The browser simulation runs locally with no provider charges.",
    "Private installations use your own provider and infrastructure. Enter your token prices and monthly overhead in the calculator.",
    "No hosted subscriptions or payment collection are currently offered.",
  ],
  features: [
    "Gateway features",
    "The classifier considers prompt length, reasoning keywords, code, JSON and conversation depth.",
    "Eligible requests reuse an exact response for up to an hour. Use no-store when you need a fresh response.",
    "The dashboard compares estimated usage with a strong-model baseline. Validate savings against actual provider bills.",
  ],
};
type Props = { params: Promise<{ guide: string }> };
export async function generateMetadata({ params }: Props) {
  const { guide } = await params;
  return {
    title: Object.hasOwn(guides, guide)
      ? guides[guide][0] + " · TokenGate"
      : "Page not found",
  };
}
export default async function Guide({ params }: Props) {
  const { guide } = await params;
  if (!Object.hasOwn(guides, guide)) notFound();
  const [title, ...parts] = guides[guide];
  return (
    <section className="my-16">
      <small>TOKENGATE / FIELD GUIDE</small>
      <h1 className="dash">{title}</h1>
      {parts.map((p, i) => (
        <article key={p} className="panel my-4">
          <small>0{i + 1}</small>
          <p className="mt-3 max-w-3xl">{p}</p>
        </article>
      ))}
      <a href="/#demo">Explore the demo →</a>
    </section>
  );
}
