import { Premium } from "@/components/premium";

export const metadata = { title: "Premium lists", description: "Curated shortlists for prototypes, model selection, narrated demos and cloud program planning." };

export default async function PremiumPage({ searchParams }: { searchParams: Promise<{checkout?: string}> }) {
  return <div className="wrap page">
    <section className="intro">
      <div className="eyebrow">Founder shortlists</div>
      <h1>Premium lists</h1>
      <p>Start with a task. Get a shortlist of tools, the order to use them in, and limits to check before you commit.</p>
    </section>
    <Premium checkout={(await searchParams).checkout}/>
  </div>;
}
