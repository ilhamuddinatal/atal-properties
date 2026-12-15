"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle, Send, ArrowLeft } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { L, isRealId, notify, timeAgo } from "@/lib/platform";
import { useAuth } from "@/lib/store";
import type { ChatMessage, Conversation, Locale } from "@/lib/types";

const QUICK_PS = ["سلام، ملک لا خالي دی؟", "بیه کې تخفیف شته؟", "کله یې لیدلای شم؟", "دقیق ځای چېرته دی؟"];
const QUICK_EN = ["Hello, is it still available?", "Is the price negotiable?", "When can I visit?", "Where exactly is it?"];

function SetupNote({ locale }: { locale: Locale }) {
  return <div className="mx-auto max-w-2xl px-4 pt-14 text-center">
    <MessageCircle className="mx-auto text-brand-600" size={48} />
    <p className="mt-4 text-xl font-extrabold">{L(locale, "پیغامونه ژر راځي", "Chat is coming soon")}</p>
    <p className="mt-2 font-semibold text-slate-600">{L(locale, "دا برخه لا چمتو کېږي. اوس له خاوند سره په زنګ یا WhatsApp اړیکه ونیسه.", "This section is being set up. For now, contact owners by call or WhatsApp.")}</p>
  </div>;
}

export function ChatList({ locale }: { locale: Locale }) {
  const { user, loading } = useAuth();
  const [convs, setConvs] = useState<Conversation[] | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [setup, setSetup] = useState(false);
  useEffect(() => {
    if (!user) return;
    const sb = getSupabase(); if (!sb) { setSetup(true); return; }
    (async () => {
      const { data, error } = await sb.from("ap_conversations").select("*")
        .or(`buyer_id.eq.${user.id},owner_id.eq.${user.id}`).order("last_at", { ascending: false }).limit(50);
      if (error) { setSetup(true); return; }
      const list = (data ?? []) as Conversation[]; setConvs(list);
      const otherIds = [...new Set(list.map((c) => c.buyer_id === user.id ? c.owner_id : c.buyer_id))];
      if (otherIds.length) {
        const { data: profs } = await sb.from("ap_profiles").select("id,full_name").in("id", otherIds);
        setNames(Object.fromEntries((profs ?? []).map((p) => [p.id as string, p.full_name as string])));
      }
      if (list.length) {
        const { data: msgs } = await sb.from("ap_messages").select("conversation_id")
          .in("conversation_id", list.map((c) => c.id)).neq("sender_id", user.id).is("read_at", null);
        const counts: Record<string, number> = {};
        (msgs ?? []).forEach((m) => { counts[m.conversation_id as string] = (counts[m.conversation_id as string] ?? 0) + 1; });
        setUnread(counts);
      }
    })();
  }, [user]);
  if (loading) return <p className="p-10 text-center font-bold">{L(locale, "بارېږي…", "Loading…")}</p>;
  if (!user) return <div className="mx-auto max-w-md px-4 pt-14 text-center">
    <p className="text-2xl font-extrabold">{L(locale, "پیغامونه", "Messages")}</p>
    <Link href={`/${locale}/login`} className="mt-6 block min-h-14 rounded-full bg-brand-600 py-4 text-lg font-extrabold text-white">{L(locale, "ور ننوځه", "Login")}</Link></div>;
  if (setup) return <SetupNote locale={locale} />;
  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 sm:px-6">
      <h1 className="flex items-center gap-2 text-3xl font-extrabold"><MessageCircle className="text-brand-600" />{L(locale, "پیغامونه", "Messages")}</h1>
      <div className="mt-5 grid gap-3">
        {convs === null ? <div className="h-24 animate-pulse rounded-3xl bg-white" />
          : convs.length === 0 ? <p className="rounded-3xl bg-white p-10 text-center font-bold text-slate-600">{L(locale, "تر اوسه پیغام نشته. د ملک په پاڼه کې «پیغام ولېږه» کېکاږه.", "No messages yet. Tap “Send message” on a property page.")}</p>
          : convs.map((c) => {
            const other = c.buyer_id === user.id ? c.owner_id : c.buyer_id;
            return <Link key={c.id} href={`/${locale}/messages/${c.id}`} className="flex items-center gap-3 rounded-3xl bg-white p-4 ring-1 ring-slate-200 transition hover:shadow-md">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-600 text-lg font-extrabold text-white">{(names[other] || "?").slice(0, 1)}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2"><b className="truncate">{names[other] || L(locale, "کاروونکی", "User")}</b>
                  <span className="shrink-0 text-xs font-bold text-slate-400">{c.last_at ? timeAgo(c.last_at, locale) : ""}</span></span>
                <span className="block truncate text-sm font-semibold text-slate-500">{c.property_title || ""}{c.last_message ? ` — ${c.last_message}` : ""}</span>
              </span>
              {unread[c.id] > 0 && <span className="grid size-7 shrink-0 place-items-center rounded-full bg-red-600 text-sm font-extrabold text-white">{unread[c.id]}</span>}
            </Link>;
          })}
      </div>
    </div>
  );
}

export function ChatThread({ locale, id }: { locale: Locale; id: string }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [conv, setConv] = useState<Conversation | null>(null);
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [text, setText] = useState(""); const [busy, setBusy] = useState(false); const [setup, setSetup] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const load = useCallback(async () => {
    const sb = getSupabase(); if (!sb || !user) return;
    const { data: c, error } = await sb.from("ap_conversations").select("*").eq("id", id).maybeSingle();
    if (error || !c) { setSetup(true); return; }
    setConv(c as Conversation);
    const { data } = await sb.from("ap_messages").select("*").eq("conversation_id", id).order("created_at").limit(200);
    setMsgs((data ?? []) as ChatMessage[]);
    await sb.from("ap_messages").update({ read_at: new Date().toISOString() })
      .eq("conversation_id", id).neq("sender_id", user.id).is("read_at", null);
  }, [id, user]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const sb = getSupabase(); if (!sb) return;
    const channel = sb.channel(`ap-chat-${id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "ap_messages", filter: `conversation_id=eq.${id}` }, () => void load())
      .subscribe();
    const poll = setInterval(() => void load(), 5000); // polling fallback
    return () => { void sb.removeChannel(channel); clearInterval(poll); };
  }, [id, load]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs.length]);
  const send = async (body: string) => {
    const sb = getSupabase();
    if (!sb || !user || !conv || !body.trim() || busy) return;
    setBusy(true);
    const { error } = await sb.from("ap_messages").insert({ conversation_id: id, sender_id: user.id, body: body.trim() });
    if (!error) {
      await sb.from("ap_conversations").update({ last_message: body.trim().slice(0, 120), last_at: new Date().toISOString() }).eq("id", id);
      const other = conv.buyer_id === user.id ? conv.owner_id : conv.buyer_id;
      void notify(other, "message", "نوی پیغام درته راغی", "You have a new message", `/${locale}/messages/${id}`);
      setText(""); await load();
    }
    setBusy(false);
  };
  if (loading) return <p className="p-10 text-center font-bold">{L(locale, "بارېږي…", "Loading…")}</p>;
  if (!user) { router.push(`/${locale}/login`); return null; }
  if (setup) return <SetupNote locale={locale} />;
  return (
    <div className="mx-auto flex max-w-3xl flex-col px-4 pt-5 sm:px-6" style={{ minHeight: "calc(100dvh - 220px)" }}>
      <div className="flex items-center gap-3">
        <Link href={`/${locale}/messages`} aria-label="Back" className="grid size-11 place-items-center rounded-full bg-white ring-1 ring-slate-200"><ArrowLeft className="rtl:rotate-180" /></Link>
        <div className="min-w-0"><h1 className="truncate text-xl font-extrabold">{conv?.property_title || L(locale, "پیغامونه", "Messages")}</h1>
          {conv?.property_id && <Link className="text-sm font-bold text-brand-700" href={`/${locale}/properties/${conv.property_id}`}>{L(locale, "ملک وګوره", "View property")}</Link>}</div>
      </div>
      <div className="mt-4 flex-1 space-y-2 overflow-y-auto rounded-3xl bg-white p-4 ring-1 ring-slate-200">
        {msgs.length === 0 && <p className="py-8 text-center font-bold text-slate-500">{L(locale, "سلام ووایه او خبرې پیل کړه.", "Say hello and start the conversation.")}</p>}
        {msgs.map((m) => (
          <div key={m.id} className={`flex ${m.sender_id === user.id ? "justify-end" : "justify-start"}`}>
            <p className={`max-w-[80%] whitespace-pre-wrap break-words rounded-3xl px-4 py-2.5 font-semibold ${m.sender_id === user.id ? "rounded-ee-md bg-brand-600 text-white" : "rounded-es-md bg-slate-100 text-slate-800"}`}>
              {m.body}<span className={`mt-1 block text-[11px] ${m.sender_id === user.id ? "text-brand-100" : "text-slate-400"}`}>{timeAgo(m.created_at, locale)}</span>
            </p>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
        {(locale === "ps" ? QUICK_PS : QUICK_EN).map((q) => (
          <button key={q} onClick={() => void send(q)} className="min-h-11 shrink-0 rounded-full bg-brand-50 px-4 font-bold text-brand-800 ring-1 ring-brand-100">{q}</button>
        ))}
      </div>
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={L(locale, "پیغام ولیکه…", "Write a message…")}
          className="min-h-14 min-w-0 flex-1 rounded-full border border-slate-300 bg-white px-5 font-semibold outline-none focus:border-brand-600" />
        <button disabled={busy || !text.trim()} aria-label={L(locale, "ولېږه", "Send")}
          className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-600 text-white disabled:opacity-40"><Send className="rtl:-scale-x-100" /></button>
      </form>
    </div>
  );
}

/** Start (or open) a conversation about a property. Returns conversation id or null. */
export async function startConversation(userId: string, ownerId: string, propertyId: string, propertyTitle: string): Promise<string | null> {
  const sb = getSupabase();
  if (!sb || !isRealId(ownerId) || !isRealId(propertyId) || userId === ownerId) return null;
  try {
    const { data: existing } = await sb.from("ap_conversations").select("id")
      .eq("property_id", propertyId).eq("buyer_id", userId).eq("owner_id", ownerId).maybeSingle();
    if (existing) return existing.id as string;
    const { data, error } = await sb.from("ap_conversations")
      .insert({ property_id: propertyId, buyer_id: userId, owner_id: ownerId, property_title: propertyTitle }).select("id").single();
    return error ? null : (data.id as string);
  } catch { return null; }
}
