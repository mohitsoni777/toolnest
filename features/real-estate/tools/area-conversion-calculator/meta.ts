import { defineTool } from "@/types/tool";

export default defineTool({
  id: "REAL-009",
  slug: "area-conversion-calculator",
  studio: "real-estate",
  name: "Area Conversion Calculator",
  title: "Area Conversion Calculator – Sq Ft, Sq M, Acre, Hectare, Bigha",
  description:
    "Convert property area between sq ft, sq m, sq yd (gaj), acre, hectare, guntha, cent, kanal, marla and bigha, with every regional bigha size shown side by side.",
  category: "Property Tools",
  priority: "P0",
  icon: "Scaling",
  keywords: [
    "area conversion calculator",
    "sq ft to sq m",
    "acre to hectare",
    "bigha to sq ft",
    "guntha to sq ft",
    "land area converter india",
    "square yard to square feet",
  ],
  intro:
    "Property is measured in different units depending on where you are and what you are buying: square feet for flats, square meters in much of the world, square yards or gaj for plots, acres and hectares for land, and local units such as guntha, cent, kanal, marla, ground and bigha. This converter handles all of them, shows the result in square feet, square meters, acres and hectares at a glance, and lists the same area in every unit so you can compare quotes.",
  howTo: [
    "Enter the area and choose the unit it is measured in.",
    "Choose the unit you want to convert to.",
    "If you use bigha, pick the regional size that matches your state or enter your own square feet per bigha.",
    "Read the converted area and the quick view in sq ft, sq m, acres and hectares.",
    "Use the table to see the same area in every unit, including each regional bigha size, and copy the results.",
  ],
  faq: [
    {
      q: "How many square feet are in an acre?",
      a: "One acre is exactly 43,560 square feet, which is 4,046.86 square meters or 0.4047 hectares. It is also 40 guntha or 100 cents.",
    },
    {
      q: "How big is a bigha?",
      a: "It depends on where you are. A bigha is a regional unit and its size changes by state, district and even land type. The calculator lists commonly cited sizes, such as 27,225 sq ft for the pucca bigha and 14,400 sq ft for the Assam bigha, and lets you enter your own. Confirm the size in your land records.",
    },
    {
      q: "What is a gaj, and how does it relate to a square yard?",
      a: "Gaj is the Hindi word for yard, and in real estate a plot measured in gaj means square yards. One gaj equals 1 square yard, which is 9 square feet or 0.8361 square meters.",
    },
    {
      q: "How accurate are the conversions?",
      a: "Standard units use exact definitions, such as 1 foot = 0.3048 meters, so 1 sq ft = 0.09290304 sq m. Regional units use the sizes shown in the table. The tool can only be as accurate as the definition you choose for a unit such as bigha.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Conversions run in your browser, and your last inputs are stored on this device only.",
    },
  ],
  examples: [
    {
      title: "1 acre in other units",
      body: "1 acre = 43,560 sq ft = 4,046.86 sq m = 4,840 sq yd = 0.4047 hectare = 40 guntha = 100 cent = 1.6 pucca bigha.",
    },
  ],
  privacy: "local",
});
