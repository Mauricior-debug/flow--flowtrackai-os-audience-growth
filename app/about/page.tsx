import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

export const metadata = { title: "About", description: "Why Flowtrackai OS built LaunchPerks for founders researching startup tools and credits." };

export default function About() {
  return <div className="wrap page story">
    <div className="eyebrow">About Flowtrackai OS</div>
    <h1>LaunchPerks, <em>for founders.</em></h1>
    <p>Building an audience often starts with a small budget. LaunchPerks is a directory by Flowtrackai OS for founders choosing tools to write, prototype, and host their first product.</p>
    <Image src="/images/office.png" alt="Shared workspace with paired monitors and a wall diagram" width={1344} height={768} sizes="(max-width: 700px) 100vw, 88vw" priority/>
    <div className="split">
      <h2>What belongs in the directory?</h2>
      <div>
        <p>We list AI tools with a free option and cloud credits that startups can apply for. Each perk links to the provider so you can check the terms before opening an account.</p>
        <p>You can browse, compare, and bookmark offers without signing in or sharing a post.</p>
        <div className="actions"><Link className="primary" href="/work">See our work <ArrowRight size={18}/></Link></div>
      </div>
    </div>
  </div>;
}
