import { Calculator } from "@/components/calculator";

export const metadata = { title: "Savings calculator", description: "Estimate eligible cloud spend, credit usage and remaining costs in USD." };

export default async function CalculatorPage({ searchParams }: { searchParams: Promise<{perk?: string}> }) {
  return <div className="wrap page">
    <section className="intro">
      <div className="eyebrow">Cloud credits</div>
      <h1>Savings calculator</h1>
      <p>How much of your cloud bill could credits cover? Use your approved award and only the spending eligible for credits.</p>
    </section>
    <Calculator initial={(await searchParams).perk}/>
  </div>;
}
