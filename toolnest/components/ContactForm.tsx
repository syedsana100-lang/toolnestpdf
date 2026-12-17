"use client";
import { useState } from "react";
import { CONTACT_EMAIL } from "@/lib/data";

export default function ContactForm() {
  const [sent, setSent] = useState(false);
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? ""), email = String(f.get("email") ?? ""), msg = String(f.get("message") ?? "");
    const subject = encodeURIComponent(`ToolNest message from ${name}`);
    const body = encodeURIComponent(`${msg}\n\nFrom: ${name} (${email})`);
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
    setSent(true);
  };
  if (sent)
    return (
      <div className="res" role="status">
        <b style={{ fontSize: 20 }}>Almost done!</b>
        <p style={{ margin: "8px 0 14px", fontWeight: 500 }}>Your email app should open with your message. Press send there. If nothing opens, write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
        <button className="btn" onClick={() => setSent(false)}>Write another message</button>
      </div>
    );
  return (
    <form onSubmit={submit}>
      <h2>Send us a message</h2>
      <div className="cf-row">
        <div><label className="f" htmlFor="cn">Name</label><input className="in sm" id="cn" name="name" required autoComplete="name" /></div>
        <div><label className="f" htmlFor="ce">Email</label><input className="in sm" id="ce" name="email" type="email" required autoComplete="email" /></div>
      </div>
      <label className="f" htmlFor="cm">Message</label>
      <textarea className="in sm" id="cm" name="message" rows={4} required />
      <button className="btn">Send message</button>
    </form>
  );
}
