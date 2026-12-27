"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, X } from "lucide-react";
import { selectOffers } from "@/lib/directory";

type Session = {
  user: { username: string } | null;
  premium: boolean;
  configured: { x: boolean; saved: boolean; stripe: boolean };
};
type Library = {
  session: Session | null;
  saved: string[];
  comparing: string[];
  busy: boolean;
  save: (id: string) => void;
  compare: (id: string) => void;
  clear: () => void;
  login: () => void;
  notice: (message: string) => void;
};

const context = createContext<Library | null>(null);
export function useLibrary() {
  const value = useContext(context);
  if (!value) throw new Error("Missing library provider");
  return value;
}

function read(key: string): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem(key) || "[]");
    if (Array.isArray(ids)) return selectOffers(ids).map(o => o.id);
  } catch { /* Storage is optional for browsing. */ }
  return [];
}

function toggle(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id];
}

export async function request<T>(path: string, body?: object, method = "POST"): Promise<T> {
  const response = await fetch(`/api/${path}`, body ? {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  } : { cache: "no-store" });
  if (!response.ok) throw new Error("Request failed");
  return response.json();
}

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [comparing, setComparing] = useState<string[]>([]);
  const [busy, setBusy] = useState(true);
  const [message, notice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const sync = session?.user && session.configured.saved;

  useEffect(() => {
    let active = true;
    setComparing(read("compare").slice(0, 3));
    setSaved(read("saved"));
    async function load() {
      try {
        const current = await request<Session>("session");
        if (!active) return;
        if (current.user && current.configured.saved) {
          try {
            const data = await request<{ids: string[]}>("saved");
            if (active) setSaved(data.ids);
          } catch {
            if (!active) return;
            current.configured.saved = false;
            notice("Couldn’t load your account list. Using this browser’s saves.");
          }
        }
        if (!active) return;
        setSession(current);
        if (new URL(location.href).searchParams.get("auth") === "error") notice("X sign-in didn’t finish. Please try again.");
      } catch {
        if (active) {
          notice("Couldn’t load your account. Showing this browser’s saves.");
        }
      } finally {
        if (active) setBusy(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => notice(""), 4500);
    return () => clearTimeout(timer);
  }, [message]);

  function remember(key: string, ids: string[]) {
    try { localStorage.setItem(key, JSON.stringify(ids)); }
    catch { notice("Browser storage unavailable. Changes will last until reload."); }
  }

  async function save(id: string) {
    if (busy) return;
    if (!sync) {
      const next = toggle(saved, id);
      setSaved(next);
      remember("saved", next);
      return;
    }
    setBusy(true);
    try {
      const data = await request<{ids: string[]}>("saved", {id, saved: !saved.includes(id)}, "PUT");
      setSaved(data.ids);
    } catch { notice("Couldn’t update your saved list. Please try again."); }
    finally { setBusy(false); }
  }

  function updateCompare(ids: string[]) {
    if (ids.length > 3) return notice("Remove a perk to compare another. You can select up to three.");
    setComparing(ids);
    remember("compare", ids);
  }

  async function logout() {
    try {
      await request("auth/logout", {});
      location.reload();
    } catch { notice("Couldn’t sign out. Please try again."); }
  }

  return (
    <context.Provider value={{
      session, saved, comparing, busy, save, notice, login: () => dialog.current?.showModal(),
      compare: id => updateCompare(toggle(comparing, id)), clear: () => updateCompare([]),
    }}>
      {children}
      {comparing.length > 0 && pathname !== "/compare" &&
        <div className="compare-bar">
          <Link href="/compare">Compare {comparing.length} of 3 <ArrowRight size={18}/></Link>
          <button className="icon" aria-label="Clear comparison" onClick={() => updateCompare([])}><X size={18}/></button>
        </div>}
      <div className="notice" role="status">{message}</div>
      <dialog ref={dialog} aria-labelledby="account-title">
        <button className="icon close" aria-label="Close" onClick={() => dialog.current?.close()}><X/></button>
        <h2 id="account-title">{session?.user ? `@${session.user.username}` : "Save across devices"}</h2>
        {session?.user ? <>
          <p>{sync ? "Your saved perks are linked to this X account." : "Saves are stored in this browser."}</p>
          <button className="primary" onClick={logout}>Sign out</button>
        </> : session?.configured.x ? <>
          <p>{session.configured.saved ? "Sign in with X to access your account list. Browser saves stay separate." : "Account sync isn’t connected. Saves stay in this browser."} No follows or reposts required.</p>
          <a className="primary" href={`/api/auth/x?next=${encodeURIComponent(pathname)}`}>Continue with X <ArrowRight/></a>
        </> : <>
          <p>X sign-in isn’t available yet. You can still save perks in this browser and share your list without an account.</p>
          <button className="primary" onClick={() => dialog.current?.close()}>Continue browsing</button>
        </>}
      </dialog>
    </context.Provider>
  );
}
