"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ServiceIcon, getGroupIconName } from "@/components/ServiceIcon";

const categories = [
  { slug: "gohighlevel", name: "GoHighLevel" },
  { slug: "ai-agents", name: "AI Agents" },
  { slug: "marketing", name: "Marketing" },
  { slug: "software", name: "Software" },
  { slug: "go-to-market", name: "Go-to-Market" },
  { slug: "cloud", name: "Cloud" },
];

export function ServicesCategoryNav() {
  const [activeCategory, setActiveCategory] = useState(categories[0].slug);

  useEffect(() => {
    const sections = categories
      .map(({ slug }) => document.getElementById(slug))
      .filter((section): section is HTMLElement => section !== null);
    if (!("IntersectionObserver" in window) || !sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSections = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const activeSection = visibleSections[0];
        if (activeSection) setActiveCategory(activeSection.target.id);
      },
      { rootMargin: "-28% 0px -62% 0px", threshold: 0 },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <nav
      aria-label="Service categories"
      className="sticky top-[76px] z-30 border-y border-black/[0.06] bg-[#f5f4f0]/90 px-4 backdrop-blur-xl md:px-6"
    >
      <div className="site-container flex gap-2 overflow-x-auto py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {categories.map(({ slug, name }) => (
          <Link
            key={slug}
            href={`#${slug}`}
            aria-current={activeCategory === slug ? "location" : undefined}
            onClick={() => setActiveCategory(slug)}
            className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border px-3 text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black md:px-4 ${
              activeCategory === slug
                ? "border-black/15 bg-white/80 text-black"
                : "border-transparent text-black/50 hover:border-black/10 hover:bg-white/50 hover:text-black"
            }`}
          >
            <ServiceIcon name={getGroupIconName(slug)} size={16} />
            {name}
          </Link>
        ))}
      </div>
    </nav>
  );
}
