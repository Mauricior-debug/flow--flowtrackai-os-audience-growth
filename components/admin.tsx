"use client";

import { useState } from "react";
import { ArrowRight, Check, ChevronLeft } from "lucide-react";
import type { settings } from "@/lib/server/settings";
import { request } from "./library";

export function OwnerLogin() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  return <form className="form owner-login" method="post" action="/api/admin/login" onSubmit={async e => {
    e.preventDefault();
    const form = e.currentTarget;
    const password = new FormData(form).get("password");
    form.reset();
    setPending(true);
    try {
      await request("admin/login", { password });
      location.reload();
    } catch {
      setError("Sign-in failed. Check your password and server setup, or try again later.");
      setPending(false);
    }
  }}>
    <label>Owner password
      <input type="password" autoComplete="current-password" name="password" className="field" required/>
    </label>
    <button disabled={pending} className="primary">{pending ? "Checking…" : "Sign in"}</button>
    <p role="alert">{error}</p>
  </form>;
}

const instructions: Record<string,string> = {
  app: "Use the exact app origin and independently generated owner and session credentials. The optional business email is public on Contact.",
  x: "Register an OAuth 2.0 confidential Web App with X. Use your app origin followed by /api/auth/x/callback. Enable read access only. Test a full sign-in after checking reachability.",
  mongodb: "Provide a MongoDB connection URI and a dedicated database with read/write access. Check connectivity, then sign in and save a perk to verify writes.",
  stripe: "Set an active one-time test price and a test key. Send checkout.session.completed and checkout.session.async_payment_succeeded to /api/webhooks/stripe. Use that test endpoint’s signing secret.",
  live: "For inventory only. Keep live credentials empty for local review. Live API calls, webhooks and checkout are disabled.",
  extra: "Optional credentials for additional integrations. Stored on the server only. No external service receives these values.",
};

export function Wizard({ initial,editable }: { initial: ReturnType<typeof settings>;editable:boolean }) {
  const [services,update]=useState(initial);
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const service = services[step];

  function move(next: number) {
    setMessage("");
    setStep(next);
  }
  async function test() {
    setPending(true);
    setMessage("");
    try {
      const result = await request<{ok: boolean; message: string}>("admin/settings", { id: service.id });
      setMessage(`${result.ok ? "Passed" : "Not verified"}: ${result.message}`);
    } catch { setMessage("Unable to test. Check your session and try again."); }
    finally { setPending(false); }
  }
  async function logout() {
    try { await request("admin/logout", {}); location.reload(); }
    catch { setMessage("Unable to sign out. Try again."); }
  }
  return <div className="split wizard">
    <div>
      <p>{editable?"Save X, Stripe test and API keys here. Values are encrypted on this server. Keep owner, database and live credentials in the server environment.":"Configure the encrypted vault or set credentials in the server environment."}</p>
      <nav aria-label="Setup steps">
        {services.map((s, i) => <button key={s.id} disabled={pending} onClick={() => move(i)} aria-current={i === step ? "step" : undefined}>
          {i + 1}. {s.name} {s.configured && <Check aria-label="Configured" size={18}/>}
        </button>)}
      </nav>
      <div className="actions">
        <button className="outline" onClick={() => location.reload()}>Reload settings</button>
        <button className="text-link" onClick={logout}>Sign out</button>
      </div>
    </div>
    <section className="facts">
      {!service ? <>
        <h2>Setup review</h2>
        <p>{services.filter(s => s.configured && s.testable).length} of {services.filter(s => s.testable).length} available connections configured. Configuration status does not confirm connectivity. Live billing is disabled.</p>
        <button className="outline" onClick={() => move(0)}>Review again</button>
      </> : <>
        <div className="eyebrow">Step {step+1} of {services.length}</div>
        <h2>{service.name}</h2>
        <p>{instructions[service.id]}</p>
        <dl>{service.fields.map(field => <div key={field.name}>
          <dt>{field.name}</dt><dd>{field.masked}</dd>
        </div>)}</dl>
        {editable&&["x","extra","stripe"].includes(service.id)&&<form className="form" key={service.id+"-credentials"} autoComplete="off" method="post" action="/api/admin/settings" onSubmit={async e=>{
          e.preventDefault();
          const form=e.currentTarget;
          const values=Object.fromEntries(new FormData(form));
          const remove=service.fields.filter(f=>values["clear_"+f.name]).map(f=>f.name);
          for(const name of remove)delete values["clear_"+name];
          if(remove.length&&!confirm("Remove the selected saved values? Server environment defaults will apply."))return;
          setPending(true);setMessage("");
          try{
            const result=await request<{services:typeof initial}>("admin/settings",{values,remove});
            update(result.services);form.reset();setMessage("Saved. Credentials are masked and available immediately.");
          }catch{setMessage("Unable to save. Check the values, test mode prefixes and owner session.")}
          finally{setPending(false)}
        }}>
          {service.fields.map(f=><div key={f.name}>
            <label>{f.name.replaceAll("_"," ").toLowerCase()}<input name={f.name} type="password" autoComplete="new-password" className="field" maxLength={1024} placeholder={f.configured?"Leave blank to keep":"Enter value"}/></label>
            {f.configured&&<label><input type="checkbox" name={"clear_"+f.name}/> Remove saved override</label>}
          </div>)}
          <button type="submit" className="primary" disabled={pending}>Save credentials</button>
        </form>}
        {service.testable && <button className="outline" onClick={test} disabled={pending}>{pending ? "Testing…" : "Test connection"}</button>}
        <details key={service.id}>
          <summary>Rotate credentials</summary><p>{service.rotation}</p>
        </details>
        <div className="actions">
          {step > 0 && <button className="text-link" onClick={() => move(step - 1)} disabled={pending}><ChevronLeft size={17}/>Back</button>}
          <button className="primary" onClick={() => move(step + 1)} disabled={pending}>{step === services.length - 1 ? "Review" : "Next"} <ArrowRight size={17}/></button>
        </div>
      </>}
      <p role="status">{message}</p>
    </section>
  </div>;
}
