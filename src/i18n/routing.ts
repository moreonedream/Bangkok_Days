import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "ja", "th"],
  defaultLocale: "en",
  localePrefix: "as-needed",
});
