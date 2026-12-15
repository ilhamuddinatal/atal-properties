"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Star } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { L, avgRating, fetchReviews, isRealId, notify, timeAgo } from "@/lib/platform";
import { useAuth } from "@/lib/store";
import type { Locale, Review } from "@/lib/types";

export function Stars({ value, size = 18 }: { value: number; size?: number }) {
  return <span className="inline-flex items-center gap-0.5" aria-label={`${value.toFixed(1)}/5`}>
    {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} className={i <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-slate-300"} />)}
  </span>;
}

export function ReviewsSection({ locale, targetId, targetName, propertyId }: {
  locale: Locale; targetId?: string | null; targetName?: string; propertyId?: string;
}) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(5); const [comment, setComment] = useState("");
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const load = useCallback(() => { if (targetId) fetchReviews(targetId).then(setReviews); }, [targetId]);
  useEffect(load, [load]);
  if (!isRealId(targetId)) return null;
  const submit = async () => {
    const sb = getSupabase(); if (!sb || !user || !targetId) return;
    setBusy(true);
    const { error } = await sb.from("ap_reviews").insert({
      reviewer_id: user.id, target_id: targetId,
      property_id: isRealId(propertyId) ? propertyId : null, rating,
      comment_ps: locale === "ps" ? comment : "", comment_en: locale === "en" ? comment : "",
    });
    setBusy(false);
    if (error) setMsg(L(locale, "نظر ونه لېږل شو. کېدای شي مخکې دې نظر ورکړی وي.", "Review not sent. You may have already reviewed."));
    else {
      setComment(""); setMsg(L(locale, "مننه! ستا نظر خپور شو.", "Thank you! Your review is published."));
      void notify(targetId, "review", "ستا په اړه نوی نظر راغی", "You received a new review");
      load();
    }
  };
  return (
    <section className="mt-8 rounded-3xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
      <h2 className="flex flex-wrap items-center gap-3 text-xl font-extrabold">
        {L(locale, "نظرونه او درجې", "Reviews & ratings")}
        {reviews.length > 0 && <span className="flex items-center gap-2 text-base"><Stars value={avgRating(reviews)} />{avgRating(reviews).toFixed(1)} ({reviews.length})</span>}
      </h2>
      <div className="mt-4 grid gap-3">
        {reviews.length === 0
          ? <p className="font-semibold text-slate-500">{L(locale, "تر اوسه نظر نشته.", "No reviews yet.")}</p>
          : reviews.map((r) => (
            <article key={r.id} className="rounded-2xl bg-slate-50 p-4">
              <p className="flex flex-wrap items-center justify-between gap-2">
                <b>{r.reviewer_name || L(locale, "کاروونکی", "User")}</b>
                <span className="flex items-center gap-2"><Stars value={r.rating} size={15} />
                  <span className="text-xs font-bold text-slate-400">{timeAgo(r.created_at, locale)}</span></span>
              </p>
              {(r.comment_ps || r.comment_en) && <p className="mt-1.5 leading-7 text-slate-700">{locale === "ps" ? r.comment_ps || r.comment_en : r.comment_en || r.comment_ps}</p>}
            </article>
          ))}
      </div>
      {user && user.id !== targetId ? (
        <div className="mt-5 border-t border-slate-100 pt-5">
          <p className="font-extrabold">{L(locale, `د ${targetName ?? ""} په اړه نظر ورکړه`, `Review ${targetName ?? ""}`)}</p>
          <div className="mt-2 flex gap-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <button key={i} aria-label={`${i}`} onClick={() => setRating(i)} className="grid size-11 place-items-center">
                <Star size={28} className={i <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"} />
              </button>
            ))}
          </div>
          <textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)}
            placeholder={L(locale, "خپله تجربه ولیکه…", "Write your experience…")}
            className="mt-2 w-full rounded-2xl border border-slate-300 p-3 font-semibold" />
          {msg && <p className="mt-2 rounded-2xl bg-brand-50 p-3 font-bold text-brand-900">{msg}</p>}
          <button disabled={busy} onClick={submit} className="mt-3 min-h-12 rounded-full bg-brand-600 px-7 font-extrabold text-white disabled:opacity-50">
            {L(locale, "نظر ولېږه", "Send review")}</button>
        </div>
      ) : !user && <p className="mt-4 font-semibold text-slate-600">
        <Link href={`/${locale}/login`} className="font-extrabold text-brand-700 underline">{L(locale, "ور ننوځه", "Login")}</Link>
        {" "}{L(locale, "څو نظر ورکړې.", "to write a review.")}</p>}
    </section>
  );
}
