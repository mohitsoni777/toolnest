import { defineTool } from "@/types/tool";

export default defineTool({
  id: "REAL-016",
  slug: "home-renovation-budget-calculator",
  studio: "real-estate",
  name: "Home Renovation Budget Calculator",
  title: "Home Renovation Budget Calculator – Item-by-Item Cost Planner",
  description:
    "Plan a renovation budget item by item with area, material and labour rates, then add contingency, fees and tax to see the total, cost per sq ft and budget gap.",
  category: "Home Planning",
  priority: "P0",
  icon: "Hammer",
  keywords: [
    "home renovation budget calculator",
    "renovation cost calculator",
    "house renovation estimate",
    "home improvement budget planner",
    "renovation cost per square foot",
    "material and labour cost estimate",
    "renovation contingency",
  ],
  intro:
    "A renovation budget works best when it is built from the work itself. List each job, such as painting, flooring, a kitchen or a bathroom, with its quantity and the material and labour rates you have been quoted, and this calculator totals the cost, splits it into materials and labour, and adds contractor fees, a contingency cushion and tax. You get the all-in total, the cost per sq ft, a breakdown by category and, if you set one, how far you are from your budget. Your list is saved on this device and can be exported to CSV or printed.",
  howTo: [
    "Set the area being renovated, your budget, and the contractor fee, contingency and tax percentages in the project settings.",
    "Review the example work items and edit them, or delete them and add your own with the Add work item button.",
    "For each item enter the quantity and unit, and the material and labour rate per unit from your quotes.",
    "Watch the totals, the cost per sq ft and the budget status update above the table.",
    "Use the charts to see where the money goes, then export the budget to CSV or print it for your contractor.",
  ],
  faq: [
    {
      q: "How is the renovation cost calculated?",
      a: "Each row is quantity × material rate plus quantity × labour rate. The rows are added to give the work total. The contractor fee and contingency are percentages of that total, and tax is applied on the total including both, which gives the estimated total.",
    },
    {
      q: "How much contingency should I keep?",
      a: "Renovations often uncover surprises such as damp, old wiring or structural repairs. Many planners keep 10% to 20% of the work cost in reserve, with more for older properties. Anything unused is savings.",
    },
    {
      q: "Where do the starter rates come from?",
      a: "They are example rates in rupees for a 1,000 sq ft flat, only there to show how the budget works. Costs vary by city, finish and contractor, so replace them with your own quotes before relying on the total.",
    },
    {
      q: "Can I use it in another currency or with other units?",
      a: "Yes. Choose the currency above the table and enter rates in it. The unit column is a label, so use sq ft, sq m, running ft, pieces or lump sums, as long as the quantity and the rate use the same unit.",
    },
    {
      q: "Is my data saved or sent anywhere?",
      a: "No. Your items and settings are saved automatically in this browser only. Nothing is uploaded, and you can export the table to CSV or print it.",
    },
  ],
  examples: [
    {
      title: "Starter budget for a 1,000 sq ft flat",
      body: "Painting, flooring, a modular kitchen, two bathrooms, electrical, plumbing, a false ceiling, woodwork, waterproofing and cleanup total ₹7,14,000 of work. With 10% contingency the estimate is ₹7,85,400, or about ₹785 per sq ft.",
    },
  ],
  privacy: "local",
});
