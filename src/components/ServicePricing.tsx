import { InquiryButton } from "@/components/InquiryButton";
import type { ServiceOffer } from "@/content/services/offers";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function ServicePricing({ offer, subject }: { offer: ServiceOffer; subject: string }) {
  const quoteMessage = `I’d like a quote for ${subject}.`;

  return (
    <section id="pricing" className="section-space section-rule scroll-mt-28">
      <div className="site-container">
        <h2 className="editorial-heading text-[clamp(34px,5vw,56px)]">
          {offer.mode === "quote" ? "Get a quote" : "Pricing"}
        </h2>
        {offer.mode === "quote" ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/10 bg-white p-5 md:p-7">
            <p className="max-w-xl text-[#3a3a3c]">
              Share your requirements and current setup. We’ll review the scope with you before providing a quote.
            </p>
            <InquiryButton className="primary-button" message={quoteMessage}>Get a quote</InquiryButton>
          </div>
        ) : (
          <>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {(offer.mode === "package" ? [offer.package] : offer.packages).map((item) => (
                <div key={item.name} className="rounded-2xl border border-black/10 bg-white p-5 md:p-7">
                  <h3 className="text-xl font-medium">{item.name}</h3>
                  <p className="mt-3 text-2xl font-medium">
                    {item.priceType === "starting" && "Starting at "}
                    {currency.format(item.amount)}
                    <span className="ml-2 text-sm font-normal text-[#515157]">{item.billing}</span>
                  </p>
                  <ul className="mt-4 list-disc space-y-1 pl-5 text-[#3a3a3c]">
                    {item.inclusions.map((inclusion) => <li key={inclusion}>{inclusion}</li>)}
                  </ul>
                  {item.exclusions && <p className="mt-4 text-sm text-[#515157]">{item.exclusions}</p>}
                  {item.addOns && <p className="mt-2 text-sm text-[#515157]">{item.addOns}</p>}
                  <InquiryButton
                    className="primary-button mt-5"
                    message={`I’m interested in the ${item.name} package for ${subject}.`}
                  >
                    Discuss this package
                  </InquiryButton>
                </div>
              ))}
            </div>
            <InquiryButton className="secondary-button mt-5" message={quoteMessage}>Get a custom quote</InquiryButton>
          </>
        )}
      </div>
    </section>
  );
}
