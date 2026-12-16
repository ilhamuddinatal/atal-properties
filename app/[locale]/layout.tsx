import { notFound } from "next/navigation";
import { dirOf, isLocale } from "@/lib/i18n";
import { AuthProvider } from "@/lib/store";
import { Header, Footer, BottomNav, InstallBanner } from "@/components/chrome";
import { Effects } from "@/components/effects";
import type { Locale } from "@/lib/types";

export function generateStaticParams() { return [{ locale: "ps" }, { locale: "en" }]; }
export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw as Locale;
  return (
    <html lang={locale === "ps" ? "ps" : "en"} dir={dirOf(locale)}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;600;700;800&family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        <AuthProvider>
          <Effects />
          <Header locale={locale} />
          <main className="min-h-[70vh]">{children}</main>
          <Footer locale={locale} />
          <BottomNav locale={locale} />
          <InstallBanner locale={locale} />
        </AuthProvider>
      </body>
    </html>
  );
}
