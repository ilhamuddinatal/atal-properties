"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, CheckCheck, MessageCircle, BadgeCheck, TrendingDown, Search, Star } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { L, fetchNotifications, timeAgo } from "@/lib/platform";
import { useAuth } from "@/lib/store";
import type { AppNotification, Locale } from "@/lib/types";

const ICONS: Record<string, typeof Bell> = { message: MessageCircle, approved: BadgeCheck, rejected: Bell, price_drop: TrendingDown, saved_search: Search, review: Star };
export function NotificationsClient({ locale }: { locale: Locale }) {
  const { user, loading } = useAuth();
  const [items, setItems] = useState<AppNotification[] | null>(null);
  useEffect(() => { if (user) fetchNotifications(user.id).then(setItems); }, [user]);
  const markAll = async () => {
    const sb = getSupabase(); if (!sb || !user) return;
    await sb.from("ap_notifications").update({ is_read: true }).eq("user_id", user.id).eq("is_read", false);
    setItems((prev) => (prev ?? []).map((n) => ({ ...n, is_read: true })));
  };
  if (loading) return <p className="p-10 text-center font-bold">{L(locale, "بارېږي…", "Loading…")}</p>;
  if (!user) return <div className="mx-auto max-w-md px-4 pt-14 text-center">
    <p className="text-2xl font-extrabold">{L(locale, "خبرتیاوې", "Notifications")}</p>
    <Link href={`/${locale}/login`} className="mt-6 block min-h-14 rounded-full bg-brand-600 py-4 text-lg font-extrabold text-white">{L(locale, "ور ننوځه", "Login")}</Link></div>;
  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 sm:px-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-3xl font-extrabold"><Bell className="text-brand-600" />{L(locale, "خبرتیاوې", "Notifications")}</h1>
        <button onClick={markAll} className="flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 font-extrabold text-brand-700 ring-1 ring-slate-200">
          <CheckCheck size={18} />{L(locale, "ټول ولوستل شول", "Mark all read")}</button>
      </div>
      <div className="mt-5 grid gap-3">
        {items === null ? <div className="h-24 animate-pulse rounded-3xl bg-white" />
          : items.length === 0 ? <p className="rounded-3xl bg-white p-10 text-center font-bold text-slate-600">{L(locale, "تر اوسه خبرتیا نشته.", "No notifications yet.")}</p>
          : items.map((n) => {
            const Icon = ICONS[n.type] ?? Bell;
            const body = <span className="flex items-start gap-3">
              <span className={`grid size-11 shrink-0 place-items-center rounded-full ${n.is_read ? "bg-slate-100 text-slate-500" : "bg-brand-600 text-white"}`}><Icon size={20} /></span>
              <span className="min-w-0 flex-1">
                <b className="block">{locale === "ps" ? n.title_ps : n.title_en}</b>
                {(locale === "ps" ? n.body_ps : n.body_en) && <span className="block font-semibold text-slate-600">{locale === "ps" ? n.body_ps : n.body_en}</span>}
                <span className="text-xs font-bold text-slate-400">{timeAgo(n.created_at, locale)}</span>
              </span>
              {!n.is_read && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-red-600" />}
            </span>;
            const cls = `block rounded-3xl p-4 ring-1 transition hover:shadow-md ${n.is_read ? "bg-white ring-slate-200" : "bg-brand-50 ring-brand-100"}`;
            return n.link
              ? <Link key={n.id} href={n.link} className={cls}>{body}</Link>
              : <div key={n.id} className={cls}>{body}</div>;
          })}
      </div>
    </div>
  );
}
