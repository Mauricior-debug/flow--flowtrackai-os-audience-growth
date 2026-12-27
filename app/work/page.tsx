import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

export const metadata = { title: "Our work", description: "How LaunchPerks helps founders evaluate free plans and cloud credits." };

export default function Work() {
  return <div className="wrap page story">
    <div className="eyebrow">Our work</div>
    <h1>Read the <em>fine print.</em></h1>
    <p>A free voice tool might exclude commercial work. A six-figure credit might need an investor referral. LaunchPerks puts those conditions next to the offer.</p>
    <Image src="/images/work.png" alt="AI tool research notes, a laptop and mobile screens on a desk" width={1344} height={768} sizes="(max-width: 700px) 100vw, 88vw" priority/>
    <div className="split">
      <h2>From research to a shortlist</h2>
      <ol className="lineup">
        <li><Link href="/#perks">Check free plans and credit tiers <ArrowUpRight/></Link></li>
        <li><Link href="/compare">Compare limits and requirements <ArrowUpRight/></Link></li>
        <li><Link href="/calculator">Estimate what you could save <ArrowUpRight/></Link></li>
      </ol>
    </div>
  </div>;
}
