import { ContactForm } from "@/components/contact";
import { z } from "zod";

export const metadata = { title: "Contact", description: "Suggest a founder perk or flag a change to pricing or eligibility for Flowtrackai OS." };
export const dynamic = "force-dynamic";

export default function Contact() {
  const email = z.email().safeParse(process.env.CONTACT_EMAIL);
  return <div className="wrap page split">
    <section className="intro">
      <div className="eyebrow">Contact Flowtrackai OS</div>
      <h1>Spotted a <em>change?</em></h1>
      <p>Suggest a free tool, send a startup program our way, or flag an outdated limit. Include the official link so we can check the details.</p>
    </section>
    <ContactForm email={email.data}/>
  </div>;
}
