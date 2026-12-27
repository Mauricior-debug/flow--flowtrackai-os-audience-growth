"use client";

import { useState } from "react";

export function ContactForm({ email }: { email?: string }) {
  const [message, setMessage] = useState("");
  return <form className="form" onChange={() => setMessage("")} onSubmit={async e => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const subject = `LaunchPerks: ${data.get("topic")}`;
    const body = `${data.get("details")}\n${data.get("url")}`;
    if (email) {
      location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setMessage("Send the draft in your email app. Nothing was submitted here.");
    } else {
      try {
        await navigator.clipboard.writeText(`${subject}\n\n${body}`);
        setMessage("Draft copied. Nothing was sent.");
      } catch { setMessage("Clipboard unavailable. Select and copy your text manually."); }
    }
  }}>
    <label>Topic<select className="field" name="topic">
      <option>Correct a listing</option><option>Suggest a perk</option><option>Other question</option>
    </select></label>
    <label>Official link (optional)<input name="url" type="url" className="field" placeholder="https://" maxLength={400}/></label>
    <label>Details<textarea name="details" required minLength={10} maxLength={1000} rows={5} className="field"/></label>
    <p>{email ? `This opens a draft addressed to ${email}.` : "A contact address isn’t available yet. You can copy a draft to keep for later."}</p>
    <button className="primary">{email ? "Open email draft" : "Copy draft"}</button>
    <p role="status">{message}</p>
  </form>;
}
