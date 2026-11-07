import { defineTool } from "@/types/tool";

export default defineTool({
  id: "AGRI-001",
  slug: "land-area-calculator",
  studio: "agriculture",
  name: "Land Area Calculator",
  title: "Land Area Calculator – Farm Plot Area in Acres, Hectares & Bigha",
  description:
    "Find the area of a farm plot from its measurements and see it in acres, hectares, bigha, guntha and more. Handles rectangles, triangles, circles and irregular fields.",
  category: "Farm Planning",
  priority: "P0",
  icon: "LandPlot",
  keywords: [
    "land area calculator",
    "farm area calculator",
    "field area calculator",
    "plot area calculator",
    "area of irregular land",
    "land area from sides",
    "bigha calculator",
    "acre calculator",
  ],
  intro:
    "Farm planning starts with an honest area figure. This calculator turns the measurements you take in the field, such as the lengths of the sides, a diagonal, or the corner coordinates of an irregular outline, into area in acres, hectares, bigha, biswa, guntha, cent, kanal and square meters. Enter lengths in meters, feet, yards (gaj) or chains, and optionally take off bunds and paths to get the net cultivable area to use for seed, fertilizer and water planning.",
  howTo: [
    "Pick the shape closest to your plot. For a four-sided field with unequal sides use the diagonal option, and for any other outline list its corners as x, y coordinates.",
    "Choose the unit your measurements are in (meters, feet, yards, chains or kilometers) and enter the dimensions.",
    "Choose the unit for the main result. For bigha, biswa or katha, select your state or enter the size from your own land records.",
    "Optionally enter the share of the plot taken by bunds, paths and channels to get the net cultivable area.",
    "Read the area, the perimeter and the table of other units, then copy or download the results.",
  ],
  faq: [
    {
      q: "How do I find the area of an irregular field?",
      a: "Walk around the boundary, measure each corner from one starting corner (x along one side, y at right angles) and enter the corners in order. The tool applies the shoelace formula, which is exact for straight edges. A curved boundary is approximated better by adding more corners. A four-sided field can also be measured with its four sides and one diagonal.",
    },
    {
      q: "Why does the bigha answer change when I change the state?",
      a: "Bigha is not a standard unit. A pucca bigha in Uttar Pradesh is 27,225 sq ft, a bigha in Gujarat is 17,424 sq ft and one in Himachal Pradesh is 8,712 sq ft. The calculator uses commonly cited sizes for each region and lets you enter your own, so always confirm with your land records.",
    },
    {
      q: "How does the four-sided plot with a diagonal work?",
      a: "The diagonal AC splits the plot into two triangles. The area of each triangle is found from its three sides with Heron's formula and the two areas are added. It assumes level ground and sides measured in a straight line; if one triangle cannot close, the tool tells you which sides do not fit.",
    },
    {
      q: "Should I use the total or the net area for seed and fertilizer?",
      a: "Use the net cultivable area. Bunds, field channels and paths often take a few percent of a field and carry no crop, so ordering inputs for the gross area wastes seed and fertilizer. Use the total area for fencing, land records and sale.",
    },
    {
      q: "Is my data stored anywhere?",
      a: "No. All calculations run in your browser. The last values you entered are remembered on this device only, so you can come back to them, and nothing is sent to a server.",
    },
  ],
  examples: [
    {
      title: "Rectangular field",
      body: "120 m × 85 m = 10,200 m², which is 1.02 hectares or 2.52 acres. With 4% for bunds the net cultivable area is 0.98 ha (2.42 acres).",
    },
    {
      title: "Irregular plot from corners",
      body: "Corners (0, 0), (120, 0), (135, 60), (80, 95) and (10, 70) in meters enclose 9,937.5 m², about 0.99 ha or 2.46 acres, with a boundary of about 392 m.",
    },
  ],
  privacy: "local",
});
