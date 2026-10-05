export type TripType = "city" | "beach" | "business" | "hiking" | "winter" | "road";
export type Climate = "hot" | "mild" | "cold" | "rainy";

export interface PackingInput {
  trip: TripType;
  days: number;
  climate: Climate;
  international: boolean;
  laundry: boolean;
  kids: boolean;
  workLaptop: boolean;
}

export interface Group {
  title: string;
  items: string[];
}

/** Number of daily clothing items to pack: one per day, capped at 7 when laundry is available. */
export function dailyCount(days: number, laundry: boolean): number {
  const d = Math.max(1, Math.round(days));
  return laundry ? Math.min(d, 7) : d;
}

export function buildPackingList(i: PackingInput): Group[] {
  const n = dailyCount(i.days, i.laundry);
  const outfits = Math.max(1, Math.ceil(n * 0.75));
  const groups: Group[] = [];

  const docs = ["Phone and charger", "Wallet with cards and some cash", "ID card or driver's license", "Booking confirmations (offline copy)", "Travel insurance details"];
  if (i.international) docs.push("Passport (valid 6+ months)", "Visa or e-visa printout", "Universal power adapter", "Foreign currency or travel card");
  groups.push({ title: "Documents & essentials", items: docs });

  const clothes = [`Underwear × ${n}`, `Socks × ${n}`, `Tops / T-shirts × ${outfits}`, `Trousers / bottoms × ${Math.max(1, Math.ceil(n / 3))}`, "Sleepwear", "Comfortable walking shoes"];
  if (i.climate === "cold" || i.trip === "winter") clothes.push("Warm jacket or down coat", "Thermal base layers", "Gloves, hat and scarf", "Warm waterproof boots");
  if (i.climate === "hot" || i.trip === "beach") clothes.push("Light breathable clothes", "Sun hat", "Sunglasses", "Sandals");
  if (i.climate === "rainy") clothes.push("Rain jacket", "Compact umbrella", "Quick-dry clothes");
  if (i.climate === "mild") clothes.push("Light jacket or sweater");
  if (i.trip === "beach") clothes.push("Swimsuit × 2", "Cover-up", "Flip-flops");
  if (i.trip === "business") clothes.push(`Formal outfits × ${Math.max(1, Math.ceil(n / 2))}`, "Formal shoes", "Belt and accessories");
  if (i.trip === "hiking") clothes.push("Hiking boots", "Moisture-wicking shirts", "Hiking socks × 3", "Fleece or mid layer");
  groups.push({ title: "Clothing", items: clothes });

  groups.push({
    title: "Toiletries",
    items: ["Toothbrush and toothpaste", "Deodorant", "Shampoo and body wash (travel size)", "Hairbrush or comb", "Moisturizer and lip balm", ...(i.climate === "hot" || i.trip === "beach" || i.trip === "hiking" ? ["Sunscreen SPF 30+", "After-sun lotion"] : []), "Razor and shaving kit"],
  });

  groups.push({
    title: "Health",
    items: ["Personal medicines (+ prescriptions)", "Pain relievers", "Band-aids and antiseptic", "Hand sanitizer", ...(i.trip === "hiking" ? ["First-aid kit", "Insect repellent", "Blister plasters"] : []), ...(i.international ? ["Motion-sickness tablets", "Stomach relief tablets"] : [])],
  });

  const electronics = ["Power bank", "Earphones / headphones", "Charging cables"];
  if (i.workLaptop || i.trip === "business") electronics.push("Laptop and charger", "Mouse / presenter clicker", "Business cards");
  if (i.trip === "road") electronics.push("Car phone mount", "Car charger", "Offline maps downloaded");
  groups.push({ title: "Electronics", items: electronics });

  if (i.trip === "hiking") groups.push({ title: "Outdoor gear", items: ["Daypack", "Reusable water bottle (1 L+)", "Trail snacks", "Headlamp + spare batteries", "Map / offline GPS", "Whistle", "Trekking poles"] });
  if (i.trip === "road") groups.push({ title: "Car & road", items: ["License, registration and insurance papers", "Spare tyre and jack checked", "Snacks and water", "Trash bags", "Emergency triangle", "Playlist / podcasts downloaded"] });
  if (i.trip === "beach") groups.push({ title: "Beach", items: ["Beach towel", "Waterproof phone pouch", "Snorkel set (optional)", "Beach bag", "Reusable water bottle"] });
  if (i.trip === "winter") groups.push({ title: "Winter extras", items: ["Hand warmers", "Thermal flask", "Lip balm with SPF", "Snow goggles (if skiing)"] });
  if (i.kids) groups.push({ title: "Kids", items: ["Kids' clothes (one extra set per day)", "Snacks and drinks", "Wipes and tissues", "Favorite toy or book", "Kids' medicines", "Tablet with downloaded shows"] });

  groups.push({ title: "Before you leave", items: ["Lock doors and windows", "Turn off appliances and geyser", "Empty the fridge of perishables", "Share itinerary with family", "Check in online"] });
  return groups;
}
