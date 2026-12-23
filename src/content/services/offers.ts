type Package = {
  name: string;
  amount: number;
  priceType: "fixed" | "starting";
  billing: "one-time" | "monthly" | "annually";
  inclusions: readonly [string, ...string[]];
  exclusions?: string;
  addOns?: string;
};

export type ServiceOffer =
  | { mode: "quote" }
  | { mode: "package"; package: Package }
  | { mode: "packages"; packages: readonly [Package, Package, ...Package[]] };

// Add only approved public offers, keyed by the base service URL.
const approvedOffers: Partial<Record<string, ServiceOffer>> = {};

export function getServiceOffer(serviceUrl: string): ServiceOffer {
  return approvedOffers[serviceUrl] ?? { mode: "quote" };
}
