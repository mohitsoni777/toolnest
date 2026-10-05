import { notFound } from "next/navigation";
import { ALL_TOOLS } from "@/lib/toolsData";
import ToolClientView from "./ToolClientView";

export function generateStaticParams() {
  return ALL_TOOLS.map((t) => ({
    slug: t.slug,
  }));
}

export default async function ToolPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = ALL_TOOLS.find((t) => t.slug === slug);

  if (!tool) {
    notFound();
  }

  const related = ALL_TOOLS.filter(
    (t) => t.studioId === tool.studioId && t.id !== tool.id
  );

  return <ToolClientView tool={tool} relatedTools={related} />;
}
