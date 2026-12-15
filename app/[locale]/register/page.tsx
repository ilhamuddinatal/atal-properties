import { Suspense } from "react";
import { AuthForm } from "@/components/account-client";
import type { Locale } from "@/lib/types";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <Suspense><AuthForm locale={locale as Locale} mode="register" /></Suspense>;
}
