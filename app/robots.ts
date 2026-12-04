import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/themes", "/privacy", "/terms", "/refund-policy", "/contact"],
        disallow: ["/i/", "/studio/", "/account/", "/dashboard/", "/admin/", "/api/"],
      },
    ],
  };
}
