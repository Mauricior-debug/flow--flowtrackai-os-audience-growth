import { Comparison } from "@/components/comparison";

export const metadata = { title: "Compare perks", description: "Compare pricing, limits and eligibility for up to three founder perks." };

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ids?: string}> }) {
  const { ids } = await searchParams;
  return <div className="wrap page">
    <section className="intro">
      <div className="eyebrow">Side by side</div>
      <h1>Compare perks</h1>
      <p>Choose up to three offers to see how their terms differ.</p>
    </section>
    <Comparison shared={typeof ids === "string" ? ids.split(",").slice(0, 3) : undefined}/>
  </div>;
}
