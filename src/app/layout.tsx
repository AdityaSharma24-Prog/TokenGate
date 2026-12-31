import "./globals.css";
import { session } from "@/lib/accounts";
import { locked } from "@/lib/access";
import { mock } from "@/lib/config";
import Shell from "./shell";
export const dynamic = "force-dynamic";
export const metadata = {
  ...(process.env.SITE_URL
    ? { metadataBase: new URL(process.env.SITE_URL) }
    : {}),
  title: "TokenGate — AI routing, caching and cost analytics",
  openGraph: {
    title: "TokenGate · Intelligent AI gateway",
    description:
      "Explore model routing, compare costs and simulate cache savings.",
    type: "website",
  },
  twitter: { card: "summary", title: "TokenGate · AI gateway" },
  description: "Route AI requests and monitor cost and latency.",
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await session();
  return (
    <html lang="en">
      <body>
        <Shell name={user?.name} mock={mock} locked={locked}>
          {children}
        </Shell>
      </body>
    </html>
  );
}
