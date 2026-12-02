import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["nl", "en", "de"],
  defaultLocale: "nl",
  localeDetection: false,
  // Page metadata and sitemap already publish the canonical language URLs.
  alternateLinks: false,
});
