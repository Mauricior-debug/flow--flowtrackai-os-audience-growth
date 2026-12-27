import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { offers } from "@/lib/offers";
import { Compare, Mark, Save, Share } from "@/components/offer";

type Props = { params: Promise<{ id: string }> };
export function generateStaticParams() {
  return offers.map(({ id }) => ({ id }));
}
async function getItem({ params }: Props) {
  const { id } = await params;
  return offers.find(item => item.id === id) ?? notFound();
}
export async function generateMetadata(props: Props): Promise<Metadata> {
  const item = await getItem(props);
  return { title: item.name, description: `${item.description} See pricing, eligibility and limits for ${item.name}.` };
}

export default async function Perk(props: Props) {
  const item = await getItem(props);
  return <div className="wrap page">
    <Link className="text-link" href="/#perks"><ArrowLeft size={18}/> All perks</Link>
    <div className="split">
      <section className="intro">
        <Mark item={item}/>
        <h1>{item.name}</h1>
        <p>{item.description}</p>
        <div className="actions">
          <a className="primary" href={item.url} target="_blank" rel="noopener noreferrer">Visit official site <ArrowUpRight size={18}/></a>
          <Save item={item} label/>
          <Share path={`/perks/${item.id}`}/>
        </div>
        <Compare item={item}/>
      </section>
      <section className="facts">
        <div className="eyebrow">{item.category}</div>
        <h2>{item.benefit}</h2>
        <dl>
          <dt>Pricing</dt><dd>{item.pricing}</dd>
          <dt>Eligibility</dt><dd>{item.eligibility}</dd>
          <dt>Limits</dt><dd>{item.limits}</dd>
        </dl>
        {item.pricingUrl && <a className="text-link" href={item.pricingUrl} target="_blank" rel="noopener noreferrer">Pricing and terms <ArrowUpRight size={17}/></a>}
        {item.credits && <div><Link className="text-link" href={`/calculator?perk=${item.id}`}>Calculate savings</Link></div>}
      </section>
    </div>
  </div>;
}
