import { defineTool } from "@/types/tool";

export default defineTool({
  id: "AGRI-003",
  slug: "crop-yield-calculator",
  studio: "agriculture",
  name: "Crop Yield Calculator",
  title: "Crop Yield Calculator – Estimate Total Harvest from Area & Yield",
  description:
    "Estimate your total harvest from field area and yield per acre, hectare or bigha. Adjust for losses and moisture, and see bags, value and low-to-good yield scenarios.",
  category: "Crop Tools",
  priority: "P0",
  icon: "Wheat",
  keywords: [
    "crop yield calculator",
    "harvest calculator",
    "expected yield calculator",
    "yield per acre calculator",
    "production estimate from area",
    "quintal per acre calculator",
    "wheat yield per acre",
    "farm production calculator",
  ],
  intro:
    "Before sowing or selling, you need a realistic idea of how much a field will produce. This calculator multiplies your cultivated area by the yield per acre, hectare, bigha or guntha, then adjusts for harvest losses and grain moisture and converts the result to quintals, kilograms, tonnes and number of bags. If you do not know your yield, pick a crop and it shows a low, a typical and a good-management scenario side by side, with an optional price to estimate the gross value.",
  howTo: [
    "Enter the cultivated area and its unit. For bigha, biswa or katha, choose your state or enter your own size.",
    "Pick the crop. Type your own expected yield in the unit you prefer, or leave it blank to use the crop's typical yield.",
    "Set the harvest loss, the bag size and, if you want to correct for moisture, the moisture when weighed and at sale.",
    "Optionally enter a price per quintal to see the gross value of the harvest.",
    "Read the expected harvest, the scenario table and the chart, then copy or download the results.",
  ],
  faq: [
    {
      q: "How is the total harvest calculated?",
      a: "Total harvest = area × yield per unit area. The tool converts the area to hectares and your yield to kilograms per hectare first, so you can mix units, for example an area in bigha with a yield in quintal per acre. Losses and moisture are then applied.",
    },
    {
      q: "Where do the typical yields come from?",
      a: "They are indicative ranges for the Indian plains: a low-input level, a usual average and a good-management level, based on commonly published national averages and package-of-practice figures. They are not a forecast. Replace them with your own past yields whenever you have them.",
    },
    {
      q: "What does the moisture adjustment do?",
      a: "Grain weighed wet weighs more than the same grain dried. If you enter the moisture when weighed and the moisture you sell or store at, the weight is converted with (100 − wet moisture) ÷ (100 − standard moisture), which keeps the dry matter constant.",
    },
    {
      q: "What harvest loss should I use?",
      a: "Losses from cutting, threshing, transport and storage are often quoted at roughly 5 to 10% for cereals and pulses and can be higher for tomatoes, leafy vegetables and other perishables. Use your own experience if you have it; the default is 5%.",
    },
    {
      q: "How do quintal per acre and quintal per hectare compare?",
      a: "One hectare is 2.471 acres, so 40 q/ha is about 16.2 q/acre. A yield per bigha depends on how large a bigha is in your state, which the region selector handles.",
    },
    {
      q: "Is my data sent anywhere?",
      a: "No. Everything runs in your browser, and your last inputs are kept only on this device.",
    },
  ],
  examples: [
    {
      title: "Wheat on 2 acres",
      body: "At 16 q/acre the gross harvest is 32 quintals. With 5% loss that leaves 30.4 q (3,040 kg), which fills 61 bags of 50 kg.",
    },
    {
      title: "Using the crop's typical yield",
      body: "5 acres of wheat is about 2.02 ha. At the typical 35 q/ha the gross harvest is about 70.8 q, and about 67.3 q after a 5% loss.",
    },
  ],
  privacy: "local",
});
