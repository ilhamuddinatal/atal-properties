import { t } from "./i18n";
import type { Locale } from "./types";
export function localizeAuthError(locale: Locale, message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return t(locale, "errInvalidLogin");
  if (m.includes("email not confirmed")) return t(locale, "errEmailNotConfirmed");
  if (m.includes("already registered") || m.includes("already exists")) return t(locale, "errUserExists");
  if (m.includes("password") && (m.includes("weak") || m.includes("at least") || m.includes("short"))) return t(locale, "errWeakPassword");
  if (m.includes("rate limit") || m.includes("too many")) return t(locale, "errRateLimit");
  if (m.includes("fetch") || m.includes("network")) return t(locale, "errNetwork");
  if (m.includes("expired") || m.includes("invalid") && m.includes("token")) return t(locale, "resetLinkExpired");
  return locale === "ps" ? t(locale, "error") : message;
}
