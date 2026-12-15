import type { ReactNode } from "react";
import {
  getFeatureIconName,
  getServiceVisual,
  type ServiceIconName,
} from "@/content/services/visuals";

type IconName = ServiceIconName;

const iconShapes: Record<IconName, ReactNode> = {
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.6 2.77-.08-.02a1.7 1.7 0 0 0-1.75.68l-.04.07h-3.2l-.03-.08a1.7 1.7 0 0 0-1.42-1.2 1.7 1.7 0 0 0-1.33.53l-.06.06-2.77-1.6.02-.08a1.7 1.7 0 0 0-.68-1.75l-.07-.04v-3.2l.08-.03a1.7 1.7 0 0 0 1.2-1.42 1.7 1.7 0 0 0-.53-1.33l-.06-.06 1.6-2.77.08.02a1.7 1.7 0 0 0 1.75-.68l.04-.07h3.2l.03.08a1.7 1.7 0 0 0 1.42 1.2 1.7 1.7 0 0 0 1.33-.53l.06-.06 2.77 1.6-.02.08a1.7 1.7 0 0 0 .68 1.75l.07.04v3.2l-.08.03a1.7 1.7 0 0 0-1.01.88Z" />
    </>
  ),
  workflow: (
    <>
      <rect x="3" y="3" width="6" height="6" rx="1.5" />
      <rect x="15" y="15" width="6" height="6" rx="1.5" />
      <rect x="15" y="3" width="6" height="6" rx="1.5" />
      <path d="M9 6h3a3 3 0 0 1 3 3v6M6 9v3a3 3 0 0 0 3 3h6" />
    </>
  ),
  wrench: (
    <>
      <path d="M14.7 6.3a5 5 0 0 0-6.4 6.4L3 18l3 3 5.3-5.3a5 5 0 0 0 6.4-6.4L14 13l-3-3 3.7-3.7Z" />
    </>
  ),
  arrowsLeftRight: (
    <>
      <path d="M17 3l4 4-4 4" />
      <path d="M3 7h18M7 21l-4-4 4-4" />
      <path d="M21 17H3" />
    </>
  ),
  shieldCheck: (
    <>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  funnel: (
    <>
      <path d="M4 5h16l-6.5 7.5v5L10.5 20v-7.5L4 5Z" />
    </>
  ),
  lifeBuoy: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3" />
      <path d="m5.6 5.6 4.3 4.3m4.2 4.2 4.3 4.3m0-12.8-4.3 4.3m-4.2 4.2-4.3 4.3" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
    </>
  ),
  headset: (
    <>
      <path d="M3 13v-1a9 9 0 0 1 18 0v1" />
      <path d="M5 13h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3v-2a2 2 0 0 1 2-2Zm14 0h-2a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h1a3 3 0 0 0 3-3v-2a2 2 0 0 0-2-2Z" />
    </>
  ),
  phoneOutgoing: (
    <>
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.4 2.8a2 2 0 0 1-.6 1.7L7.5 9.6a16 16 0 0 0 6 6l1.4-1.4a2 2 0 0 1 1.7-.6l2.8.4a2 2 0 0 1 1.6 2.9Z" />
      <path d="M15 3h6v6m0-6-7 7" />
    </>
  ),
  messagesSquare: (
    <>
      <path d="M21 11.5a7.5 7.5 0 0 1-8 7.5 8.7 8.7 0 0 1-3.2-.6L5 20l1.4-3.5A7.2 7.2 0 0 1 5 12.5 7.5 7.5 0 0 1 13 5a7.5 7.5 0 0 1 8 6.5Z" />
      <path d="M5 9.5A7 7 0 0 0 3 15l-1 3 3.5-1" />
      <path d="M9 11h8m-8 4h5" />
    </>
  ),
  messageSquareText: (
    <>
      <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
      <path d="M8 10h8m-8 4h5" />
    </>
  ),
  usersRound: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="10" cy="7" r="4" />
      <path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
    </>
  ),
  chartNoAxesCombined: (
    <>
      <path d="M3 3v18h18" />
      <path d="m19 9-5 5-4-4-5 5m10-9h4v4" />
    </>
  ),
  phoneMissed: (
    <>
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.4 2.8a2 2 0 0 1-.6 1.7L7.5 9.6a16 16 0 0 0 6 6l1.4-1.4a2 2 0 0 1 1.7-.6l2.8.4a2 2 0 0 1 1.6 2.9Z" />
      <path d="m15 4 6 6m0-6-6 6" />
    </>
  ),
  calendarCheck: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 11h18m-13 5 2 2 4-4" />
    </>
  ),
  megaphone: (
    <>
      <path d="m3 11 18-5v12L3 13v-2Z" />
      <path d="M11.6 15.4 13 21l-4-1-2-7m14-7v14" />
    </>
  ),
  chartColumnIncreasing: (
    <>
      <path d="M3 3v18h18" />
      <rect x="7" y="12" width="3" height="6" rx="1" />
      <rect x="13" y="8" width="3" height="10" rx="1" />
      <rect x="19" y="4" width="2" height="14" rx="1" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </>
  ),
  send: (
    <>
      <path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13" />
    </>
  ),
  star: (
    <>
      <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />
    </>
  ),
  database: (
    <>
      <ellipse cx="12" cy="5" rx="8" ry="3" />
      <path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
    </>
  ),
  mapPin: (
    <>
      <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  code: (
    <>
      <path d="m8 17-5-5 5-5m8 10 5-5-5-5m-2-7-4 20" />
    </>
  ),
  monitor: (
    <>
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M8 21h8m-4-4v4" />
    </>
  ),
  shoppingCart: (
    <>
      <path d="M3 3h2l2.4 12.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L22 8H6" />
      <circle cx="10" cy="21" r="1" />
      <circle cx="18" cy="21" r="1" />
    </>
  ),
  smartphone: (
    <>
      <rect x="6" y="2" width="12" height="20" rx="2" />
      <path d="M11 18h2" />
    </>
  ),
  plug: (
    <>
      <path d="M12 22v-5m-5-8V3m10 6V3M5 9h14v2a7 7 0 0 1-14 0V9Z" />
    </>
  ),
  layers3: (
    <>
      <path d="m12 2 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5m-18 5 9 5 9-5" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  contactRound: (
    <>
      <circle cx="10" cy="8" r="4" />
      <path d="M3 21a7 7 0 0 1 14 0m3-11v6m-3-3h6" />
    </>
  ),
  cloud: (
    <>
      <path d="M20 16.2A4.8 4.8 0 0 0 18 7h-1.3A7 7 0 1 0 5 17h13a4 4 0 0 0 2-0.8Z" />
    </>
  ),
  server: (
    <>
      <rect x="3" y="3" width="18" height="8" rx="2" />
      <rect x="3" y="13" width="18" height="8" rx="2" />
      <path d="M7 7h.01M7 17h.01M11 7h6m-6 10h6" />
    </>
  ),
  shield: (
    <>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
    </>
  ),
  bot: (
    <>
      <rect x="4" y="7" width="16" height="13" rx="3" />
      <path d="M12 3v4m-5 5h.01M17 12h.01M8 16h8" />
      <path d="M2 12h2m16 0h2" />
    </>
  ),
  mousePointerClick: (
    <>
      <path d="m5 3 14 9-7 1-3 7L5 3Z" />
      <path d="m13 13 5 6m1-8 3-1m-4-3 1-3m-6 3V4" />
    </>
  ),
  badgeDollarSign: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" />
      <path d="M15 8.5c-.6-.7-1.5-1-2.7-1-1.3 0-2.3.7-2.3 1.7s.7 1.5 2.3 1.8 2.7.8 2.7 2-.9 2-2.6 2-2.6-.5-3.2-1.2M12 6v12" />
    </>
  ),
  circleAlert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4m0 4h.01" />
    </>
  ),
  arrowRight: (
    <>
      <path d="M5 12h14m-7-7 7 7-7 7" />
    </>
  ),
  check: (
    <>
      <path d="m5 12 4 4L19 6" />
    </>
  ),
};

export function getServiceIconName(url: string): IconName {
  return getServiceVisual(url).iconName;
}

export { getFeatureIconName };

export function getServiceImagePath(url: string): string {
  return getServiceVisual(url).imagePath;
}

export function ServiceIcon({
  name,
  size = 20,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      data-service-icon={name}
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
    >
      {iconShapes[name]}
    </svg>
  );
}

export function getGroupIconName(group: string): IconName {
  const groupIcons: Record<string, IconName> = {
    gohighlevel: "settings",
    "ai-agents": "bot",
    marketing: "megaphone",
    software: "monitor",
    "go-to-market": "target",
    cloud: "cloud",
  };
  const iconName = groupIcons[group];
  if (!iconName) {
    throw new Error(`Missing service category icon mapping for ${group}.`);
  }
  return iconName;
}
