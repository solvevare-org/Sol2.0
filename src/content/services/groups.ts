export const serviceGroups = [
  { slug: "gohighlevel", name: "GoHighLevel" },
  { slug: "marketing", name: "Marketing" },
  { slug: "go-to-market", name: "Go-to-Market" },
  { slug: "ai-agents", name: "AI Agents" },
  { slug: "software", name: "Software" },
  { slug: "cloud", name: "Cloud" },
] as const;

export type ServiceGroup = (typeof serviceGroups)[number]["slug"];
