"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowDownUp, ChevronDown, Cloud, LayoutGrid, List, Search, Sparkles, X } from "lucide-react";
import { categories, type Category, filterOffers, orders, type Order } from "@/lib/directory";
import { OfferList } from "./offer";

const icons = [LayoutGrid, Sparkles, Cloud];

export function Directory() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("All perks");
  const [order, setOrder] = useState<Order>("Featured");
  const [grid, setGrid] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLElement>(null);

  // Keep the directory state when returning from a perk or sharing the page.
  useEffect(() => {
    function restore() {
      const params = new URLSearchParams(window.location.search);
      setQuery(params.get("q") ?? "");
      setCategory(categories.find(c => c === params.get("category")) ?? "All perks");
      setOrder(orders.find(o => o === params.get("sort")) ?? "Featured");
      setGrid(params.get("view") === "grid");
    }
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  function update(q = query, c = category, o = order, g = grid) {
    setQuery(q);
    setCategory(c);
    setOrder(o);
    setGrid(g);
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries({
      q, category: c !== "All perks" ? c : "", sort: o !== "Featured" ? o : "", view: g ? "grid" : "",
    })) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(null, "", url);
  }

  const items = filterOffers(query, category, order);
  return (
    <>
      <section className="hero">
        <div className="hero-photo">
          <Image src="/images/home.png" alt="" fill priority sizes="(max-width: 700px) 100vw, 80vw" quality={90} />
        </div>
        <div className="wrap hero-copy">
          <div className="eyebrow">By Flowtrackai OS</div>
          <h1>Free AI tools &amp;<br/><em>startup credits.</em></h1>
          <p>Discover, compare, and save perks for your startup.</p>
          <form role="search" className="search" onSubmit={e => {
            e.preventDefault();
            results.current?.focus({ preventScroll: true });
            results.current?.scrollIntoView();
          }}>
            <Search size={23} aria-hidden />
            <input ref={search} type="search" aria-label="Search perks" value={query}
              placeholder="Search tools, credits, or providers" onChange={e => update(e.target.value)} />
            {query && <button type="button" className="icon" aria-label="Clear search" onClick={() => {
              update(""); search.current?.focus();
            }}><X size={20}/></button>}
            <button className="primary" aria-label="Search"><span>Search</span><ArrowRight size={20}/></button>
          </form>
        </div>
      </section>
      <section className="wrap directory" ref={results} id="perks" tabIndex={-1} aria-label="Perk directory">
        <div className="toolbar">
          <div className="categories" role="group" aria-label="Perk category">
            {categories.map((c, i) => {
              const Icon = icons[i];
              return <button key={c} aria-pressed={category === c} onClick={() => update(query, c)}>
                <Icon size={18} />{c}<span>{filterOffers(query, c, order).length}</span>
              </button>;
            })}
          </div>
          <div className="view-controls">
            <label className="sort">
              <ArrowDownUp size={17}/>{order}<ChevronDown size={16}/>
              <select aria-label="Sort perks" value={order} onChange={e => update(query, category, e.target.value as Order)}>
                {orders.map(o => <option key={o}>{o}</option>)}
              </select>
            </label>
            <div className="switch" role="group" aria-label="Directory view">
              <button aria-pressed={!grid} aria-label="List view" onClick={() => update(query, category, order, false)}><List size={20}/></button>
              <button aria-pressed={grid} aria-label="Grid view" onClick={() => update(query, category, order, true)}><LayoutGrid size={18}/></button>
            </div>
          </div>
        </div>
        <div className={query ? "result-count" : "sr-only"} role="status">
          {items.length} {items.length === 1 ? "perk" : "perks"}{query && <> for “{query}” <button className="text-link" onClick={() => update("")}>Clear search</button></>}
        </div>
        {items.length ? <OfferList items={items} grid={grid}/> :
          <div className="empty"><h2>No matching perks</h2><p>Try another provider or search across both categories.</p>
            <button className="outline" onClick={() => update("", "All perks")}>Reset search and filters</button>
          </div>}
      </section>
    </>
  );
}
