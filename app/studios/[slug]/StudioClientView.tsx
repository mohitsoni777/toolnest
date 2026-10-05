"use client";

import { useState } from "react";
import { Studio } from "@/lib/toolsData";
import StudioLayout from "@/app/components/StudioLayout";
import DeveloperStudio from "@/app/components/studios/DeveloperStudio";
import TextStudio from "@/app/components/studios/TextStudio";
import ColorCssStudio from "@/app/components/studios/ColorCssStudio";
import ConverterStudio from "@/app/components/studios/ConverterStudio";
import PdfStudio from "@/app/components/studios/PdfStudio";

interface StudioClientViewProps {
  studio: Studio;
}

export default function StudioClientView({ studio }: StudioClientViewProps) {
  const [activeToolId, setActiveToolId] = useState(studio.tools[0]?.id || "");

  const renderActiveStudioTool = () => {
    switch (studio.id) {
      case "pdf-studio":
        return <PdfStudio toolId={activeToolId} />;
      case "developer-studio":
        return <DeveloperStudio toolId={activeToolId} />;
      case "text-studio":
        return <TextStudio toolId={activeToolId} />;
      case "color-css-studio":
        return <ColorCssStudio toolId={activeToolId} />;
      case "converter-studio":
        return <ConverterStudio toolId={activeToolId} />;
      default:
        return <DeveloperStudio toolId={activeToolId} />;
    }
  };

  return (
    <StudioLayout
      studio={studio}
      activeToolId={activeToolId}
      onSelectTool={(id) => setActiveToolId(id)}
    >
      {renderActiveStudioTool()}
    </StudioLayout>
  );
}
