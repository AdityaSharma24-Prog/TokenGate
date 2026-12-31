import sections from "./console/sections.json";
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        ...Object.values(sections)
          .flat()
          .map((id) => "/" + id),
        "/login",
        "/signup",
      ],
    },
    ...(process.env.SITE_URL
      ? { sitemap: new URL("/sitemap.xml", process.env.SITE_URL).href }
      : {}),
  };
}
