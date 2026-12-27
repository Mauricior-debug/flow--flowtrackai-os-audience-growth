"use client";

import Link from "next/link";
import { useState } from "react";
import { offers } from "@/lib/offers";
import { estimate, usd } from "@/lib/directory";

const programs = offers.filter(o => o.credits);
export function Calculator({ initial }: { initial?: string }) {
  const [id, setId] = useState(initial);
  const item = programs.find(o => o.id === id) ?? programs[0];
  const [award, setAward] = useState("");
  const [monthly, setMonthly] = useState("");
  const [months, setMonths] = useState("12");
  const max = item.credits!;
  const invalid = Number(award) > max || Number(award) < 0;
  const result = !invalid && award && monthly ? estimate(Number(monthly), Number(months), Number(award)) : null;
  return <div className="split">
    <div className="form">
      <label>Startup program
        <select className="field" value={item.id} onChange={e => { setId(e.target.value); setAward(""); }}>
          {programs.map(program => <option key={program.id} value={program.id}>{program.name}</option>)}
        </select>
      </label>
      <label>Available credit (USD)
        <input className="field" type="number" inputMode="decimal" min={0} max={max} step="0.01" value={award}
          aria-invalid={invalid} placeholder="Enter your award" onChange={e => setAward(e.target.value)}/>
      </label>
      {invalid && <p role="alert">Enter a credit between $0 and {usd.format(max)}.</p>}
      <label>Eligible spend per month (USD)
        <input className="field" type="number" inputMode="decimal" min={0} max={1e9} step="0.01" value={monthly}
          placeholder="Enter monthly spend" onChange={e => setMonthly(e.target.value)}/>
      </label>
      {(Number(monthly) < 0 || Number(monthly) > 1e9) && <p role="alert">Enter a monthly spend between $0 and $1 billion.</p>}
      <label>Months before expiry
        <select className="field" value={months} onChange={e => setMonths(e.target.value)}>
          {Array.from({length: 12}, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
        </select>
      </label>
    </div>
    <section className="facts">
      <div aria-live="polite">
        <div className="eyebrow">Estimated savings</div>
        <h2>{result ? usd.format(result.savings) : "—"}</h2>
        {result && <dl>
          <dt>Eligible spend</dt><dd>{usd.format(result.spend)}</dd>
          <dt>Remaining cost</dt><dd>{usd.format(result.remaining)}</dd>
        </dl>}
      </div>
      <p>{item.pricing}</p>
      <p>{item.limits}</p>
      <Link className="text-link" href={`/perks/${item.id}`}>Check eligibility</Link>
    </section>
  </div>;
}
