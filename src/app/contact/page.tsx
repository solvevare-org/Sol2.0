import type { Metadata } from "next";
import { RevealText } from "@/components/RevealText";

export const metadata: Metadata = {
  title: "Contact Solvevare",
  description: "Contact Solvevare to discuss GoHighLevel, AI, marketing, software, sales, or cloud support and the right next step.",
  alternates: { canonical: "/contact/" },
  openGraph: {
    title: "Contact Solvevare",
    description: "Describe the problem and ask Solvevare about GoHighLevel, AI, marketing, software, sales, or cloud support.",
    type: "website",
    url: "https://solvevare.com/contact/",
    siteName: "Solvevare",
  },
  twitter: {
    card: "summary",
    title: "Contact Solvevare",
    description: "Ask Solvevare about your business systems and the right next step.",
  },
};

export default function ContactPage() {
  return (
    <article>
      <section className="section-space">
        <div className="site-container grid gap-10 lg:grid-cols-[1fr_.55fr]">
          <div>
            <p className="eyebrow">Talk to Solvevare</p>
            <RevealText
              as="h1"
              className="editorial-heading mt-7 max-w-3xl text-[clamp(52px,7vw,88px)]"
            >
              Tell us what is getting in the way.
            </RevealText>
            <p className="mt-6 max-w-xl text-lg text-[#555555]">
              Use the chat below to describe the problem, your business, and the best way to reach you.
            </p>
          </div>
          <aside className="agentic-bento p-6 sm:p-8">
            <p className="text-sm text-[#6e6e73]">Phone</p>
            <a className="mt-2 block text-xl font-medium" href="tel:+16615484013">(661) 548-4013</a>
            <p className="mt-8 text-sm text-[#6e6e73]">Email</p>
            <a className="mt-2 block text-xl font-medium" href="mailto:info@solvevare.com">info@solvevare.com</a>
            <a className="secondary-button mt-8 w-full" href="https://calendly.com/solvevare">
              Book a 20-minute call
            </a>
          </aside>
        </div>
      </section>
    </article>
  );
}
