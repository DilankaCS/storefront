import type { Product, ProductDetail } from "../types";

/**
 * MOCK DATA: detail content (replaced by the AH API later, see docs/HANDOFF.md seam 3).
 * A few products have full content; the rest only get a gallery, description, meeting point
 * and policy. That's on purpose: it proves missing blocks don't render.
 * Gallery photos are random picsum placeholders, so they don't match the products.
 */

type DetailContent = Partial<Omit<ProductDetail, keyof Product | "gallery">> & { photoCount?: number };

const PICKUPS = [
  { id: "visitor-centre", label: "Tromsø Visitor Centre (meeting point, 18:00)" },
  { id: "radisson", label: "Radisson Blu Hotel (17:45)" },
  { id: "clarion-edge", label: "Clarion Hotel The Edge (17:45)" },
  { id: "scandic-ishavet", label: "Scandic Ishavshotel (17:50)" },
  { id: "thon-polar", label: "Thon Hotel Polar (17:50)" },
  { id: "arctic-treehouse", label: "Arctic Treehouse Hotel (17:15)" },
];

const rich: Record<string, DetailContent> = {
  /* ---------------- FarOut */
  "northern-lights-chase-tromso": {
    photoCount: 7,
    highlights: [
      "Guides follow the live aurora forecast and drive to the clearest skies, even into Finland",
      "Small group, maximum 16 guests per minibus",
      "Hot drinks, snacks and a campfire meal included",
      "Free professional photos of you under the lights",
      "Thermal suits and boots provided",
    ],
    description:
      "The Northern Lights depend on clear skies, so we don't stay put. Our guides check the forecast and cloud maps all evening and drive to wherever the chances are best, sometimes 150 km or more from Tromsø.\n\nOnce we find a good spot, we set up camp with a campfire, hot chocolate and a simple warm meal. Your guide helps with camera settings and takes photos of the group under the aurora, which you get by email the next day.\n\nThe aurora is a natural phenomenon and can never be guaranteed. If we don't see any lights, you can join another chase at a 50% discount within 7 days.",
    included: ["Transport by minibus with heated seats", "Professional guide and photographer", "Thermal suit and winter boots", "Hot drinks, snacks and a warm meal", "Photos of your group, sent by email"],
    excluded: ["Hotel pickup (meet in the city centre)", "Tripod rental (NOK 150)", "Gratuities"],
    itinerary: [
      { time: "18:00", title: "Meet in Tromsø centre", description: "Check-in at the meeting point and a short safety briefing." },
      { time: "18:15", title: "Drive towards clear skies", description: "Your guide picks the route based on the evening forecast." },
      { time: "20:00", title: "Campfire stop", description: "Warm up with a meal and hot drinks while we watch the sky." },
      { time: "21:00", title: "Aurora watching and photos", description: "Camera help and group photos under the lights." },
      { time: "23:30", title: "Second location (if needed)", description: "If clouds roll in, we move on." },
      { time: "01:00", title: "Return to Tromsø", description: "Drop-off at the meeting point." },
    ],
    importantInfo: [
      "Minimum age 6 years",
      "Wear warm layers under the thermal suit: wool base layer, hat and gloves",
      "The aurora can't be guaranteed. A 50% discount on a second chase applies if none is seen",
      "Tours run from 1 September to 15 April",
      "Not wheelchair accessible",
    ],
    meetingPoint: { name: "Tromsø Visitor Centre", address: "Samuel Arnesens gate 5, 9008 Tromsø, Norway", directions: "Look for the minibus with our logo outside the main entrance.", lat: 69.6488, lng: 18.9551 },
    cancellation: { kind: "free", hoursBefore: 24, text: "Cancel up to 24 hours before the start time for a full refund. Cancellations later than 24 hours before, and no-shows, are not refunded. If we cancel because of weather or safety, you get a full refund or a new date." },
    operator: { name: "Arctic Sky Tours AS", phone: "+47 400 00 000", email: "hello@arcticsky.example" },
    booking: {
      bands: [
        { id: "adult", label: "Adults", ageMin: 15, ageMax: 99, price: 1690, min: 1 },
        { id: "child", label: "Children", ageMin: 4, ageMax: 14, price: 1015 },
        { id: "infant", label: "Infants", ageMin: 0, ageMax: 3, price: 0, max: 2, takesSpot: false },
      ],
      minTotal: 1,
      maxTotal: 16,
      questions: [
        { id: "pickup", label: "Where should we pick you up?", required: true, options: PICKUPS },
        { id: "dropoff", label: "Where should we drop you off?", required: true, options: PICKUPS },
      ],
    },
  },
  "self-drive-husky-sledding": {
    photoCount: 5,
    highlights: ["Drive your own team of 4–6 huskies", "Hands-on introduction from the mushers", "Visit the puppies at the kennel", "Warm drink and cake in a lavvu"],
    description: "After a hands-on introduction, you drive your own sled through snowy valleys outside Tromsø, two people per sled taking turns to drive and ride. Afterwards, meet the dogs and the puppies, and warm up by the fire in a traditional lavvu.",
    included: ["Transport from Tromsø", "Winter clothing and boots", "Introduction and guide", "Hot drink and cake"],
    itinerary: [
      { time: "09:00", title: "Pickup in Tromsø" },
      { time: "10:00", title: "Introduction at the kennel" },
      { time: "10:30", title: "Sledding (about 1.5 hours)" },
      { time: "12:00", title: "Lavvu, hot drinks and puppies" },
      { time: "13:00", title: "Return to Tromsø" },
    ],
    importantInfo: ["Minimum age to drive: 18 with a driving licence. Children ride in the sled", "Maximum weight 120 kg per person"],
    meetingPoint: { name: "Radisson Blu Hotel bus stop", address: "Sjøgata 7, 9008 Tromsø, Norway", lat: 69.6505, lng: 18.9591 },
    cancellation: { kind: "free", hoursBefore: 48 },
    operator: { name: "Lyngen Huskies" },
    booking: {
      bands: [
        { id: "adult", label: "Adults (drivers)", ageMin: 18, ageMax: 99, price: 2590, min: 1 },
        { id: "child", label: "Children (ride in the sled)", ageMin: 4, ageMax: 17, price: 1290 },
      ],
      maxTotal: 12,
      questions: [{ id: "transfer", label: "Do you need hotel pick-up?", required: true, options: [{ id: "yes", label: "Yes, pick me up in Tromsø" }, { id: "no", label: "No, I'll get to the kennel myself" }] }],
    },
  },
  "arctic-wilderness-camp": { bookable: false },

  /* ---------------- BookNordics */
  "flam-railway-naeroyfjord": {
    photoCount: 8,
    highlights: ["Ride the Flåm Railway, one of the steepest in the world", "Cruise the UNESCO-listed Nærøyfjord", "Free time in the village of Flåm", "Round trip from Bergen, all tickets included"],
    description: "A full day through the best of Fjord Norway. Take the train from Bergen to Myrdal, then the famous Flåm Railway down 20 km of hairpin bends and waterfalls to the fjord.\n\nAfter free time in Flåm, cruise the narrow Nærøyfjord, with mountains rising 1,700 m straight from the water, before the bus and train take you back to Bergen.",
    included: ["All train, boat and bus tickets", "Seat reservations", "Digital audio guide"],
    excluded: ["Food and drinks", "Hotel transfers"],
    itinerary: [
      { time: "08:00", title: "Train from Bergen to Myrdal" },
      { time: "10:30", title: "Flåm Railway to Flåm" },
      { time: "11:30", title: "Free time in Flåm" },
      { time: "15:00", title: "Nærøyfjord cruise to Gudvangen" },
      { time: "17:00", title: "Bus to Voss and train to Bergen" },
      { time: "19:30", title: "Arrive in Bergen" },
    ],
    importantInfo: ["Bring your printed or mobile tickets", "Dress in layers: the fjord can be cold even in summer", "Wheelchair accessible with advance notice"],
    meetingPoint: { name: "Bergen Railway Station", address: "Strømgaten 4, 5015 Bergen, Norway", lat: 60.3903, lng: 5.3332 },
    cancellation: { kind: "free", hoursBefore: 24 },
    operator: { name: "Fjord Tours Norway" },
    booking: {
      bands: [
        { id: "adult", label: "Adults", ageMin: 16, ageMax: 99, price: 210, min: 1 },
        { id: "child", label: "Children", ageMin: 4, ageMax: 15, price: 105 },
        { id: "infant", label: "Infants", ageMin: 0, ageMax: 3, price: 0, takesSpot: false },
      ],
    },
  },
  "helsinki-food-walk": {
    photoCount: 4,
    highlights: ["Ten tastings at six local spots", "Market hall, bakery and a classic café", "Small group with a local foodie guide"],
    description: "Walk through central Helsinki and taste your way through Finnish food culture, from rye bread and salmon soup to salty liquorice and cinnamon buns.",
    included: ["All tastings (enough for lunch)", "Local guide"],
    excluded: ["Alcoholic drinks"],
    importantInfo: ["Tell us about allergies when booking", "Vegetarian version available"],
    meetingPoint: { name: "Old Market Hall", address: "Eteläranta, 00130 Helsinki, Finland", lat: 60.1665, lng: 24.9534 },
    cancellation: { kind: "free", hoursBefore: 24 },
  },

  /* ---------------- demo-alt */
  "via-ferrata-beginner": {
    photoCount: 6,
    highlights: ["A secured route made for first-timers", "All climbing gear and helmet included", "Certified mountain guide, maximum 6 guests", "Views over the Dolomites"],
    description: "A via ferrata is a mountain route with steel cables, ladders and bridges, so you can climb safely without experience. Your guide teaches you how to use the gear before you start, then leads the way up to a panoramic summit.",
    included: ["Harness, lanyard and helmet", "Certified mountain guide", "Group photos"],
    excluded: ["Lunch (bring a packed lunch)", "Transport to the start"],
    itinerary: [
      { time: "08:30", title: "Meet and gear check" },
      { time: "09:00", title: "Walk to the start (45 min)" },
      { time: "10:00", title: "Via ferrata climb" },
      { time: "12:30", title: "Summit and lunch break" },
      { time: "14:30", title: "Descent and return" },
    ],
    importantInfo: ["Minimum age 12", "Good general fitness needed; no climbing experience", "Wear hiking boots"],
    meetingPoint: { name: "Cortina Guides Office", address: "Corso Italia 69, 32043 Cortina d'Ampezzo, Italy", lat: 46.5384, lng: 12.1372 },
    cancellation: { kind: "free", hoursBefore: 72 },
    operator: { name: "Dolomiti Guides" },
    booking: {
      bands: [{ id: "climber", label: "Climbers", ageMin: 12, ageMax: 75, min: 1, max: 6 }],
      questions: [
        { id: "boots", label: "Do you need to rent hiking boots?", required: true, options: [{ id: "no", label: "No, I have my own" }, { id: "yes", label: "Yes, please (free)" }] },
        { id: "level", label: "Your fitness level", required: false, options: [{ id: "easy", label: "I walk now and then" }, { id: "fit", label: "I hike regularly" }, { id: "sporty", label: "I do mountain sports" }] },
      ],
    },
  },
  "dolomites-hut-trek-5-day": {
    photoCount: 3,
    booking: {
      bands: [{ id: "traveller", label: "Travellers", ageMin: 16, ageMax: 80, min: 1, max: 8 }],
      questions: [{ id: "room", label: "Room preference in the huts", required: true, options: [{ id: "shared", label: "Shared dormitory" }, { id: "twin", label: "Twin room (when available)" }] }],
    },
  },
  "ticino-canyoning": {
    photoCount: 5,
    highlights: ["Slides, jumps and abseils", "Wetsuit and all gear included", "Every jump has an easier alternative"],
    description: "Explore a crystal-clear gorge in Ticino by sliding down natural water slides, jumping into pools and abseiling beside waterfalls.",
    included: ["Wetsuit, helmet and harness", "Certified guides"],
    importantInfo: ["You must be able to swim", "Minimum age 14"],
    cancellation: { kind: "free", hoursBefore: 48 },
  },
};

const photos = (slug: string, title: string, count: number) =>
  Array.from({ length: count }, (_, i) => ({
    src: i === 0 ? `https://picsum.photos/seed/${slug}/1200/900` : `https://picsum.photos/seed/${slug}-${i}/1200/900`,
    alt: `${title}, photo ${i + 1}`,
  }));

/** Builds the detail record for a listing product: rich content where we have it, minimal content otherwise. */
export function buildDetail(product: Product): ProductDetail {
  const { photoCount, ...content } = rich[product.slug] ?? {};
  return {
    ...product,
    gallery: photos(product.slug, product.title, photoCount ?? 3),
    description: product.shortDescription,
    meetingPoint: { name: product.location.name, address: `${product.location.name}, ${product.location.country}`, lat: product.location.lat, lng: product.location.lng },
    cancellation: product.freeCancellation ? { kind: "free", hoursBefore: 24 } : { kind: "nonRefundable" },
    bookable: true,
    ...content,
  };
}
