import { defineTool } from "@/types/tool";

export default defineTool({
  id: "HEALTH-011",
  slug: "workout-planner",
  studio: "health",
  name: "Workout Planner",
  title: "Workout Planner – Build a Weekly Workout Routine",
  description:
    "Build a weekly workout routine for your goal: pick days, equipment and experience, edit sets, reps and weights, and see weekly sets by muscle group.",
  category: "Fitness Planning",
  priority: "P0",
  icon: "Dumbbell",
  keywords: [
    "workout planner",
    "workout routine generator",
    "weekly workout plan",
    "gym workout planner",
    "workout plan builder",
    "custom workout plan",
    "muscle building workout plan",
    "beginner workout plan",
  ],
  intro:
    "The Workout Planner builds a weekly training plan from your goal, training days, experience level, equipment and session length, then lets you edit everything in a table: exercises, sets, reps, weights and rest. Totals and charts show your weekly sets by muscle group and by day, so you can see whether the plan is balanced. Your plan is saved in this browser, and you can export it as CSV, copy it as text or print it.",
  howTo: [
    "Choose your goal, equipment, training days per week, experience level and time per session.",
    "Click Build my plan to fill the table with a starter routine.",
    "Edit any row: change exercises, sets, reps, weights or rest, or add exercises from the library.",
    "Check the totals and charts for weekly sets per muscle group. Roughly 10 to 20 sets per group is a solid range for muscle growth.",
    "Enter the weight you use each session to track volume, then export to CSV, copy the plan as text or print it.",
  ],
  faq: [
    {
      q: "How does the planner choose exercises, sets and reps?",
      a: "It picks exercises by movement pattern (squat, hinge, lunge, push, pull, arms, core) from the Exercise Library, limited to your equipment and experience level. Sets, reps and rest follow your goal: low reps and long rests for strength, 6 to 15 reps for muscle, shorter rests plus a cardio finisher for fat loss, and higher reps for endurance. The number of exercises is trimmed to fit your session time.",
    },
    {
      q: "How many days a week should I train, and what split should I use?",
      a: "The planner uses full-body sessions for 2 or 3 days, upper and lower body for 4 days, push, pull, legs plus upper and lower for 5 days, and push, pull, legs twice for 6 days. Training each muscle group about twice a week tends to work better for muscle growth than once a week.",
    },
    {
      q: "How many sets per muscle group per week do I need?",
      a: "A common rule of thumb is about 10 to 20 hard sets per muscle group per week for growth, and fewer sets to maintain what you have. Beginners often make progress on the low end. The table beside your plan shows your weekly sets for each muscle group.",
    },
    {
      q: "How do I progress from week to week?",
      a: "Use progressive overload: when you can finish every set at the top of the rep range with good form, add a little weight or a repetition next session. Log your weights in the table so you can see the change in volume (sets × reps × weight).",
    },
    {
      q: "Is my plan saved or uploaded anywhere?",
      a: "No. Your plan and settings are saved in this browser only and never leave your device. Clearing your browser data removes them, so export a CSV if you want a backup.",
    },
    {
      q: "Is this medical advice?",
      a: "No. The plans are general templates, not a prescription. If you have an injury, a medical condition, are pregnant or have not exercised in a long time, check with a doctor or qualified trainer first, start light and stop if anything hurts.",
    },
  ],
  examples: [
    {
      title: "Beginner, 3 days, full gym, 60 minutes, build muscle",
      body: "A full-body routine on Monday, Wednesday and Friday with 8 exercises per session, such as goblet squats, dumbbell bench press and seated cable rows. It comes to about 45 minutes per session and 60 sets per week.",
    },
  ],
  privacy: "local",
});
