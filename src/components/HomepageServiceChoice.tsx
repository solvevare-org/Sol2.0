"use client";

import Link from "next/link";
import type { ServiceCatalogItem } from "@/content/services/catalog";

export function HomepageServiceChoice({ service }: { service: ServiceCatalogItem }) {
  const askAboutService = () => {
    window.dispatchEvent(
      new CustomEvent("solvevare-chat-open", {
        detail: `I’m interested in: ${service.name}`,
      }),
    );
  };

  return (
    <div className="home-service-choice">
      <button
        type="button"
        className="home-service-choice-button"
        onClick={askAboutService}
        aria-label={`Ask Solvevare about ${service.name}`}
      >
        {service.name}
      </button>
      <Link
        href={service.url}
        className="home-service-choice-link"
        aria-label={`View ${service.name} details`}
        title={`View ${service.name} details`}
      >
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M5.5 14.5 14.25 5.75M6.5 5.75h7.75V13.5" />
        </svg>
      </Link>
    </div>
  );
}
