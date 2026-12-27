"use client";

import Link from "next/link";
import { selectOffers } from "@/lib/directory";
import { useLibrary } from "./library";
import { OfferList, Share } from "./offer";

export function SavedList({ shared }: { shared?: string[] }) {
  const { saved, session, login, busy } = useLibrary();
  const items = selectOffers(shared ?? saved);
  return <>
    <section className="intro">
      <div className="eyebrow">Your library</div>
      <h1>{shared ? "Shared shortlist" : "Saved perks"}</h1>
      <p>{shared ? "This is a snapshot. Use the bookmark on a perk to add it to your own list."
        : session?.user && session.configured.saved ? `Linked to @${session.user.username}.`
        : "Bookmarks stay in this browser. You can share a snapshot with anyone who has the link."}</p>
      <div className="actions">
        {!!items.length && <Share path={`/saved?ids=${items.map(o => o.id).join(",")}`} label="Share list"/>}
        {shared ? <Link href="/saved" className="text-link">My saved perks</Link> :
          session?.configured.x && !session.user && <button onClick={login} className="text-link">Sign in for a separate account list</button>}
      </div>
    </section>
    {items.length ? <OfferList items={items}/> : busy && !shared ? <p role="status">Loading saved perks…</p> :
      <div className="empty"><h2>{shared ? "No matching perks" : "Your list is empty"}</h2>
        <p>Bookmark a tool or credit program to come back to it later.</p>
        <Link className="primary" href="/#perks">Browse perks</Link>
      </div>}
  </>;
}
