import { defineTool } from "@/types/tool";

export default defineTool({
  id: "LEGAL-011",
  slug: "disclaimer-generator",
  studio: "legal",
  name: "Disclaimer Generator",
  title: "Disclaimer Generator – Free Website, App & Blog Disclaimer",
  description:
    "Create a disclaimer for your website, app, blog or service: general, medical, legal, financial, earnings, affiliate and testimonial disclaimers. Free, private, no signup.",
  category: "Website Legal",
  priority: "P0",
  icon: "TriangleAlert",
  keywords: [
    "disclaimer generator",
    "website disclaimer template",
    "blog disclaimer generator",
    "app disclaimer",
    "medical disclaimer template",
    "affiliate disclaimer",
    "earnings disclaimer",
    "free disclaimer generator",
  ],
  intro:
    "A disclaimer tells visitors what your website, app, blog or service does and does not promise. This generator builds a clear, numbered disclaimer for the platform you choose and the situations that apply to you: general information and no warranties, professional advice (legal, medical, fitness, financial, tax), no guarantee of results or earnings, testimonials, affiliate and sponsored content, external links, user comments, copyright and a limitation of liability that keeps legal consumer rights intact.",
  howTo: [
    "Enter your business name, website address, contact email and effective date, and choose whether the disclaimer is for a website, app, blog or service business.",
    "Keep the core disclaimers you need: general information, limitation of liability, external links and copyright.",
    "Switch on the kinds of professional information your content covers, such as medical, legal, financial or tax.",
    "Add marketing disclaimers if they apply: results and earnings, testimonials, affiliate links, sponsored content and user comments.",
    "Review the live preview, then download the disclaimer as Word, PDF, HTML or Markdown, or copy it into your site.",
  ],
  faq: [
    {
      q: "Does a disclaimer protect me from all liability?",
      a: "No. A disclaimer can warn visitors and limit what you promise, but it cannot remove liability the law imposes, such as for fraud, for death or personal injury caused by negligence, or under consumer protection rules. The generated limitation of liability says this, and it works best alongside accurate content and good practice.",
    },
    {
      q: "Do I need an affiliate disclosure?",
      a: "If you earn money from links or from free products, advertising rules in many countries expect a clear disclosure near the recommendation, for example the US Federal Trade Commission's endorsement rules and advertising codes in India and the UK. The affiliate section covers the wording, but you should also place a short note next to the links themselves.",
    },
    {
      q: "Is a medical or financial disclaimer enough to give advice?",
      a: "No. A disclaimer states that your content is general information. It does not give you permission to practice medicine, law or investment advice. Regulated advice normally needs the proper registration or qualification, so if you offer it, check the rules where you operate.",
    },
    {
      q: "What is the difference between a disclaimer and terms and conditions?",
      a: "A disclaimer states what you do not promise or are not responsible for. Terms and conditions set the rules for using your service, such as accounts, payments and acceptable use. Many sites publish both, and a privacy policy as well.",
    },
    {
      q: "Where should I put the disclaimer on my site?",
      a: "Link it from the footer of every page, and repeat key warnings where they matter, for example a health warning on a health article or an earnings note on a sales page. A disclaimer hidden in a place no one sees carries little weight.",
    },
    {
      q: "Is my information uploaded anywhere?",
      a: "No. The disclaimer is built in your browser. Your answers are saved only on this device so you can return and edit them, and the Reset button clears them.",
    },
  ],
  privacy: "local",
});
