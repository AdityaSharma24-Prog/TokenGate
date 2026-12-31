export const dynamic = "force-dynamic";
export default function sitemap() {
  const base =
    process.env.SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
      : "http://localhost:3000");
  return [
    "/",
    "/docs",
    "/features",
    "/benchmarks",
    "/pricing",
    "/privacy",
    "/security",
    "/quickstart",
    "/solutions",
  ].map((path) => ({ url: new URL(path, base).href }));
}
