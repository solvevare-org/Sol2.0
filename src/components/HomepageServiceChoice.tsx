import Link from "next/link";
import type { ServiceCatalogItem } from "@/content/services/catalog";
import { InquiryButton } from "@/components/InquiryButton";

export function HomepageServiceChoice({ service }: { service: ServiceCatalogItem }) {
  return (
    <div className="home-service-choice">
      <InquiryButton
        className="home-service-choice-button"
        message={`I’m interested in – ${service.name}`}
        aria-label={`Ask about ${service.name}`}
      >
        {service.name}
      </InquiryButton>
      <Link
        href={service.url}
        className="home-service-choice-link"
        aria-label={`Explore service: ${service.name}`}
        title={`View ${service.name} details`}
      >
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M5.5 14.5 14.25 5.75M6.5 5.75h7.75V13.5" />
        </svg>
      </Link>
    </div>
  );
}
