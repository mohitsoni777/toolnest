"use client";

import { Tool } from "@/lib/toolsData";
import ToolLayout from "@/app/components/ToolLayout";
import DeveloperStudio from "@/app/components/studios/DeveloperStudio";
import TextStudio from "@/app/components/studios/TextStudio";
import ColorCssStudio from "@/app/components/studios/ColorCssStudio";
import ConverterStudio from "@/app/components/studios/ConverterStudio";
import PdfStudio from "@/app/components/studios/PdfStudio";

interface ToolClientViewProps {
  tool: Tool;
  relatedTools: Tool[];
}

export default function ToolClientView({ tool, relatedTools }: ToolClientViewProps) {
  const renderToolComponent = () => {
    switch (tool.studioId) {
      case "pdf-studio":
        return <PdfStudio toolId={tool.id} />;
      case "developer-studio":
        return <DeveloperStudio toolId={tool.id} />;
      case "text-studio":
        return <TextStudio toolId={tool.id} />;
      case "color-css-studio":
        return <ColorCssStudio toolId={tool.id} />;
      case "converter-studio":
        return <ConverterStudio toolId={tool.id} />;
      default:
        return <DeveloperStudio toolId={tool.id} />;
    }
  };

  return (
    <ToolLayout tool={tool} relatedTools={relatedTools}>
      {renderToolComponent()}
    </ToolLayout>
  );
}
