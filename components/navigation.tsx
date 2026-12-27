"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { Bookmark, Menu, X } from "lucide-react";
import { useLibrary } from "./library";

const product = [
  ["/", "Directory"], ["/compare", "Compare"], ["/calculator", "Savings calculator"], ["/premium", "Premium lists"],
];
const company = [["/about", "About"], ["/work", "Our work"], ["/contact", "Contact"]];

function Brand() {
  return <Link href="/" className="brand">LaunchPerks</Link>;
}

export function Header() {
  const { saved, comparing, login, session } = useLibrary();
  const path = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const links = (items: string[][]) => items.map(([href, label]) =>
    <Link href={href} key={href} onClick={() => menu.current?.close()} aria-current={path === href ? "page" : undefined}>
      {label}{href === "/compare" && comparing.length > 0 && ` (${comparing.length})`}
    </Link>);
  const account = <button className="primary account" onClick={() => { menu.current?.close(); login(); }}>
    {session?.user ? `@${session.user.username}` : <>Sign in with <span className="x-type">𝕏</span></>}
  </button>;
  return <header>
    <div className="wrap topbar">
      <Brand/>
      <nav className="desktop" aria-label="Main">{links(product)}</nav>
      <div className="account-links">
        <Link className="saved" href="/saved" aria-current={path === "/saved" ? "page" : undefined}>
          <Bookmark size={19} fill={saved.length ? "currentColor" : "none"}/>Saved{saved.length > 0 && <span>({saved.length})</span>}
        </Link>
        {account}
        <button className="icon menu-trigger" aria-label="Open menu" onClick={() => menu.current?.showModal()}><Menu/></button>
      </div>
    </div>
    <dialog className="menu" ref={menu} aria-label="Menu">
      <button className="icon close" onClick={() => menu.current?.close()} aria-label="Close menu"><X/></button>
      <nav aria-label="Mobile">{links([...product,...company])}</nav>
      {account}
    </dialog>
  </header>;
}

export function Footer() {
  return <footer>
    <div className="wrap footer-inner">
      <div><Brand/><p>By Flowtrackai OS · Audience growth</p></div>
      <nav aria-label="Footer">{[...product, ["/saved", "Saved"], ...company].map(([href, label]) =>
        <Link key={href} href={href}>{label}</Link>)}</nav>
    </div>
  </footer>;
}
