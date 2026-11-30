import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Keep private and dynamic surfaces out of search engines. Short links
        // additionally send an `x-robots-tag: noindex` header at redirect time.
        disallow: [
          "/dashboard",
          "/login",
          "/signup",
          "/auth",
          "/forgot-password",
          "/reset-password",
          "/invite",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
