"use client";

import Link from "next/link";
import { useState } from "react";
import { X } from "lucide-react";
import { offers } from "@/lib/offers";
import { selectOffers } from "@/lib/directory";
import { useLibrary } from "./library";
import { Mark, Save, Share } from "./offer";

const fields = { benefit: "Offer", pricing: "Pricing", eligibility: "Eligibility", limits: "Limits" };
export function Comparison({ shared }: { shared?: string[] }) {
  const { comparing, compare, clear } = useLibrary();
  const [preview, setPreview] = useState(shared);
  const items = selectOffers(preview ?? comparing);
  const ids = items.map(o => o.id);
  function change(id: string) {
    if (!preview) return compare(id);
    setPreview(ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id]);
  }
  return <>
    <div className="actions">
      {items.length < 3 && <select className="field" value="" aria-label="Choose a perk" onChange={e => change(e.target.value)}>
        <option value="" disabled>Choose a perk</option>
        {offers.filter(o => !ids.includes(o.id)).map(o => <option value={o.id} key={o.id}>{o.name}</option>)}
      </select>}
      {items.length > 0 && <>
        <Share label="Share comparison" path={`/compare?ids=${ids.join(",")}`}/>
        <button className="text-link" onClick={() => preview ? setPreview([]) : clear()}>Clear all</button>
      </>}
      {preview && <Link href="/compare" className="text-link" onClick={() => setPreview(undefined)}>My comparison</Link>}
    </div>
    {items.length === 0 ? <div className="empty">
      <h2>No perks selected</h2><p>Choose a perk above or select Compare in the directory.</p>
      <Link className="primary" href="/#perks">Browse perks</Link>
    </div> : <div className="comparison" style={{"--cols": items.length} as React.CSSProperties}>
      <div className="compare-row">
        {items.map(o => <div className="compare-title" key={o.id}>
          <Mark item={o}/><h2><Link href={`/perks/${o.id}`}>{o.name}</Link></h2>
          <button className="icon" aria-label={`Remove ${o.name}`} onClick={() => change(o.id)}><X size={19}/></button>
        </div>)}
      </div>
      {Object.entries(fields).map(([field, title]) => <section key={field}>
        <h3>{title}</h3>
        <div className="compare-row">
          {items.map(o => <p key={o.id}><b>{o.name}</b>{o[field as keyof typeof fields]}</p>)}
        </div>
      </section>)}
      <div className="compare-row">
        {items.map(o => <div className="compare-title" key={o.id}><Link href={`/perks/${o.id}`} className="text-link">{o.name}</Link><Save item={o}/></div>)}
      </div>
    </div>}
  </>;
}
