import Link from "next/link";
import type { ServiceCatalogItem } from "@/content/services/catalog";
import { InquiryButton } from "@/components/InquiryButton";

export function HomepageServiceChoice({ service }: { service: ServiceCatalogItem }) {
  return (
    <div className="home-service-choice">
      <Link
        href={service.url}
        className="home-service-choice-button"
        aria-label={`View ${service.name} details`}
      >
        {service.name}
      </Link>
      <InquiryButton
        className="home-service-choice-link"
        message={`I’m interested in – ${service.name}`}
        aria-label={`Ask about ${service.name}`}
        title={`Chat about ${service.name}`}
      >
        <svg
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className="home-service-choice-chat-icon"
        >
          <path
            d="M32 8C17.64 8 6 17.18 6 28.68c0 6.3 3.5 11.94 9.05 15.78L14 53l10.2-6.16A29.58 29.58 0 0 0 32 49.36c14.36 0 26-9.18 26-20.68S46.36 8 32 8Z"
            fill="#fff"
          />
          <circle cx="21" cy="29" r="3" fill="#111" />
          <circle cx="32" cy="29" r="3" fill="#111" />
          <circle cx="43" cy="29" r="3" fill="#111" />
        </svg>
      </InquiryButton>
    </div>
  );
}
