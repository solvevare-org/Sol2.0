export const SERVICE_ICON_NAMES = [
  "settings",
  "workflow",
  "wrench",
  "arrowsLeftRight",
  "shieldCheck",
  "funnel",
  "lifeBuoy",
  "layers",
  "headset",
  "phoneOutgoing",
  "messagesSquare",
  "messageSquareText",
  "usersRound",
  "chartNoAxesCombined",
  "phoneMissed",
  "calendarCheck",
  "megaphone",
  "chartColumnIncreasing",
  "search",
  "mail",
  "send",
  "star",
  "database",
  "mapPin",
  "code",
  "monitor",
  "shoppingCart",
  "smartphone",
  "plug",
  "layers3",
  "target",
  "contactRound",
  "cloud",
  "server",
  "shield",
  "bot",
  "mousePointerClick",
  "badgeDollarSign",
  "circleAlert",
  "arrowRight",
  "check",
] as const;

export type ServiceIconName = (typeof SERVICE_ICON_NAMES)[number];

export type ServiceVisual = {
  imagePath: string;
  iconName: ServiceIconName;
  featureIcons: readonly ServiceIconName[];
};

export const serviceVisualsByUrl: Record<string, ServiceVisual> = {
  "/gohighlevel/setup/": {
    imagePath: "/images/services/gohighlevel-setup.svg",
    iconName: "settings",
    featureIcons: ["layers", "contactRound", "workflow", "check"],
  },
  "/gohighlevel/workflows/": {
    imagePath: "/images/services/gohighlevel-workflows.svg",
    iconName: "workflow",
    featureIcons: ["workflow", "target", "circleAlert", "check"],
  },
  "/gohighlevel/fix/": {
    imagePath: "/images/services/gohighlevel-fix.svg",
    iconName: "wrench",
    featureIcons: ["circleAlert", "search", "wrench", "check"],
  },
  "/gohighlevel/migration/": {
    imagePath: "/images/services/gohighlevel-migration.svg",
    iconName: "arrowsLeftRight",
    featureIcons: ["database", "arrowsLeftRight", "check", "workflow"],
  },
  "/gohighlevel/a2p-10dlc/": {
    imagePath: "/images/services/gohighlevel-a2p-10dlc.svg",
    iconName: "shieldCheck",
    featureIcons: ["usersRound", "messageSquareText", "shieldCheck", "check"],
  },
  "/gohighlevel/funnels/": {
    imagePath: "/images/services/gohighlevel-funnels.svg",
    iconName: "funnel",
    featureIcons: ["layers", "usersRound", "workflow", "mousePointerClick"],
  },
  "/gohighlevel/support/": {
    imagePath: "/images/services/gohighlevel-support.svg",
    iconName: "lifeBuoy",
    featureIcons: ["lifeBuoy", "settings", "wrench", "check"],
  },
  "/gohighlevel/saas-mode/": {
    imagePath: "/images/services/gohighlevel-saas-mode.svg",
    iconName: "layers",
    featureIcons: ["badgeDollarSign", "layers", "usersRound", "shield"],
  },
  "/ai-agents/receptionist/": {
    imagePath: "/images/services/ai-agents-receptionist.svg",
    iconName: "headset",
    featureIcons: ["headset", "contactRound", "arrowRight", "calendarCheck", "circleAlert", "check"],
  },
  "/ai-agents/caller/": {
    imagePath: "/images/services/ai-agents-caller.svg",
    iconName: "phoneOutgoing",
    featureIcons: ["target", "messagesSquare", "database", "usersRound"],
  },
  "/ai-agents/chatbot/": {
    imagePath: "/images/services/ai-agents-chatbot.svg",
    iconName: "messagesSquare",
    featureIcons: ["messagesSquare", "messageSquareText", "contactRound", "usersRound"],
  },
  "/ai-agents/sms-whatsapp/": {
    imagePath: "/images/services/ai-agents-sms-whatsapp.svg",
    iconName: "messageSquareText",
    featureIcons: ["messageSquareText", "messagesSquare", "workflow", "shieldCheck"],
  },
  "/ai-agents/workflows/": {
    imagePath: "/images/services/ai-agents-workflows.svg",
    iconName: "workflow",
    featureIcons: ["workflow", "settings", "check", "circleAlert"],
  },
  "/ai-agents/lead-follow-up/": {
    imagePath: "/images/services/ai-agents-lead-follow-up.svg",
    iconName: "usersRound",
    featureIcons: ["usersRound", "target", "check", "chartNoAxesCombined"],
  },
  "/ai-agents/reports/": {
    imagePath: "/images/services/ai-agents-reports.svg",
    iconName: "chartNoAxesCombined",
    featureIcons: ["chartColumnIncreasing", "database", "chartNoAxesCombined", "circleAlert"],
  },
  "/ai-agents/missed-call-text-back/": {
    imagePath: "/images/services/ai-agents-missed-call-text-back.svg",
    iconName: "phoneMissed",
    featureIcons: ["phoneMissed", "messageSquareText", "usersRound", "shieldCheck"],
  },
  "/ai-agents/appointment-booking/": {
    imagePath: "/images/services/ai-agents-appointment-booking.svg",
    iconName: "calendarCheck",
    featureIcons: ["calendarCheck", "check", "contactRound", "arrowsLeftRight"],
  },
  "/marketing/meta-ads/": {
    imagePath: "/images/services/marketing-meta-ads.svg",
    iconName: "megaphone",
    featureIcons: ["target", "chartNoAxesCombined", "megaphone", "search"],
  },
  "/marketing/meta-tracking/": {
    imagePath: "/images/services/marketing-meta-tracking.svg",
    iconName: "chartColumnIncreasing",
    featureIcons: ["search", "chartColumnIncreasing", "plug", "check"],
  },
  "/marketing/google-ads/": {
    imagePath: "/images/services/marketing-google-ads.svg",
    iconName: "mousePointerClick",
    featureIcons: ["search", "megaphone", "layers", "chartNoAxesCombined"],
  },
  "/marketing/seo/": {
    imagePath: "/images/services/marketing-seo.svg",
    iconName: "search",
    featureIcons: ["search", "layers", "monitor", "chartNoAxesCombined"],
  },
  "/marketing/email/": {
    imagePath: "/images/services/marketing-email.svg",
    iconName: "mail",
    featureIcons: ["usersRound", "mail", "shieldCheck", "send"],
  },
  "/marketing/sms/": {
    imagePath: "/images/services/marketing-sms.svg",
    iconName: "messageSquareText",
    featureIcons: ["usersRound", "messageSquareText", "shieldCheck", "messagesSquare"],
  },
  "/marketing/reviews/": {
    imagePath: "/images/services/marketing-reviews.svg",
    iconName: "star",
    featureIcons: ["workflow", "messageSquareText", "usersRound", "arrowRight"],
  },
  "/marketing/cold-email/": {
    imagePath: "/images/services/marketing-cold-email.svg",
    iconName: "mail",
    featureIcons: ["target", "mail", "send", "messagesSquare"],
  },
  "/marketing/database-reactivation/": {
    imagePath: "/images/services/marketing-database-reactivation.svg",
    iconName: "database",
    featureIcons: ["database", "funnel", "send", "usersRound"],
  },
  "/marketing/google-business-profile/": {
    imagePath: "/images/services/marketing-google-business-profile.svg",
    iconName: "mapPin",
    featureIcons: ["mapPin", "search", "check", "workflow"],
  },
  "/software/custom-crm/": {
    imagePath: "/images/services/software-custom-crm.svg",
    iconName: "usersRound",
    featureIcons: ["database", "usersRound", "workflow", "shield"],
  },
  "/software/custom-software/": {
    imagePath: "/images/services/software-custom-software.svg",
    iconName: "code",
    featureIcons: ["target", "code", "database", "check"],
  },
  "/software/website/": {
    imagePath: "/images/services/software-website.svg",
    iconName: "monitor",
    featureIcons: ["layers", "monitor", "mousePointerClick", "check"],
  },
  "/software/online-store/": {
    imagePath: "/images/services/software-online-store.svg",
    iconName: "shoppingCart",
    featureIcons: ["shoppingCart", "database", "workflow", "check"],
  },
  "/software/mobile-app/": {
    imagePath: "/images/services/software-mobile-app.svg",
    iconName: "smartphone",
    featureIcons: ["usersRound", "smartphone", "shield", "database"],
  },
  "/software/integrations/": {
    imagePath: "/images/services/software-integrations.svg",
    iconName: "plug",
    featureIcons: ["workflow", "arrowsLeftRight", "plug", "circleAlert"],
  },
  "/software/white-label/": {
    imagePath: "/images/services/software-white-label.svg",
    iconName: "layers3",
    featureIcons: ["badgeDollarSign", "layers", "shield", "arrowRight"],
  },
  "/go-to-market/market-research/": {
    imagePath: "/images/services/go-to-market-market-research.svg",
    iconName: "chartNoAxesCombined",
    featureIcons: ["target", "search", "chartNoAxesCombined", "circleAlert"],
  },
  "/go-to-market/offer-pricing/": {
    imagePath: "/images/services/go-to-market-offer-pricing.svg",
    iconName: "badgeDollarSign",
    featureIcons: ["usersRound", "settings", "badgeDollarSign", "check"],
  },
  "/go-to-market/sales-plan/": {
    imagePath: "/images/services/go-to-market-sales-plan.svg",
    iconName: "target",
    featureIcons: ["target", "workflow", "chartColumnIncreasing", "check"],
  },
  "/go-to-market/lead-lists/": {
    imagePath: "/images/services/go-to-market-lead-lists.svg",
    iconName: "contactRound",
    featureIcons: ["target", "contactRound", "database", "shieldCheck"],
  },
  "/cloud/aws/": {
    imagePath: "/images/services/cloud-aws.svg",
    iconName: "cloud",
    featureIcons: ["cloud", "server", "shieldCheck", "check"],
  },
  "/cloud/hosting/": {
    imagePath: "/images/services/cloud-hosting.svg",
    iconName: "server",
    featureIcons: ["server", "shield", "check", "lifeBuoy"],
  },
  "/cloud/migration/": {
    imagePath: "/images/services/cloud-migration.svg",
    iconName: "arrowsLeftRight",
    featureIcons: ["server", "arrowsLeftRight", "database", "check"],
  },
  "/cloud/backups-security/": {
    imagePath: "/images/services/cloud-backups-security.svg",
    iconName: "shield",
    featureIcons: ["database", "shield", "arrowsLeftRight", "check"],
  },
};

export function getServiceVisual(url: string): ServiceVisual {
  const visual = serviceVisualsByUrl[url];
  if (!visual) {
    throw new Error(`Missing service visual mapping for ${url}.`);
  }
  return visual;
}

export function getFeatureIconName(url: string, index: number): ServiceIconName {
  const iconName = getServiceVisual(url).featureIcons[index];
  if (!iconName) {
    throw new Error(`Missing feature icon mapping for ${url} at index ${index}.`);
  }
  return iconName;
}
