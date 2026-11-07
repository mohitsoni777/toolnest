import { defineTool } from "@/types/tool";

export default defineTool({
  id: "HEALTH-012",
  slug: "exercise-library",
  studio: "health",
  name: "Exercise Library",
  title: "Exercise Library – Browse Exercises by Muscle Group & Equipment",
  description:
    "Browse 70+ exercises by muscle group, equipment and level, with step-by-step form cues, coaching tips, target muscles and a favorites list.",
  category: "Fitness Resources",
  priority: "P0",
  icon: "BookOpen",
  keywords: [
    "exercise library",
    "exercise database",
    "exercises by muscle group",
    "how to do exercises",
    "gym exercise list",
    "bodyweight exercises list",
    "chest exercises",
    "leg exercises",
  ],
  intro:
    "The Exercise Library is a searchable guide to more than 70 strength and conditioning exercises. Filter by muscle group (chest, back, shoulders, arms, legs, core, full body and cardio), by equipment, by level and by type, then open any exercise for step-by-step form cues, a coaching tip and the muscles it works. Star the ones you like and copy or download your favorites to build a routine.",
  howTo: [
    "Search by name, muscle or equipment, or tap a muscle group to narrow the list.",
    "Use the equipment, level and type filters, for example bodyweight beginner exercises for a home workout.",
    "Open How to do it on a card to read the steps, the coaching tip and the secondary muscles.",
    "Tap the star to save an exercise to your favorites, then copy the list or download it as a CSV file.",
    "Take your favorites to the Workout Planner to put them into a weekly routine.",
  ],
  faq: [
    {
      q: "How are the exercises organized?",
      a: "Each exercise belongs to one muscle group: chest, back, shoulders, arms, legs (including glutes and calves), core, full body or cardio. It also has an equipment type, a level, and a type: compound exercises use several joints and muscle groups, isolation exercises focus on one, and cardio exercises raise your heart rate.",
    },
    {
      q: "What do beginner, intermediate and advanced mean?",
      a: "Beginner exercises are easy to learn with light loads and low skill demands. Intermediate ones need more strength, balance or technique, such as barbell lifts and pull-ups. Advanced exercises, such as parallel bar dips, take the most strength and body control. Anyone can start with a lighter variation.",
    },
    {
      q: "What is the difference between compound and isolation exercises?",
      a: "Compound exercises like squats, rows and presses train several muscles at once and let you lift heavier, so they form the base of most programs. Isolation exercises like curls and lateral raises target a single muscle and are used to add volume where you need it.",
    },
    {
      q: "Are the instructions enough to learn an exercise safely?",
      a: "They are general technique cues for healthy adults, written to help you get started. Begin with light weights, move slowly, and stop if you feel sharp or joint pain. A qualified coach can check your form in person, and anyone with an injury or medical condition should ask a doctor first. This is not medical advice.",
    },
    {
      q: "Are my favorites saved or uploaded?",
      a: "Favorites are saved in this browser only and are never uploaded. Clearing your browser data removes them, so download the favorites CSV if you want a backup.",
    },
  ],
  privacy: "local",
});
