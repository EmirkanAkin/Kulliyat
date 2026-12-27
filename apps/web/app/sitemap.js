import { SITE } from "@/lib/site";

export default function sitemap() {
  return [{ url: SITE, changeFrequency: "monthly", priority: 1 }];
}
