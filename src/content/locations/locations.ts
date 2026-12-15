export type LocationCity = {
  slug: string;
  name: string;
  status: "live" | "draft";
  proofClient: string | null;
};

export type LocationState = {
  slug: string;
  name: string;
  abbr: string;
  status: "live" | "draft";
  cities: LocationCity[];
};

const seedMetros: Record<string, [string, string, string]> = {
  texas: ["Houston", "Dallas–Fort Worth", "San Antonio"],
  florida: ["Miami", "Tampa", "Orlando"],
  california: ["Los Angeles", "San Diego", "San Francisco"],
  arizona: ["Phoenix", "Tucson", "Mesa"],
  georgia: ["Atlanta", "Augusta", "Savannah"],
  "north-carolina": ["Charlotte", "Raleigh", "Greensboro"],
  tennessee: ["Nashville", "Memphis", "Knoxville"],
  nevada: ["Las Vegas", "Reno", "Henderson"],
  "new-york": ["New York City", "Buffalo", "Rochester"],
  illinois: ["Chicago", "Aurora", "Naperville"],
};

const seedStates: Array<{
  slug: string;
  name: string;
  abbr: string;
  status: "live" | "draft";
  cityNames: [string, string, string];
}> = [
  { slug: "texas", name: "Texas", abbr: "TX", status: "draft", cityNames: seedMetros.texas },
  { slug: "florida", name: "Florida", abbr: "FL", status: "draft", cityNames: seedMetros.florida },
  { slug: "california", name: "California", abbr: "CA", status: "draft", cityNames: seedMetros.california },
  { slug: "arizona", name: "Arizona", abbr: "AZ", status: "draft", cityNames: seedMetros.arizona },
  { slug: "georgia", name: "Georgia", abbr: "GA", status: "draft", cityNames: seedMetros.georgia },
  { slug: "north-carolina", name: "North Carolina", abbr: "NC", status: "draft", cityNames: seedMetros["north-carolina"] },
  { slug: "tennessee", name: "Tennessee", abbr: "TN", status: "draft", cityNames: seedMetros.tennessee },
  { slug: "nevada", name: "Nevada", abbr: "NV", status: "draft", cityNames: seedMetros.nevada },
  { slug: "new-york", name: "New York", abbr: "NY", status: "draft", cityNames: seedMetros["new-york"] },
  { slug: "illinois", name: "Illinois", abbr: "IL", status: "draft", cityNames: seedMetros.illinois },
];

function citySlug(name: string) {
  return name
    .toLowerCase()
    .replaceAll("–", "-")
    .replaceAll(" ", "-");
}

export const locationStates: LocationState[] = seedStates.map((state) => ({
  slug: state.slug,
  name: state.name,
  abbr: state.abbr,
  status: state.status,
  cities: state.cityNames.map((name) => ({
    slug: citySlug(name),
    name,
    status: "draft",
    proofClient: null,
  })),
}));
