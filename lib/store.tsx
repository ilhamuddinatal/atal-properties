"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { getSupabase, supabaseConfigured } from "./supabase";
import type { Profile, Role } from "./types";

interface Ctx {
  user: Profile | null; loading: boolean; demo: boolean;
  favorites: string[]; toggleFavorite: (id: string) => void;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (name: string, email: string, phone: string, password: string, role: Role) => Promise<string | null>;
  signOut: () => Promise<void>;
}
const AuthCtx = createContext<Ctx | null>(null);
export const useAuth = () => { const c = useContext(AuthCtx); if (!c) throw new Error("auth"); return c; };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    try { setFavorites(JSON.parse(localStorage.getItem("ap_favorites") || "[]")); } catch { /* ignore */ }
    const sb = getSupabase();
    if (!sb) {
      try { const d = localStorage.getItem("ap_demo_user"); if (d) setUser(JSON.parse(d)); } catch { /* ignore */ }
      setLoading(false); return;
    }
    const load = async () => {
      const { data } = await sb.auth.getSession();
      if (data.session?.user) {
        const { data: prof } = await sb.from("ap_profiles").select("*").eq("id", data.session.user.id).single();
        if (prof) setUser(prof as Profile);
        const { data: favs } = await sb.from("ap_favorites").select("property_id").eq("user_id", data.session.user.id);
        if (favs?.length) setFavorites(favs.map((f) => f.property_id as string));
      }
      setLoading(false);
    };
    load();
    const { data: sub } = sb.auth.onAuthStateChange(() => load());
    return () => sub.subscription.unsubscribe();
  }, []);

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
    const { error } = await sb.auth.signInWithPassword({ email, password });
    return error ? error.message : null;
  };
  const signUp = async (name: string, email: string, phone: string, password: string, role: Role) => {
    const sb = getSupabase();
    if (!sb) {
      const demo: Profile = { id: "demo-user", full_name: name, email, phone, role };
      localStorage.setItem("ap_demo_user", JSON.stringify(demo)); setUser(demo); return null;
    }
    const { data, error } = await sb.auth.signUp({ email, password });
    if (error) return error.message;
    if (data.user) await sb.from("ap_profiles").upsert({ id: data.user.id, full_name: name, email, phone, role: role === "admin" || role === "super_admin" ? "user" : role });
    return null;
  };
  const signOut = async () => {
    const sb = getSupabase();
    if (sb) await sb.auth.signOut();
    localStorage.removeItem("ap_demo_user"); setUser(null);
  };
  return <AuthCtx.Provider value={{ user, loading, demo: !supabaseConfigured, favorites, toggleFavorite, signIn, signUp, signOut }}>{children}</AuthCtx.Provider>;
}
