import { notFound } from "next/navigation";
import { STUDIOS } from "@/lib/toolsData";
import StudioClientView from "./StudioClientView";

export function generateStaticParams() {
  return STUDIOS.map((studio) => ({
    slug: studio.slug,
  }));
}

export default async function StudioPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const studio = STUDIOS.find((s) => s.slug === slug);

  if (!studio) {
    notFound();
  }

  return <StudioClientView studio={studio} />;
}
