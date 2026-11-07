import { defineTool } from "@/types/tool";

export default defineTool({
  id: "CALC-025",
  slug: "time-duration-calculator",
  studio: "calculator",
  name: "Time Duration Calculator",
  title: "Time Duration Calculator – Hours, Minutes & Overnight Shifts",
  description:
    "Calculate the time between a start and an end time in hours, minutes and seconds, with overnight support, an unpaid break and decimal hours for timesheets.",
  category: "Time",
  priority: "P0",
  icon: "Timer",
  keywords: [
    "time duration calculator",
    "hours between two times",
    "time difference calculator",
    "calculate hours worked",
    "overnight shift calculator",
    "time between two times",
    "work hours calculator",
    "decimal hours calculator",
  ],
  intro:
    "Enter a start time and an end time to see the duration in hours, minutes and seconds, plus total minutes, total seconds and decimal hours. If the end time is earlier than the start time, the calculator treats it as the next day, so overnight shifts such as 22:00 to 06:00 work. Add an unpaid break to get paid hours, optional seconds for precise timings, and extra full days for spans longer than 24 hours. It is useful for timesheets, shift lengths, study and training logs, and any time difference within a day or two.",
  howTo: [
    "Enter the start time and the end time. Add seconds in the optional boxes if you need that precision.",
    "Choose what happens if the end time is earlier than the start time: treat it as the next day (overnight), or show an error to catch typing mistakes.",
    "For a span longer than 24 hours, enter the number of extra full days. For paid time, enter the unpaid break in minutes.",
    "Read the duration in hours, minutes and seconds, then the decimal hours, total minutes, total seconds and clock format.",
    "Open the step-by-step box to see the subtraction, and use Copy results to take the answers with you.",
  ],
  faq: [
    {
      q: "How do I calculate the time between two times?",
      a: "Subtract the start time from the end time. 17:30 − 09:00 is 8 hours 30 minutes. If the end time is earlier than the start, add 24 hours first: from 22:00 to 06:00 is 6 hours + 2 hours = 8 hours.",
    },
    {
      q: "How does the overnight option work?",
      a: "When the end time is earlier than the start time, the calculator assumes the end is on the next day and adds 24 hours. If the span is longer than a day, enter the extra full days. Choose Show an error instead if you want to be warned when the end time looks too early.",
    },
    {
      q: "What if the start and end times are the same?",
      a: "The duration is zero. If you meant exactly 24 hours, enter 1 in Extra full days.",
    },
    {
      q: "How do I get decimal hours for payroll?",
      a: "Divide the minutes by 60 and add the hours: 8 hours 25 minutes is 8 + 25 ÷ 60 = 8.4167 hours. The calculator shows this directly, after subtracting any unpaid break you entered.",
    },
    {
      q: "Does it handle daylight saving time changes?",
      a: "No. It works with clock times only, not dates, so a shift that crosses a daylight saving change is one hour longer or shorter in real elapsed time than the clock difference shows. Adjust the extra hour by hand if that matters for your payroll.",
    },
    {
      q: "Can the duration be longer than 24 hours?",
      a: "Yes. Add extra full days. For example, 22:00 on Monday to 06:00 on Wednesday is an overnight span of 8 hours plus 1 extra day, which is 32 hours, shown as 32:00:00.",
    },
  ],
  examples: [
    { title: "A work day", body: "09:00 to 17:30 is 8 hours 30 minutes, which is 8.5 decimal hours or 510 minutes. With a 30-minute unpaid break it is 8 hours." },
    { title: "Overnight shift", body: "22:00 to 06:00 is 8 hours: 2 hours until midnight plus 6 hours after it." },
  ],
  privacy: "local",
});
