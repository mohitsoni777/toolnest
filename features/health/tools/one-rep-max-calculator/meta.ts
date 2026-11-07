import { defineTool } from "@/types/tool";

export default defineTool({
  id: "HEALTH-014",
  slug: "one-rep-max-calculator",
  studio: "health",
  name: "One Rep Max Calculator",
  title: "One Rep Max Calculator – Estimate Your 1RM (Epley, Brzycki)",
  description:
    "Estimate your one-rep max from the weight and reps you lifted with Epley, Brzycki and five other formulas, plus a table of training weights by percentage.",
  category: "Strength Tools",
  priority: "P0",
  icon: "Trophy",
  keywords: [
    "one rep max calculator",
    "1rm calculator",
    "one rep max formula",
    "epley formula calculator",
    "brzycki formula",
    "max lift calculator",
    "bench press max calculator",
    "squat max calculator",
  ],
  intro:
    "Your one-rep max (1RM) is the heaviest weight you could lift once with good form. Testing it directly is tiring and risky, so this calculator estimates it from a lighter set: enter the weight and the number of reps you completed and it applies the Epley, Brzycki or five other well-known formulas. It also shows how the formulas compare and gives a table of training weights at every 5% from 100% down to 50% of your max.",
  howTo: [
    "Enter the weight you lifted and choose kilograms or pounds.",
    "Enter how many repetitions you completed with good form, close to failure.",
    "Pick a formula. Epley is the default and works for any rep count, or choose the average of all seven.",
    "Read your estimated one-rep max, and compare the formulas in the chart.",
    "Use the percentage table to pick weights for your working sets, rounded to the plate size you choose.",
  ],
  faq: [
    {
      q: "How is a one-rep max estimated?",
      a: "Each formula assumes a link between the weight you lifted, the repetitions you managed and your maximum. Epley uses weight × (1 + reps ÷ 30). Brzycki uses weight × 36 ÷ (37 − reps). For 100 kg for 5 reps they give 116.7 kg and 112.5 kg. With a single rep, your max is simply the weight lifted.",
    },
    {
      q: "Which formula is the most accurate?",
      a: "None is best for everyone. Estimates are usually closest for sets of 2 to 6 reps, and the formulas spread apart as reps increase because fatigue works differently for each person. Epley reads higher than Brzycki at high reps, so the average of all seven is a sensible middle ground.",
    },
    {
      q: "What percentage of my max should I train with?",
      a: "As a rough guide, about 90% and above suits maximal strength work of 1 to 4 reps, 80 to 89% suits strength work, 70 to 79% suits a mix of strength and muscle size, and 60 to 69% suits muscle endurance. The table shows the weight and the approximate repetitions at each level.",
    },
    {
      q: "Does it work for every exercise?",
      a: "It works best for big compound lifts such as the squat, bench press, deadlift and overhead press. It is less reliable for isolation exercises, machines and very high-rep sets, because the formulas were built from data on a small number of free-weight lifts.",
    },
    {
      q: "Is it safe to test a true one-rep max?",
      a: "Only if you are experienced, warmed up thoroughly and have a spotter or safety bars. For most people an estimate from a heavy set of 3 to 6 reps is safer and nearly as useful. This is general fitness information, not medical advice, so check with a doctor if you have an injury or a medical condition.",
    },
  ],
  examples: [
    {
      title: "Bench press: 80 kg for 8 reps",
      body: "Epley gives 80 × (1 + 8 ÷ 30) = 101.3 kg and Brzycki gives 80 × 36 ÷ 29 = 99.3 kg, so your max is roughly 100 kg. Training at 80% of that means working sets of about 80 kg.",
    },
  ],
  privacy: "local",
});
