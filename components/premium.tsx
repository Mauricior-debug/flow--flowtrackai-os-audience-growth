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
      {checkout === "success" ? <>
        <p role="status">Access hasn’t been confirmed yet. Refresh to check for payment confirmation.</p>
        <button className="outline" onClick={() => location.reload()}>Check access</button>
      </> : !session ? <p role="status">{busy ? "Checking access…" : "Access check unavailable. Refresh to retry."}</p> :
        !session.configured.stripe || !session.configured.saved || !session.configured.x ?
          <Link className="primary" href="/#perks">Browse free perks</Link> :
        !session.user ? <button className="primary" onClick={login}>Sign in with X</button> :
          <button className="primary" disabled={pending} onClick={start}>{pending ? "Opening Stripe…" : "Open test checkout"}</button>}
    </section>
  </div>;
}
