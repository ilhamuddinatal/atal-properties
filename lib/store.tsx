"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getSupabase, supabaseConfigured } from "./supabase";
import type { Profile, Role } from "./types";

interface Ctx {
  user: Profile | null; loading: boolean; demo: boolean;
  favorites: string[]; toggleFavorite: (id: string) => void;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (name: string, email: string, phone: string, password: string, role: Role) => Promise<string | null>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}
const AuthCtx = createContext<Ctx | null>(null);
export const useAuth = () => { const c = useContext(AuthCtx); if (!c) throw new Error("auth"); return c; };

function fallbackProfile(authUser: User): Profile {
  const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
  const email = authUser.email ?? "";
  return {
    id: authUser.id,
    full_name: String(meta.full_name || meta.name || email.split("@")[0] || "ATAL"),
    email,
    phone: String(meta.phone || authUser.phone || ""),
    role: "user",
  };
}

/**
 * Return the ap_profiles row for this auth user, creating it if missing
 * (accounts created before the signup trigger, e.g. academy accounts, have
 * no row). Insert-only: ignoreDuplicates means an existing row — including
 * an admin/super_admin role — is never overwritten. If the DB row cannot be
 * read or created, fall back to a profile built from the auth session so a
 * validly signed-in user is never shown as logged out.
 */
async function ensureProfile(sb: SupabaseClient, authUser: User): Promise<Profile> {
  const fallback = fallbackProfile(authUser);
  try {
    const { data: existing } = await sb.from("ap_profiles").select("*").eq("id", authUser.id).maybeSingle();
    if (existing) return existing as Profile;
    await sb.from("ap_profiles").upsert(
      { id: fallback.id, full_name: fallback.full_name, email: fallback.email, phone: fallback.phone, role: "user" },
      { onConflict: "id", ignoreDuplicates: true },
    );
    const { data: created } = await sb.from("ap_profiles").select("*").eq("id", authUser.id).maybeSingle();
    if (created) return created as Profile;
  } catch { /* fall through to session-based profile */ }
  return fallback;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState<string[]>([]);
  const loadSeq = useRef(0);

  const load = useCallback(async () => {
    const seq = ++loadSeq.current;
    const sb = getSupabase();
    if (!sb) {
      try { const d = localStorage.getItem("ap_demo_user"); setUser(d ? JSON.parse(d) : null); } catch { setUser(null); }
      setLoading(false); return;
    }
    try {
      const { data } = await sb.auth.getSession();
      if (seq !== loadSeq.current) return;
      if (data.session?.user) {
        const profile = await ensureProfile(sb, data.session.user);
        if (seq !== loadSeq.current) return;
        setUser(profile);
        const { data: favs } = await sb.from("ap_favorites").select("property_id").eq("user_id", data.session.user.id);
        if (favs?.length && seq === loadSeq.current) setFavorites(favs.map((f) => f.property_id as string));
      } else {
        setUser(null);
      }
    } catch {
      if (seq === loadSeq.current) setUser(null);
    } finally {
      if (seq === loadSeq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    try { setFavorites(JSON.parse(localStorage.getItem("ap_favorites") || "[]")); } catch { /* ignore */ }
    const sb = getSupabase();
    if (!sb) { void load(); return; }
    void load();
    // Defer out of the callback: calling Supabase queries synchronously inside
    // onAuthStateChange can deadlock on the auth lock in supabase-js.
    const { data: sub } = sb.auth.onAuthStateChange(() => { setTimeout(() => void load(), 0); });
    return () => sub.subscription.unsubscribe();
  }, [load]);

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem("ap_favorites", JSON.stringify(next));
      const sb = getSupabase();
      if (sb && user && !id.startsWith("sample-") && !id.startsWith("local-")) {
        if (next.includes(id)) void sb.from("ap_favorites").insert({ user_id: user.id, property_id: id });
        else void sb.from("ap_favorites").delete().eq("user_id", user.id).eq("property_id", id);
      }
      return next;
    });
  }, [user]);

  const signIn = async (email: string, password: string) => {
    const sb = getSupabase();
    if (!sb) {
      const demo: Profile = { id: "demo-user", full_name: email.split("@")[0], email, phone: "", role: email.toLowerCase().includes("admin") ? "admin" : "owner" };
      localStorage.setItem("ap_demo_user", JSON.stringify(demo)); setUser(demo); return null;
    }
    const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return error.message;
    if (!data.session?.user) return "Invalid login credentials";
    // Session is established; make sure the profile row exists and state is
    // set before the caller redirects to /profile.
    setUser(await ensureProfile(sb, data.session.user));
    setLoading(false);
    return null;
  };
  const signUp = async (name: string, email: string, phone: string, password: string, role: Role) => {
    const sb = getSupabase();
    if (!sb) {
      const demo: Profile = { id: "demo-user", full_name: name, email, phone, role };
      localStorage.setItem("ap_demo_user", JSON.stringify(demo)); setUser(demo); return null;
    }
    const safeRole = role === "admin" || role === "super_admin" ? "user" : role;
    const { data, error } = await sb.auth.signUp({
      email: email.trim(), password,
      options: { data: { full_name: name, phone, role: safeRole } },
    });
    if (error) return error.message;
    if (data.session?.user) {
      await sb.from("ap_profiles").upsert(
        { id: data.session.user.id, full_name: name, email: email.trim(), phone, role: safeRole },
        { onConflict: "id", ignoreDuplicates: true },
      );
      setUser(await ensureProfile(sb, data.session.user));
      setLoading(false);
    }
    return null;
  };
  const signOut = async () => {
    const sb = getSupabase();
    if (sb) await sb.auth.signOut();
    localStorage.removeItem("ap_demo_user"); setUser(null);
  };
  return <AuthCtx.Provider value={{ user, loading, demo: !supabaseConfigured, favorites, toggleFavorite, signIn, signUp, signOut, refreshUser: load }}>{children}</AuthCtx.Provider>;
}
