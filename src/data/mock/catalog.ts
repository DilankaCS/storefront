import type { Category, Product } from "../types";

/**
 * MOCK DATA — replaced by the AH API later (see docs/HANDOFF.md, seam 3).
 * Images are random placeholders from picsum.photos (seeded by slug), not real product photos.
 */

type ActivityInput = Omit<Product, "id" | "type" | "image" | "price" | "availability" | "freeCancellation"> & {
  /** Defaults to "activity". */
  type?: Product["type"];
  price: number;
  basis?: Product["price"]["basis"];
  freeCancellation?: boolean;
  availability?: Product["availability"];
};

const activity =
  (currency: string) =>
  (input: ActivityInput): Product => {
    const { price, basis = "person", freeCancellation = true, availability = "available", type = "activity", ...rest } = input;
    return {
      ...rest,
      id: input.slug,
      type,
      image: { src: `https://picsum.photos/seed/${input.slug}/800/600`, alt: input.title },
      price: { amount: price, currency, basis, isFromPrice: true },
      freeCancellation,
      availability,
    };
  };

/* ---------------------------------------------------------------- FarOut (Arctic, NOK) */

const fo = activity("NOK");
const TROMSO = { name: "Tromsø", region: "Troms", country: "Norway", lat: 69.6496, lng: 18.956 };

const farout: { categories: Category[]; products: Product[] } = {
  categories: [
    { id: "northern-lights", label: "Northern Lights" },
    { id: "wildlife", label: "Wildlife & whales" },
    { id: "winter", label: "Winter adventures" },
    { id: "culture", label: "Sámi & Arctic culture" },
    { id: "boat", label: "Fjord & boat trips" },
  ],
  products: [
    fo({ slug: "northern-lights-chase-tromso", title: "Northern Lights Chase by Minibus", shortDescription: "Follow the forecast with expert guides who drive to wherever the skies are clearest — hot drinks and photos included.", location: TROMSO, categoryIds: ["northern-lights"], durationMinutes: 420, price: 1690, rating: { average: 4.8, count: 1240 }, availability: "limited" }),
    fo({ slug: "whale-safari-skjervoy", title: "Whale Safari from Skjervøy", shortDescription: "Spot orcas and humpback whales feeding in the Arctic fjords on a comfortable heated boat.", location: { name: "Skjervøy", region: "Troms", country: "Norway", lat: 70.0333, lng: 20.9667 }, categoryIds: ["wildlife", "boat"], durationMinutes: 480, price: 2390, rating: { average: 4.7, count: 860 } }),
    fo({ slug: "self-drive-husky-sledding", title: "Self-drive Husky Sledding", shortDescription: "Drive your own team of huskies through snowy valleys after a hands-on introduction from the mushers.", location: TROMSO, categoryIds: ["winter"], durationMinutes: 240, price: 2590, rating: { average: 4.9, count: 2100 }, availability: "limited" }),
    fo({ slug: "sami-reindeer-lavvu-dinner", title: "Sámi Reindeer Feeding & Lavvu Dinner", shortDescription: "Meet reindeer herders, feed the herd and share a traditional meal and stories by the fire.", location: TROMSO, categoryIds: ["culture"], durationMinutes: 210, price: 1890, rating: { average: 4.8, count: 540 } }),
    fo({ slug: "snowmobile-lyngen-alps", title: "Snowmobile Safari in the Lyngen Alps", shortDescription: "Ride through dramatic mountain scenery on a guided snowmobile route suitable for beginners.", location: { name: "Lyngen", region: "Troms", country: "Norway", lat: 69.5764, lng: 20.2156 }, categoryIds: ["winter"], durationMinutes: 360, price: 2990, rating: { average: 4.6, count: 310 } }),
    fo({ slug: "arctic-fjord-cruise-lunch", title: "Arctic Fjord Cruise with Lunch", shortDescription: "A calm cruise through snow-capped fjords with a warm fish soup lunch on board.", location: TROMSO, categoryIds: ["boat"], durationMinutes: 300, price: 1490, rating: { average: 4.5, count: 420 } }),
    fo({ slug: "aurora-sky-station-abisko", title: "Aurora Sky Station Evening", shortDescription: "Take the chairlift up Mount Nuolja to one of the best aurora viewing spots in the world.", location: { name: "Abisko", region: "Norrbotten", country: "Sweden", lat: 68.3495, lng: 18.8312 }, categoryIds: ["northern-lights"], durationMinutes: 240, price: 1290, rating: { average: 4.6, count: 780 } }),
    fo({ slug: "icehotel-guided-tour", title: "Icehotel Guided Tour", shortDescription: "Explore the art suites and ice bar of the world-famous Icehotel with a local guide.", location: { name: "Jukkasjärvi", region: "Norrbotten", country: "Sweden", lat: 67.8497, lng: 20.5947 }, categoryIds: ["culture"], durationMinutes: 90, price: 650, rating: { average: 4.4, count: 390 } }),
    fo({ slug: "polar-night-snowshoe-hike", title: "Snowshoe Hike in the Polar Night", shortDescription: "An easy guided walk through quiet forest in the blue light of the polar night.", location: { name: "Alta", region: "Finnmark", country: "Norway", lat: 69.9689, lng: 23.2716 }, categoryIds: ["winter"], durationMinutes: 150, price: 990, rating: { average: 4.5, count: 150 } }),
    fo({ slug: "lofoten-sea-eagle-rib", title: "Lofoten RIB Sea Eagle Safari", shortDescription: "A fast RIB boat ride under towering peaks to see white-tailed sea eagles up close.", location: { name: "Svolvær", region: "Lofoten", country: "Norway", lat: 68.2342, lng: 14.5683 }, categoryIds: ["wildlife", "boat"], durationMinutes: 120, price: 1190, rating: { average: 4.7, count: 610 } }),
    fo({ slug: "lapland-reindeer-sleigh-ride", title: "Reindeer Sleigh Ride in Lapland", shortDescription: "A gentle sleigh ride through snowy forest, followed by hot berry juice at a reindeer farm.", location: { name: "Rovaniemi", region: "Lapland", country: "Finland", lat: 66.5039, lng: 25.7294 }, categoryIds: ["culture", "winter"], durationMinutes: 60, price: 890, rating: { average: 4.3, count: 270 }, freeCancellation: false }),
    fo({ slug: "midnight-sun-kayaking", title: "Midnight Sun Kayaking", shortDescription: "Paddle calm waters under the midnight sun — no experience needed, all gear provided.", location: TROMSO, categoryIds: ["boat"], durationMinutes: 180, price: 1390, rating: { average: 4.8, count: 330 } }),
    fo({ slug: "private-aurora-photography", title: "Private Aurora Photography Tour", shortDescription: "Your own photographer-guide, camera settings coaching and pro photos of your group under the aurora.", location: TROMSO, categoryIds: ["northern-lights"], durationMinutes: 360, price: 9900, basis: "group", rating: { average: 4.9, count: 95 } }),
    fo({ slug: "king-crab-safari-kirkenes", title: "King Crab Safari & Seafood Lunch", shortDescription: "Join fishers to haul in giant king crabs, then enjoy them freshly cooked by the shore.", location: { name: "Kirkenes", region: "Finnmark", country: "Norway", lat: 69.7271, lng: 30.0451 }, categoryIds: ["boat", "culture"], durationMinutes: 210, price: 2190, rating: { average: 4.6, count: 500 } }),
    fo({ slug: "arctic-wilderness-camp", title: "2-Day Arctic Wilderness Camp", shortDescription: "Two days off-grid: dog sledding, ice fishing and a night in a heated wilderness cabin.", location: { name: "Alta", region: "Finnmark", country: "Norway", lat: 69.9689, lng: 23.2716 }, categoryIds: ["winter", "northern-lights"], durationMinutes: 2880, price: 7490, rating: { average: 4.8, count: 60 }, freeCancellation: false }),
    fo({ type: "package", slug: "lofoten-winter-adventure", title: "4-Day Lofoten Winter Adventure", shortDescription: "Four days in Lofoten: fishing villages, a sea eagle safari, a snowshoe hike and three nights in a red rorbu cabin.", location: { name: "Svolvær", region: "Lofoten", country: "Norway", lat: 68.2342, lng: 14.5683 }, categoryIds: ["winter", "northern-lights"], durationMinutes: 5760, price: 8900, rating: { average: 4.9, count: 84 } }),
  ],
};

/* ---------------------------------------------------------------- BookNordics (Nordics, EUR) */

const bn = activity("EUR");

const booknordics: { categories: Category[]; products: Product[] } = {
  categories: [
    { id: "nature", label: "Fjords & nature" },
    { id: "city", label: "City tours" },
    { id: "food", label: "Food & drink" },
    { id: "adventure", label: "Adventure" },
    { id: "culture", label: "Culture" },
  ],
  products: [
    bn({ slug: "flam-railway-naeroyfjord", title: "Flåm Railway & Nærøyfjord Day Trip", shortDescription: "Ride one of the world's steepest railways and cruise the UNESCO-listed Nærøyfjord.", location: { name: "Flåm", region: "Vestland", country: "Norway", lat: 60.8628, lng: 7.1137 }, categoryIds: ["nature"], durationMinutes: 600, price: 210, rating: { average: 4.8, count: 3100 }, availability: "limited" }),
    bn({ slug: "bergen-fjord-cruise-mostraumen", title: "Fjord Cruise to Mostraumen", shortDescription: "A relaxed cruise from Bergen through narrow straits and past waterfalls.", location: { name: "Bergen", region: "Vestland", country: "Norway", lat: 60.3913, lng: 5.3221 }, categoryIds: ["nature"], durationMinutes: 180, price: 85, rating: { average: 4.7, count: 2200 } }),
    bn({ slug: "stockholm-archipelago-boat", title: "Stockholm Archipelago Boat Tour", shortDescription: "Discover islands, summer houses and seaside villages just outside the city.", location: { name: "Stockholm", country: "Sweden", lat: 59.3293, lng: 18.0686 }, categoryIds: ["nature", "city"], durationMinutes: 150, price: 49, rating: { average: 4.5, count: 1800 } }),
    bn({ slug: "gamla-stan-walking-tour", title: "Gamla Stan Walking Tour", shortDescription: "Cobbled lanes, royal history and hidden courtyards of Stockholm's old town.", location: { name: "Stockholm", country: "Sweden", lat: 59.3251, lng: 18.0711 }, categoryIds: ["city", "culture"], durationMinutes: 120, price: 25, rating: { average: 4.6, count: 960 } }),
    bn({ slug: "helsinki-food-walk", title: "Helsinki Food Walk", shortDescription: "Taste rye bread, salmon soup, liquorice and Finnish coffee culture with a local foodie.", location: { name: "Helsinki", country: "Finland", lat: 60.1699, lng: 24.9384 }, categoryIds: ["food", "city"], durationMinutes: 210, price: 89, rating: { average: 4.8, count: 720 } }),
    bn({ slug: "copenhagen-highlights-bike", title: "Copenhagen Highlights by Bike", shortDescription: "Cycle like a local past Nyhavn, the Little Mermaid and Christiania.", location: { name: "Copenhagen", country: "Denmark", lat: 55.6761, lng: 12.5683 }, categoryIds: ["city"], durationMinutes: 180, price: 45, rating: { average: 4.7, count: 1500 } }),
    bn({ slug: "golden-circle-day-tour", title: "Golden Circle Day Tour", shortDescription: "Þingvellir, Geysir and Gullfoss waterfall in one well-paced day from Reykjavík.", location: { name: "Reykjavík", country: "Iceland", lat: 64.1466, lng: -21.9426 }, categoryIds: ["nature"], durationMinutes: 480, price: 99, rating: { average: 4.6, count: 4100 } }),
    bn({ slug: "solheimajokull-glacier-hike", title: "Glacier Hike on Sólheimajökull", shortDescription: "Strap on crampons and explore ice ridges and crevasses with a certified glacier guide.", location: { name: "Vík", country: "Iceland", lat: 63.5321, lng: -19.3245 }, categoryIds: ["adventure", "nature"], durationMinutes: 300, price: 129, rating: { average: 4.8, count: 1300 }, availability: "limited" }),
    bn({ slug: "oslo-kayak-floating-sauna", title: "Oslo Fjord Kayak & Floating Sauna", shortDescription: "Paddle the Oslofjord, then warm up in a floating sauna with a cold-water dip.", location: { name: "Oslo", country: "Norway", lat: 59.9139, lng: 10.7522 }, categoryIds: ["adventure"], durationMinutes: 180, price: 95, rating: { average: 4.7, count: 640 } }),
    bn({ slug: "copenhagen-smorrebrod-tasting", title: "Smørrebrød Tasting", shortDescription: "Learn the art of Danish open sandwiches — and taste six classics with local beer.", location: { name: "Copenhagen", country: "Denmark", lat: 55.6794, lng: 12.5768 }, categoryIds: ["food", "culture"], durationMinutes: 120, price: 65, rating: { average: 4.5, count: 410 }, freeCancellation: false }),
    bn({ slug: "trolltunga-guided-hike", title: "Trolltunga Guided Hike", shortDescription: "A challenging full-day hike to Norway's most famous rock ledge, with an experienced guide.", location: { name: "Odda", region: "Vestland", country: "Norway", lat: 60.0688, lng: 6.5447 }, categoryIds: ["adventure", "nature"], durationMinutes: 720, price: 159, rating: { average: 4.7, count: 880 } }),
    bn({ slug: "loyly-sauna-experience", title: "Finnish Sauna Experience", shortDescription: "Experience Finnish sauna culture at a modern seaside sauna, towels included.", location: { name: "Helsinki", country: "Finland", lat: 60.1525, lng: 24.9373 }, categoryIds: ["culture"], durationMinutes: 120, price: 35, rating: { average: 4.4, count: 990 } }),
    bn({ type: "package", slug: "fjord-norway-4-day", title: "Fjord Norway in 4 Days", shortDescription: "Bergen, the Flåm Railway, a Nærøyfjord cruise and a night by the Sognefjord, with hotels and all transport included.", location: { name: "Bergen", region: "Vestland", country: "Norway", lat: 60.3913, lng: 5.3221 }, categoryIds: ["nature"], durationMinutes: 5760, price: 890, rating: { average: 4.7, count: 410 } }),
  ],
};

/* ---------------------------------------------------------------- demo-alt (Alps & Med, EUR) */

const da = activity("EUR");

const demoAlt: { categories: Category[]; products: Product[] } = {
  categories: [
    { id: "hiking", label: "Hiking" },
    { id: "water", label: "Water sports" },
    { id: "climbing", label: "Climbing" },
    { id: "cycling", label: "Cycling" },
  ],
  products: [
    da({ slug: "via-ferrata-beginner", title: "Via Ferrata Beginner Route", shortDescription: "Your first via ferrata on a secured route with stunning views of the Dolomites.", location: { name: "Cortina d'Ampezzo", country: "Italy", lat: 46.5405, lng: 12.1357 }, categoryIds: ["climbing"], durationMinutes: 360, price: 140, rating: { average: 4.8, count: 210 } }),
    da({ slug: "lake-garda-paddleboard", title: "Stand-up Paddle on Lake Garda", shortDescription: "A beginner-friendly SUP session on calm morning water.", location: { name: "Riva del Garda", country: "Italy", lat: 45.885, lng: 10.8418 }, categoryIds: ["water"], durationMinutes: 120, price: 45, rating: { average: 4.6, count: 330 } }),
    da({ slug: "tuscany-ebike-wine-route", title: "E-bike Wine Route", shortDescription: "Rolling hills, vineyards and two tastings — the e-bike does the hard work.", location: { name: "Chianti", country: "Italy", lat: 43.4705, lng: 11.2516 }, categoryIds: ["cycling"], durationMinutes: 300, price: 95, rating: { average: 4.7, count: 540 } }),
    da({ slug: "ticino-canyoning", title: "Canyoning Adventure", shortDescription: "Slide, jump and abseil through crystal-clear gorges with certified guides.", location: { name: "Ticino", country: "Switzerland", lat: 46.3317, lng: 8.8005 }, categoryIds: ["water", "climbing"], durationMinutes: 240, price: 120, rating: { average: 4.9, count: 180 }, availability: "limited" }),
    da({ slug: "tre-cime-loop-hike", title: "Tre Cime Loop Hike", shortDescription: "The classic loop around the three peaks, with a stop at a mountain hut.", location: { name: "Auronzo", country: "Italy", lat: 46.6187, lng: 12.3022 }, categoryIds: ["hiking"], durationMinutes: 420, price: 75, rating: { average: 4.8, count: 620 } }),
    da({ slug: "sardinia-sea-kayak-caves", title: "Sea Kayak Caves Tour", shortDescription: "Paddle turquoise water to sea caves only reachable by boat.", location: { name: "Cala Gonone", country: "Italy", lat: 40.2822, lng: 9.6341 }, categoryIds: ["water"], durationMinutes: 210, price: 70, rating: { average: 4.7, count: 290 } }),
    da({ slug: "dolomites-mtb-downhill", title: "Mountain Bike Downhill Day", shortDescription: "Lift-assisted trails for confident riders, bike and protection included.", location: { name: "Val Gardena", country: "Italy", lat: 46.5582, lng: 11.6714 }, categoryIds: ["cycling"], durationMinutes: 480, price: 160, rating: { average: 4.5, count: 120 }, freeCancellation: false }),
    da({ slug: "etna-sunrise-hike", title: "Sunrise Hike on Mount Etna", shortDescription: "Watch the sun rise over Sicily from the slopes of Europe's most active volcano.", location: { name: "Mount Etna", country: "Italy", lat: 37.751, lng: 14.9934 }, categoryIds: ["hiking"], durationMinutes: 360, price: 110, rating: { average: 4.8, count: 400 }, availability: "limited" }),
    da({ type: "package", slug: "dolomites-hut-trek-5-day", title: "Dolomites Hut-to-Hut Trek", shortDescription: "Five days walking between mountain huts on the Alta Via 1, with a guide, luggage transfer and half board.", location: { name: "Cortina d'Ampezzo", country: "Italy", lat: 46.5405, lng: 12.1357 }, categoryIds: ["hiking"], durationMinutes: 7200, price: 1190, rating: { average: 4.9, count: 132 } }),
  ],
};

export const mockCatalog: Record<string, { categories: Category[]; products: Product[] }> = {
  booknordics,
  farout,
  "demo-alt": demoAlt,
};
