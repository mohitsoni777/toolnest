import { defineTool } from "@/types/tool";

export default defineTool({
  id: "LEGAL-004",
  slug: "employment-agreement-template",
  studio: "legal",
  name: "Employment Agreement Template",
  title: "Employment Agreement Template – Free Employment Contract",
  description:
    "Create an employment agreement with position, salary, probation, leave, policies, confidentiality and termination terms. Wording adapts to India, the US and the UK.",
  category: "HR Legal",
  priority: "P0",
  icon: "BriefcaseBusiness",
  keywords: [
    "employment agreement template",
    "employment contract template",
    "employment contract india",
    "free employment contract",
    "employee agreement generator",
    "job contract format",
    "full time employment agreement",
    "fixed term employment contract",
  ],
  intro:
    "An employment agreement sets out the terms between an employer and an employee: the role and duties, pay, working hours, probation, leave, benefits, company policies, confidentiality, ownership of work, and how either side can end the job. This template builds a complete numbered agreement from your answers, with permanent, part-time and fixed-term options and wording that follows the governing law you choose, for example gratuity and provident fund references for India or at-will employment for the United States.",
  howTo: [
    "Enter the employer and the employee, and the agreement date.",
    "Fill in the position: job title, reporting line, start date, work location, hours, probation and main responsibilities.",
    "Set the pay (annual, monthly or hourly), leave, benefits and the company policies the employee must follow.",
    "Choose the protections you want: confidentiality, ownership of work, personal data, non-solicitation and, where your law allows it, a non-compete.",
    "Pick the governing law, check the live preview, then download it as Word or PDF, or print it for signing.",
  ],
  faq: [
    {
      q: "What is the difference between an employment agreement and an offer letter?",
      a: "An offer letter invites a candidate to join and states the headline terms, such as title, pay and start date. The employment agreement is the full contract that covers probation, leave, confidentiality, ownership of work and termination in detail. Many employers send the offer letter first and the agreement to sign on joining.",
    },
    {
      q: "Can I include a non-compete clause?",
      a: "Only where your law allows it. Post-employment non-competes are generally unenforceable in India and are void in California, and many other places restrict them. The non-compete and non-solicitation options are off by default, and when you turn them on they apply only to the extent the governing law permits.",
    },
    {
      q: "What does at-will employment mean?",
      a: "In most US states, at-will employment means the employer or the employee can end the job at any time, with or without cause or notice. When you choose a US governing law and a non-fixed-term job, the agreement uses at-will wording and asks for notice only as a courtesy.",
    },
    {
      q: "How long should probation and notice periods be?",
      a: "There is no single rule. In India, probation is commonly three to six months and notice periods 30 to 90 days. Some countries set statutory minimum notice, for example the United Kingdom. Choose periods that fit the role and check what your local law requires.",
    },
    {
      q: "Does the template calculate provident fund, gratuity or taxes?",
      a: "No. For India the agreement refers to statutory benefits such as provident fund, gratuity and employee state insurance where they apply, and says tax is deducted as the law requires. It does not calculate them, so confirm the amounts with your payroll or tax adviser.",
    },
    {
      q: "Is my information uploaded anywhere?",
      a: "No. The agreement is built in your browser. Your answers are saved only on this device so you can return and edit them, and the Reset button clears them.",
    },
  ],
  examples: [
    {
      title: "Salary wording",
      body: "A gross annual salary of INR 12,00,000 paid monthly appears as: INR 12,00,000 (twelve lakh Indian rupees) per year, paid once a month, in arrears by bank transfer.",
    },
  ],
  privacy: "local",
});
