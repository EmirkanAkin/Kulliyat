import { SITE } from "@kulliyat/core";

export default function sitemap() {
  const languages = { tr: SITE, en: `${SITE}/en` };
  return Object.values(languages).map((url) => ({ url, changeFrequency: "monthly", priority: 1, alternates: { languages } }));
}
