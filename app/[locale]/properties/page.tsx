import { Suspense } from "react";
import type { Metadata } from "next";
import { ListingsClient } from "@/components/listings-client";
import type { Locale } from "@/lib/types";
export const metadata: Metadata = { title: "Search Properties — ATAL PROPERTIES" };
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <Suspense><ListingsClient locale={locale as Locale} /></Suspense>;
}
