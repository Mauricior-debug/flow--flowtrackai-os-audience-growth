"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LockKeyhole } from "lucide-react";
import { selectOffers } from "@/lib/directory";
import { request, useLibrary } from "./library";
import { OfferList } from "./offer";

type Collection = { id: string; title: string; description: string; ids: string[] };

export function Premium({ checkout }: { checkout?: string }) {
  const { session, login, busy } = useLibrary();
  const [lists, setLists] = useState<Collection[]>([]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [delayed, setDelayed] = useState(false);
  useEffect(() => {
    if (!session?.user || session.premium || checkout === "success") return;
    let active = true;
    const recheck = async () => {
      if (document.hidden) return;
      try {
        const data = await request<{premium:boolean}>("session");
        if (active && data.premium) location.replace("/premium");
      } catch { /* Retry when the account tab next becomes active. */ }
    };
    void recheck();
    document.addEventListener("visibilitychange", recheck);
    window.addEventListener("pageshow", recheck);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", recheck);
      window.removeEventListener("pageshow", recheck);
    };
  }, [session, checkout]);
  useEffect(() => {
    if (checkout !== "success" || !session?.user || session.premium) return;
    const controller = new AbortController();
    const sessionId = new URL(location.href).searchParams.get("session_id");
    let checks = 0;
    let timer: ReturnType<typeof setTimeout>;
    const deadline = setTimeout(() => {
      controller.abort();
      clearTimeout(timer);
      setDelayed(true);
    }, 90000);
    async function check() {
      try {
        checks++;
        const confirm = sessionId && [2, 6, 15].includes(checks);
        const response = await fetch(confirm ? "/api/checkout/confirm" : "/api/session", {
          cache: "no-store", signal: controller.signal,
          ...(confirm ? {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({sessionId})} : {}),
        });
        const current = response.ok && await response.json();
        if (!controller.signal.aborted && current?.premium === true) {
          clearTimeout(deadline);
          location.replace("/premium");
          return;
        }
      } catch { /* Retry transient errors until the deadline. */ }
      if (!controller.signal.aborted) timer = setTimeout(check, 2000);
    }
    timer = setTimeout(check, 1000);
    return () => {
      controller.abort();
      clearTimeout(timer);
      clearTimeout(deadline);
    };
  }, [checkout, session]);
  useEffect(() => {
    if (session?.premium) {
      request<{lists: Collection[]}>("premium").then(data => setLists(data.lists))
        .catch(() => setError("Unable to load lists. Please refresh and try again."));
    }
  }, [session]);
  async function start() {
    setPending(true);
    setError("");
    try {
      const data = await request<{url: string}>("checkout", {});
      window.location.assign(data.url);
    } catch {
      setError("Checkout is unavailable. Please try again later.");
      setPending(false);
    }
  }
  if (session?.premium) return lists.length ? lists.map(list => (
    <section className="collection" key={list.id}>
      <h2>{list.title}</h2><p>{list.description}</p>
      <OfferList items={selectOffers(list.ids)}/>
    </section>
  )) : <p role="status">{error || "Loading premium lists…"}</p>;
  return <div className="split">
    <ol className="lineup">
      {["Build a working prototype", "Evaluate AI models", "Plan a narrated demo", "Choose a cloud program"].map(title =>
        <li key={title}>{title}<LockKeyhole size={18} aria-label="Locked"/></li>)}
    </ol>
    <section className="facts">
      <div className="eyebrow">Test mode only</div>
      <h2>List access</h2>
      <p>The directory is free to browse. Premium access uses Stripe test checkout. No real payments are accepted.</p>
      {checkout === "cancel" && <p role="status">Checkout was canceled.</p>}
      {error && <p role="alert">{error}</p>}
      {!session ? <p role="status">{busy ? "Checking access…" : "Access check unavailable. Refresh to retry."}</p> :
        checkout === "success" && !session.user ? <button className="primary" onClick={login}>Sign in with X to check access</button> :
        checkout === "success" ? delayed ? <>
          <p role="status">Payment confirmation is taking longer than expected. Please check again before paying twice.</p>
          <button className="outline" onClick={() => location.reload()}>Check access</button>
        </> : <p role="status">Confirming payment… Your lists will open automatically.</p> :
        !session.configured.stripe || !session.configured.saved || !session.configured.x ?
          <><p role="status">Test checkout is unavailable until setup is complete.</p><Link className="primary" href="/#perks">Browse free perks</Link></> :
        !session.user ? <button className="primary" onClick={login}>Sign in with X</button> :
          <button className="primary" disabled={pending} onClick={start}>{pending ? "Opening Stripe…" : "Open test checkout"}</button>}
    </section>
  </div>;
}
