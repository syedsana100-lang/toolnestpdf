import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";
import SocialIcon from "@/components/SocialIcon";
import { CONTACT_EMAIL, social } from "@/lib/data";

export const metadata: Metadata = {
  title: "Contact",
  description: "Questions, feedback or a tool request? Send us a message.",
  alternates: { canonical: "/contact" },
};

export default function Page() {
  return (
    <section className="w" style={{ paddingTop: 8 }}>
      <div className="ct">
        <div className="ct-info">
          <span className="tag">We read every message</span>
          <h1>Contact us</h1>
          <p>Questions, feedback or a tool request? Send us a message and we will reply soon.</p>
          <ul>
            <li><b>Email</b><a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></li>
            <li><b>Reply time</b>Within 1 to 2 working days</li>
          </ul>
          <div className="soc">
            {social.map((s) => (
              <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.name} title={s.name}><SocialIcon name={s.name} /></a>
            ))}
          </div>
        </div>
        <div className="ct-form"><ContactForm /></div>
      </div>
    </section>
  );
}
