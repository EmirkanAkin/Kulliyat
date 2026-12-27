import { SITE } from "@kulliyat/core";

export default function robots() {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/yayin"] }, sitemap: `${SITE}/sitemap.xml` };
}
