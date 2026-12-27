import { SITE } from "@kulliyat/core";

export default function sitemap() {
  return [{ url: SITE, changeFrequency: "monthly", priority: 1 }];
}
