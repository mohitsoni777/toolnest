import { defineTool } from "@/types/tool";

export default defineTool({
  id: "CALC-004",
  slug: "average-calculator",
  studio: "calculator",
  name: "Average Calculator",
  title: "Average Calculator – Mean, Median, Mode & Weighted Average",
  description:
    "Find the average (mean), median, mode, sum and range of a list of numbers, or a weighted average for grades, with steps and a saved result history.",
  category: "Statistics",
  priority: "P0",
  icon: "Sigma",
  keywords: [
    "average calculator",
    "mean calculator",
    "weighted average calculator",
    "calculate average of numbers",
    "grade average calculator",
    "median and mode calculator",
    "average of a list of numbers",
  ],
  intro:
    "The average calculator finds the arithmetic mean of a list of numbers and, at the same time, their sum, count, median, mode, minimum, maximum and range. Switch to weighted average when some values should count for more than others, such as exam scores with different weights or course grades with credit hours. It shows the formula with your numbers filled in, rounds to the number of decimals you choose, and keeps a history of saved results on your device so you can compare them or load the numbers back.",
  howTo: [
    "Choose Simple average or Weighted average at the top of the inputs.",
    "Type or paste your numbers separated by commas, spaces or new lines. For a weighted average, write one \"value, weight\" pair per line, for example 85, 30.",
    "Read the average at the top, with the median, mode, sum and range beneath it, and pick how many decimal places to show.",
    "Check the step-by-step box and, for weighted averages, the table that shows how much each value contributes.",
    "Press Save to history to keep a result. Use Load next to a saved result to bring its numbers back into the calculator.",
  ],
  faq: [
    {
      q: "What is the difference between mean, median and mode?",
      a: "The mean (the usual average) is the sum divided by the count. The median is the middle value of the sorted list, and the mode is the value that appears most often. For 2, 3, 3, 4, 28 the mean is 8 but the median and mode are both 3, which shows how one large number pulls the mean upwards.",
    },
    {
      q: "How do I calculate a weighted average?",
      a: "Multiply each value by its weight, add up the products, and divide by the total of the weights. Scores of 85, 92 and 78 with weights 30, 20 and 50 give (85 × 30 + 92 × 20 + 78 × 50) ÷ 100 = 82.9, while the plain average would be 85.",
    },
    {
      q: "Do the weights have to add up to 100?",
      a: "No. The calculator divides by the total weight, so percentages, credit hours, hours worked or any other non-negative numbers work. Only the proportions between the weights matter, and a weight of zero simply leaves that value out.",
    },
    {
      q: "What does the mode show if there are ties or no repeats?",
      a: "If several values appear equally often, all of them are listed. If every value is different, the mode shows None, because no value repeats.",
    },
    {
      q: "Can I paste numbers that contain thousands separators?",
      a: "Commas separate numbers in this calculator, so write 1250 rather than 1,250. If the input contains something like 1,250 the tool warns you, because it would be read as the two numbers 1 and 250. Use a dot for decimals.",
    },
    {
      q: "Is my data uploaded or saved anywhere?",
      a: "Your inputs and saved results stay in this browser's local storage on this device. Nothing is sent to a server, and the Clear button next to Result history deletes the saved list.",
    },
  ],
  examples: [
    { title: "Simple average", body: "12, 15, 18, 22 and 30 add up to 97. The mean is 97 ÷ 5 = 19.4, the median is 18, and the range is 30 − 12 = 18. There is no mode because no number repeats." },
    { title: "Weighted grades", body: "Homework 85 (30%), project 92 (20%) and final exam 78 (50%) give a weighted average of 82.9. Counting every score equally would give 85." },
  ],
  privacy: "local",
});
