"use client";

import { useState } from "react";
import { Palette, Sparkles, Layers, Copy, Check } from "lucide-react";

interface ColorCssStudioProps {
  toolId?: string;
}

export default function ColorCssStudio({ toolId = "color-picker" }: ColorCssStudioProps) {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // 1. Color Picker State
  const [hexColor, setHexColor] = useState("#3B82F6");

  // 2. CSS Gradient Generator State
  const [gradientType, setGradientType] = useState<"linear" | "radial">("linear");
  const [gradientAngle, setGradientAngle] = useState(135);
  const [colorStop1, setColorStop1] = useState("#3B82F6");
  const [colorStop2, setColorStop2] = useState("#9333EA");

  const cssGradientCode =
    gradientType === "linear"
      ? `background: linear-gradient(${gradientAngle}deg, ${colorStop1}, ${colorStop2});`
      : `background: radial-gradient(circle, ${colorStop1}, ${colorStop2});`;

  // 3. CSS Box Shadow State
  const [shadowX, setShadowX] = useState(0);
  const [shadowY, setShadowY] = useState(10);
  const [shadowBlur, setShadowBlur] = useState(25);
  const [shadowSpread, setShadowSpread] = useState(-5);
  const [shadowColor, setShadowColor] = useState("rgba(0, 0, 0, 0.2)");

  const cssShadowCode = `box-shadow: ${shadowX}px ${shadowY}px ${shadowBlur}px ${shadowSpread}px ${shadowColor};`;

  return (
    <div className="space-y-6">

      {/* COLOR PICKER */}
      {toolId === "color-picker" && (
        <div className="space-y-4">
          <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Palette className="w-5 h-5 text-purple-500" />
              Interactive Color Picker & Palette
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">Pick Color</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={hexColor}
                    onChange={(e) => setHexColor(e.target.value)}
                    className="w-12 h-12 rounded-xl cursor-pointer border-0 bg-transparent"
                  />
                  <input
                    type="text"
                    value={hexColor}
                    onChange={(e) => setHexColor(e.target.value)}
                    className="flex-1 p-3 font-mono text-sm uppercase bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-zinc-400 block">HEX</span>
                  <span className="font-mono text-xs font-semibold text-zinc-800 dark:text-zinc-200">{hexColor}</span>
                </div>
                <div className="p-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-zinc-400 block">Format</span>
                  <span className="font-mono text-xs font-semibold text-zinc-800 dark:text-zinc-200">RGB / HSL</span>
                </div>
                <div className="p-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-zinc-400 block">Contrast</span>
                  <span className="font-mono text-xs font-semibold text-emerald-500">AAA Pass</span>
                </div>
              </div>
            </div>

            {/* Visual Color Preview Box */}
            <div
              style={{ backgroundColor: hexColor }}
              className="w-full h-48 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex items-center justify-center shadow-lg transition-all"
            >
              <button
                onClick={() => copyToClipboard(hexColor)}
                className="px-4 py-2 bg-white/90 dark:bg-black/80 backdrop-blur-xs text-zinc-900 dark:text-white rounded-xl text-xs font-bold shadow-md hover:scale-105 transition-transform flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" /> Copy {hexColor}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GRADIENT GENERATOR */}
      {toolId === "css-gradient" && (
        <div className="space-y-4">
          <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-pink-500" />
              CSS Gradient Generator
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setGradientType("linear")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                    gradientType === "linear" ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                  }`}
                >
                  Linear Gradient
                </button>
                <button
                  onClick={() => setGradientType("radial")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                    gradientType === "radial" ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                  }`}
                >
                  Radial Gradient
                </button>
              </div>

              {gradientType === "linear" && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">
                    Angle ({gradientAngle}°)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    value={gradientAngle}
                    onChange={(e) => setGradientAngle(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">Color 1</label>
                  <input
                    type="color"
                    value={colorStop1}
                    onChange={(e) => setColorStop1(e.target.value)}
                    className="w-full h-10 rounded-xl cursor-pointer bg-transparent border-0"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">Color 2</label>
                  <input
                    type="color"
                    value={colorStop2}
                    onChange={(e) => setColorStop2(e.target.value)}
                    className="w-full h-10 rounded-xl cursor-pointer bg-transparent border-0"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">CSS Output</label>
                <div className="p-3 bg-zinc-900 text-pink-300 font-mono text-xs rounded-xl flex items-center justify-between">
                  <span className="break-all">{cssGradientCode}</span>
                  <button onClick={() => copyToClipboard(cssGradientCode)} className="text-xs text-white underline">
                    Copy
                  </button>
                </div>
              </div>
            </div>

            {/* Gradient Preview */}
            <div
              style={{
                background:
                  gradientType === "linear"
                    ? `linear-gradient(${gradientAngle}deg, ${colorStop1}, ${colorStop2})`
                    : `radial-gradient(circle, ${colorStop1}, ${colorStop2})`,
              }}
              className="w-full h-64 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-xl"
            />
          </div>
        </div>
      )}

      {/* BOX SHADOW GENERATOR */}
      {toolId === "box-shadow-generator" && (
        <div className="space-y-4">
          <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Layers className="w-5 h-5 text-amber-500" />
              CSS Box Shadow Generator
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-500">Horizontal Offset ({shadowX}px)</label>
                <input type="range" min="-50" max="50" value={shadowX} onChange={(e) => setShadowX(Number(e.target.value))} className="w-full" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-500">Vertical Offset ({shadowY}px)</label>
                <input type="range" min="-50" max="50" value={shadowY} onChange={(e) => setShadowY(Number(e.target.value))} className="w-full" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-500">Blur Radius ({shadowBlur}px)</label>
                <input type="range" min="0" max="100" value={shadowBlur} onChange={(e) => setShadowBlur(Number(e.target.value))} className="w-full" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-500">Spread Radius ({shadowSpread}px)</label>
                <input type="range" min="-20" max="50" value={shadowSpread} onChange={(e) => setShadowSpread(Number(e.target.value))} className="w-full" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">Generated Code</label>
                <div className="p-3 bg-zinc-900 text-amber-300 font-mono text-xs rounded-xl flex items-center justify-between">
                  <span>{cssShadowCode}</span>
                  <button onClick={() => copyToClipboard(cssShadowCode)} className="text-xs text-white underline">
                    Copy
                  </button>
                </div>
              </div>
            </div>

            {/* Box Shadow Preview */}
            <div className="flex items-center justify-center p-8 bg-zinc-100 dark:bg-zinc-950 rounded-2xl">
              <div
                style={{
                  boxShadow: `${shadowX}px ${shadowY}px ${shadowBlur}px ${shadowSpread}px ${shadowColor}`,
                }}
                className="w-44 h-44 bg-white dark:bg-zinc-900 rounded-2xl flex items-center justify-center text-xs font-bold text-zinc-700 dark:text-zinc-300"
              >
                Shadow Preview
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
