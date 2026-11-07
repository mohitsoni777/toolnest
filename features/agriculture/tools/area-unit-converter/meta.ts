import { defineTool } from "@/types/tool";

export default defineTool({
  id: "AGRI-002",
  slug: "area-unit-converter",
  studio: "agriculture",
  name: "Area Unit Converter",
  title: "Area Unit Converter – Acre, Hectare, Bigha, Guntha, Sq Ft, Sq M",
  description:
    "Convert land area between acre, hectare, bigha, biswa, guntha, cent, kanal, marla, square feet and square meters, with state-wise bigha sizes you can check.",
  category: "Utility",
  priority: "P0",
  icon: "ArrowLeftRight",
  keywords: [
    "area unit converter",
    "acre to hectare",
    "bigha to acre",
    "acre to bigha",
    "bigha to square feet",
    "guntha to acre",
    "hectare to acre",
    "land area converter india",
  ],
  intro:
    "Land in India is described in acres, hectares, bigha, biswa, guntha, cent, kanal and marla, and the same plot can be quoted in several of them. This converter changes an area from any of these units, plus square feet, square yards (gaj) and square meters, into any other, and shows the same area in every unit at once. Because a bigha is not the same everywhere, it asks for your state, or lets you type the size from your own land records.",
  howTo: [
    "Enter the area and choose the unit it is measured in.",
    "Choose the unit you want the answer in.",
    "If bigha, biswa or katha is involved, pick your state or choose Custom and enter the size of one bigha from your land records.",
    "Read the converted value and the conversion rate, then scroll to the table for the same area in every other unit.",
    "Check the bigha-by-region table to see how much the unit varies from state to state.",
  ],
  faq: [
    {
      q: "How many square feet are in an acre, a hectare and a bigha?",
      a: "An acre is 43,560 sq ft and a hectare is 107,639 sq ft. A bigha has no single size: a pucca bigha in Uttar Pradesh is 27,225 sq ft, in Gujarat 17,424 sq ft, in West Bengal 14,400 sq ft and in Himachal Pradesh 8,712 sq ft.",
    },
    {
      q: "Why does the converter ask for a state?",
      a: "Bigha, biswa and katha were defined differently by each region's revenue system and still differ between states and even districts. The converter uses commonly cited sizes for each region and also accepts your own size, so you can match the figure printed in your land records.",
    },
    {
      q: "How many guntha, cent, kanal and marla make an acre?",
      a: "An acre is 40 guntha (1 guntha = 1,089 sq ft), 100 cent or decimal (1 cent = 435.6 sq ft), 8 kanal (1 kanal = 5,445 sq ft) and 160 marla (1 marla = 272.25 sq ft). These relationships are fixed, unlike the bigha.",
    },
    {
      q: "Are the results exact?",
      a: "Acre, hectare, guntha, cent, kanal, marla, ground, square foot and square yard use their exact definitions (1 acre = 4,046.8564224 m²), shown to six significant digits. Bigha, biswa and katha are only as accurate as the regional size you choose.",
    },
    {
      q: "Is anything uploaded or saved?",
      a: "No. Conversions run entirely in your browser and the last values you entered are remembered on this device only.",
    },
  ],
  examples: [
    {
      title: "Acres to hectares, guntha and bigha",
      body: "2.5 acres = 1.0117 hectares = 100 guntha = 4 bigha (Uttar Pradesh pucca bigha, 1 acre = 1.6 bigha).",
    },
    {
      title: "One hectare in local units",
      body: "1 hectare = 2.4711 acres = 107,639 sq ft = 98.84 guntha, and about 3.95 bigha at the Uttar Pradesh size or 6.18 bigha at the Gujarat size.",
    },
  ],
  privacy: "local",
});
