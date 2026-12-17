import type { DictKey } from "@/i18n/en";
import type { PluralKey } from "@/i18n/translate";
import type { AvailabilityMode, ContentBlockKey, KeyFactKey, ProductTypeKey } from "./types";

/**
 * Product-type definitions: what differs between activities, stays and packages lives HERE as data,
 * so components never branch on the type. A new type = a new entry (plus its blocks / booking inputs).
 * Tenants can override the block order per type in their config (components.productDetail.blocks).
 */

/** A quick choice in the "When" panel. The window always starts today. */
export type AvailabilityChip = {
  id: string;
  label: DictKey;
  /** Results heading while this chip is active. */
  heading: DictKey;
  /** "days": the next N days. "thisMonth": today to month end. "upcoming": the next N options within a year. */
  range: { kind: "days"; days: number } | { kind: "thisMonth" } | { kind: "upcoming"; count: number };
};

export type AvailabilityDefinition = {
  mode: AvailabilityMode;
  chips: AvailabilityChip[];
  defaultChip: string;
  participants: { min: number; max: number; label: DictKey; count: PluralKey };
  /** Hint when Continue is pressed with nothing selected. */
  chooseFirst: DictKey;
};

export type ProductTypeDefinition = {
  /** Key facts under the title, in order. */
  keyFacts: KeyFactKey[];
  /** Default content block order (INFORMATION_ARCHITECTURE §3.4). */
  blocks: ContentBlockKey[];
  /** Booking widget inputs, in order (date/slot and participants are built; the rest come later). */
  bookingInputs: string[];
  /** How the availability step works. Missing = not bookable online yet (a placeholder note shows). */
  availability?: AvailabilityDefinition;
};

const commonBlocks: ContentBlockKey[] = [
  "highlights",
  "description",
  "included",
  "itinerary",
  "importantInfo",
  "meetingPoint",
  "cancellation",
  "operator",
  "related",
];

export const productTypes: Record<ProductTypeKey, ProductTypeDefinition> = {
  activity: {
    keyFacts: ["duration", "location", "cancellation"],
    blocks: commonBlocks,
    bookingInputs: ["date", "slot", "option", "participants", "addOns"],
    availability: {
      mode: "slots",
      chips: [
        { id: "next3", label: "availability.chip.next3", heading: "availability.heading.next3", range: { kind: "days", days: 3 } },
        { id: "next7", label: "availability.chip.next7", heading: "availability.heading.next7", range: { kind: "days", days: 7 } },
      ],
      defaultChip: "next7",
      participants: { min: 1, max: 10, label: "availability.participants", count: "availability.participants.count" },
      chooseFirst: "availability.chooseFirst.slot",
    },
  },
  // Not built yet: room types, check-in/out etc. come with the stays round.
  accommodation: {
    keyFacts: ["location", "cancellation"],
    blocks: commonBlocks,
    bookingInputs: ["dateRange", "rooms", "roomType", "addOns"],
  },
  package: {
    keyFacts: ["duration", "location", "cancellation"],
    blocks: commonBlocks,
    bookingInputs: ["departure", "occupancy", "options", "addOns"],
    availability: {
      mode: "departures",
      chips: [
        { id: "upcoming", label: "availability.chip.upcoming", heading: "availability.heading.upcoming", range: { kind: "upcoming", count: 6 } },
        { id: "thisMonth", label: "availability.chip.thisMonth", heading: "availability.heading.thisMonth", range: { kind: "thisMonth" } },
      ],
      defaultChip: "upcoming",
      participants: { min: 1, max: 10, label: "availability.travellers", count: "availability.travellers.count" },
      chooseFirst: "availability.chooseFirst.departure",
    },
  },
};

/** Id of the single participant group used by products that don't define their own groups. */
export const DEFAULT_BAND_ID = "participant";
