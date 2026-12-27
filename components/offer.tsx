"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Bookmark, Check, Copy, Square } from "lucide-react";
import { useState } from "react";
import type { Offer } from "@/lib/offers";
import { useLibrary } from "./library";

export function Mark({ item }: { item: Offer }) {
  return <span className={`mark ${item.id}`}>
    <Image src={`/providers/${item.id}.svg`} width={44} height={44} loading="eager" alt=""/>
  </span>;
}

export function Save({ item, label = false }: { item: Offer; label?: boolean }) {
  const { saved, save, busy } = useLibrary();
  const selected = saved.includes(item.id);
  return <button className={label ? "outline" : "icon save"} aria-label={`Save ${item.name}`} aria-pressed={selected}
    disabled={busy} title={selected ? "Remove from saved" : "Save perk"} onClick={() => save(item.id)}>
    <Bookmark size={21} fill={selected ? "currentColor" : "none"}/>{label && (selected ? "Saved" : "Save")}
  </button>;
}

export function Compare({ item }: { item: Offer }) {
  const { comparing, compare } = useLibrary();
  const selected = comparing.includes(item.id);
  return <button className="compare" aria-pressed={selected} aria-label={`Compare ${item.name}`} onClick={() => compare(item.id)}>
    {selected ? <Check size={18}/> : <Square size={18}/>} Compare
  </button>;
}

export function Share({ path, label = "Share" }: { path: string; label?: string }) {
  const { notice } = useLibrary();
  const [manual, setManual] = useState("");
  async function copy() {
    const url = new URL(path, location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      notice("Link copied");
    } catch { setManual(url); }
  }
  return <>
    <button className="outline" onClick={copy}><Copy size={18}/>{label}</button>
    {manual && <input className="field" aria-label="Copy this link" value={manual} readOnly onFocus={e => e.target.select()}/>}
  </>;
}

export function OfferList({ items, grid = false }: { items: Offer[]; grid?: boolean }) {
  return <ul className={`offers${grid ? " grid" : ""}`}>
    {items.map(item => (
      <li className="offer" key={item.id}>
        <Mark item={item}/>
        <div className="summary">
          <div className="name">
            <h2><Link href={`/perks/${item.id}`}>{item.name}</Link></h2>
            <span>{item.category}</span>
          </div>
          <p>{item.description}</p>
        </div>
        <strong className="benefit">{item.benefit}</strong>
        <Compare item={item}/>
        <Save item={item}/>
        <ArrowUpRight className="open-arrow" size={23} aria-hidden/>
      </li>
    ))}
  </ul>;
}
