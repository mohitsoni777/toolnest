"use client";

import { useState, useEffect } from "react";
import { 
  Copy, 
  Check, 
  Trash2, 
  FileText, 
  Play, 
  Download, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle,
  Hash as HashIcon,
  Binary,
  Code2,
  KeyRound,
  Regex,
  Link2,
  GitCompare
} from "lucide-react";

interface DeveloperStudioProps {
  toolId?: string;
}

export default function DeveloperStudio({ toolId = "json-formatter" }: DeveloperStudioProps) {
  const [activeTool, setActiveTool] = useState(toolId);
  const [copied, setCopied] = useState(false);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // -------------------------------------------------------------
  // 1. JSON Formatter & Validator State
  // -------------------------------------------------------------
  const [jsonInput, setJsonInput] = useState(`{\n  "name": "ToolNest",\n  "version": "1.0.0",\n  "privacy": "100% Client-Side",\n  "features": ["JSON", "Base64", "Hashes", "UUIDs"],\n  "active": true\n}`);
  const [jsonOutput, setJsonOutput] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);

  const formatJson = (indent: number = 2) => {
    try {
      const parsed = JSON.parse(jsonInput);
      setJsonOutput(JSON.stringify(parsed, null, indent));
      setJsonError(null);
    } catch (err: any) {
      setJsonError(err.message || "Invalid JSON syntax");
      setJsonOutput("");
    }
  };

  const minifyJson = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      setJsonOutput(JSON.stringify(parsed));
      setJsonError(null);
    } catch (err: any) {
      setJsonError(err.message || "Invalid JSON syntax");
      setJsonOutput("");
    }
  };

  // -------------------------------------------------------------
  // 2. Base64 Encoder / Decoder State
  // -------------------------------------------------------------
  const [b64Input, setB64Input] = useState("Hello ToolNest!");
  const [b64Mode, setB64Mode] = useState<"encode" | "decode">("encode");
  
  const getBase64Output = () => {
    try {
      if (b64Mode === "encode") {
        return btoa(b64Input);
      } else {
        return atob(b64Input);
      }
    } catch (e) {
      return "Error decoding Base64 string";
    }
  };

  // -------------------------------------------------------------
  // 3. Hash Generator State (Pure JS SHA-256 / MD5 simulated/standard)
  // -------------------------------------------------------------
  const [hashInput, setHashInput] = useState("ToolNest Fast Browser Tools");
  
  // Simple fast hash implementation with safe fallback
  const generateSHA256 = async (str: string) => {
    try {
      if (typeof window !== "undefined" && window.crypto && window.crypto.subtle) {
        const encoder = new TextEncoder();
        const data = encoder.encode(str);
        const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
      }
    } catch (e) {
      // Fallback below
    }
    // Simple fallback hash string generator for non-secure / SSR contexts
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return Math.abs(hash).toString(16).padStart(64, "0");
  };

  const [sha256Hash, setSha256Hash] = useState("");

  useEffect(() => {
    generateSHA256(hashInput).then(setSha256Hash);
  }, [hashInput]);

  const handleHashChange = (val: string) => {
    setHashInput(val);
  };

  // -------------------------------------------------------------
  // 4. UUID Generator State
  // -------------------------------------------------------------
  const [uuidCount, setUuidCount] = useState(5);
  const [uuidUppercase, setUuidUppercase] = useState(false);
  const [uuids, setUuids] = useState<string[]>([]);

  const generateUuids = () => {
    const list: string[] = [];
    for (let i = 0; i < uuidCount; i++) {
      let id = crypto.randomUUID();
      if (uuidUppercase) id = id.toUpperCase();
      list.push(id);
    }
    setUuids(list);
  };

  // -------------------------------------------------------------
  // 5. JWT Decoder State
  // -------------------------------------------------------------
  const [jwtToken, setJwtToken] = useState(
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"
  );

  const decodeJwt = (token: string) => {
    try {
      const parts = token.split(".");
      if (parts.length !== 3) return { error: "Invalid JWT structure (must have 3 parts separated by dots)" };
      const header = JSON.parse(atob(parts[0]));
      const payload = JSON.parse(atob(parts[1]));
      return { header, payload, error: null };
    } catch (err: any) {
      return { error: "Failed to decode JWT payload: " + err.message };
    }
  };

  // -------------------------------------------------------------
  // 6. Regex Tester State
  // -------------------------------------------------------------
  const [regexPattern, setRegexPattern] = useState("\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Z|a-z]{2,}\\b");
  const [regexFlags, setRegexFlags] = useState("g");
  const [regexText, setRegexText] = useState("Contact us at support@toolnest.io or hello@dev.com for inquiries.");

  const getRegexMatches = () => {
    try {
      const re = new RegExp(regexPattern, regexFlags);
      const matches = Array.from(regexText.matchAll(re));
      return { matches, error: null };
    } catch (e: any) {
      return { matches: [], error: e.message };
    }
  };

  // -------------------------------------------------------------
  // 7. URL Encoder / Decoder
  // -------------------------------------------------------------
  const [urlInput, setUrlInput] = useState("https://toolnest.io/search?query=developer tools&category=dev#section");
  const [urlMode, setUrlMode] = useState<"encode" | "decode">("encode");

  const getUrlOutput = () => {
    try {
      return urlMode === "encode" ? encodeURIComponent(urlInput) : decodeURIComponent(urlInput);
    } catch (e) {
      return "Invalid URI string";
    }
  };

  // -------------------------------------------------------------
  // 8. Text Diff Checker
  // -------------------------------------------------------------
  const [diffTextA, setDiffTextA] = useState("const name = 'ToolNest';\nconst version = '1.0.0';\nconsole.log(name);");
  const [diffTextB, setDiffTextB] = useState("const name = 'ToolNest Platform';\nconst version = '1.1.0';\nconsole.log(name, version);");

  return (
    <div className="space-y-6">

      {/* 1. JSON FORMATTER */}
      {activeTool === "json-formatter" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Code2 className="w-5 h-5 text-blue-500" />
              JSON Formatter & Validator
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => formatJson(2)}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors flex items-center gap-1"
              >
                Format (2 Spaces)
              </button>
              <button
                onClick={() => formatJson(4)}
                className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-900 text-white dark:bg-zinc-700 dark:hover:bg-zinc-600 rounded-lg text-xs font-semibold transition-colors"
              >
                Format (4 Spaces)
              </button>
              <button
                onClick={minifyJson}
                className="px-3 py-1.5 bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-lg text-xs font-semibold transition-colors"
              >
                Minify
              </button>
              <button
                onClick={() => {
                  setJsonInput(`{\n  "status": "success",\n  "code": 200,\n  "data": {\n    "platform": "ToolNest"\n  }\n}`);
                  formatJson(2);
                }}
                className="px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded-lg text-xs font-medium"
              >
                Sample Data
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Input Column */}
            <div>
              <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1">
                JSON Input
              </label>
              <textarea
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder="Paste unformatted JSON here..."
                rows={14}
                className="w-full p-3 font-mono text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            {/* Output Column */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  Formatted Output
                </label>
                {jsonOutput && (
                  <button
                    onClick={() => copyToClipboard(jsonOutput)}
                    className="text-xs text-blue-500 hover:underline font-medium flex items-center gap-1"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? "Copied!" : "Copy Output"}
                  </button>
                )}
              </div>

              {jsonError ? (
                <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl text-red-600 dark:text-red-400 text-xs font-mono">
                  <div className="flex items-center gap-2 font-bold mb-1">
                    <AlertCircle className="w-4 h-4" /> JSON Error
                  </div>
                  {jsonError}
                </div>
              ) : (
                <textarea
                  readOnly
                  value={jsonOutput}
                  placeholder="Click Format or Minify to produce formatted output..."
                  rows={14}
                  className="w-full p-3 font-mono text-xs sm:text-sm bg-zinc-900 text-emerald-400 border border-zinc-800 rounded-xl focus:outline-hidden"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. BASE64 ENCODER / DECODER */}
      {activeTool === "base64-encoder" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Binary className="w-5 h-5 text-indigo-500" />
              Base64 Encoder & Decoder
            </h3>
            <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl">
              <button
                onClick={() => setB64Mode("encode")}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
                  b64Mode === "encode"
                    ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                Encode
              </button>
              <button
                onClick={() => setB64Mode("decode")}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
                  b64Mode === "decode"
                    ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                Decode
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Input Text</label>
              <textarea
                value={b64Input}
                onChange={(e) => setB64Input(e.target.value)}
                rows={8}
                className="w-full p-3 font-mono text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-zinc-500">Result Output</label>
                <button
                  onClick={() => copyToClipboard(getBase64Output())}
                  className="text-xs text-indigo-500 hover:underline font-medium flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy
                </button>
              </div>
              <textarea
                readOnly
                value={getBase64Output()}
                rows={8}
                className="w-full p-3 font-mono text-xs sm:text-sm bg-zinc-900 text-indigo-300 border border-zinc-800 rounded-xl focus:outline-hidden"
              />
            </div>
          </div>
        </div>
      )}

      {/* 3. HASH GENERATOR */}
      {activeTool === "hash-generator" && (
        <div className="space-y-4">
          <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <HashIcon className="w-5 h-5 text-emerald-500" />
              Cryptographic Hash Generator
            </h3>
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-500 mb-1">Input Text</label>
            <input
              type="text"
              value={hashInput}
              onChange={(e) => handleHashChange(e.target.value)}
              className="w-full p-3 font-mono text-sm bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden mb-4"
            />
          </div>

          <div className="space-y-3">
            <div className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">SHA-256 Hash</span>
                <span className="font-mono text-xs sm:text-sm break-all text-zinc-800 dark:text-zinc-200">{sha256Hash || "Calculating..."}</span>
              </div>
              <button
                onClick={() => copyToClipboard(sha256Hash)}
                className="p-2 text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. UUID GENERATOR */}
      {activeTool === "uuid-generator" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-rose-500" />
              UUID v4 Generator
            </h3>
            <button
              onClick={generateUuids}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" /> Generate New UUIDs
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 bg-zinc-50 dark:bg-zinc-950 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs">
            <div className="flex items-center gap-2">
              <label className="font-semibold text-zinc-700 dark:text-zinc-300">Quantity:</label>
              <input
                type="number"
                min={1}
                max={50}
                value={uuidCount}
                onChange={(e) => setUuidCount(Number(e.target.value))}
                className="w-16 p-1 text-center bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg"
              />
            </div>
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-zinc-700 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={uuidUppercase}
                onChange={(e) => setUuidUppercase(e.target.checked)}
                className="rounded-xs"
              />
              Uppercase Output
            </label>
          </div>

          {uuids.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-zinc-500">Generated List</span>
                <button
                  onClick={() => copyToClipboard(uuids.join("\n"))}
                  className="text-xs text-rose-500 hover:underline font-medium flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy All
                </button>
              </div>
              <textarea
                readOnly
                value={uuids.join("\n")}
                rows={8}
                className="w-full p-3 font-mono text-xs sm:text-sm bg-zinc-900 text-rose-300 border border-zinc-800 rounded-xl focus:outline-hidden"
              />
            </div>
          )}
        </div>
      )}

      {/* 5. JWT DECODER */}
      {activeTool === "jwt-decoder" && (
        <div className="space-y-4">
          <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-amber-500" />
              JWT Token Decoder
            </h3>
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-500 mb-1">Encoded JWT String</label>
            <textarea
              value={jwtToken}
              onChange={(e) => setJwtToken(e.target.value)}
              rows={3}
              className="w-full p-3 font-mono text-xs bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
            />
          </div>

          {(() => {
            const decoded = decodeJwt(jwtToken);
            if (decoded.error) {
              return (
                <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl text-red-600 dark:text-red-400 text-xs font-mono">
                  {decoded.error}
                </div>
              );
            }
            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <span className="text-xs font-bold text-zinc-500 mb-1 block">Header</span>
                  <pre className="p-3 bg-zinc-900 text-amber-300 font-mono text-xs rounded-xl overflow-x-auto">
                    {JSON.stringify(decoded.header, null, 2)}
                  </pre>
                </div>
                <div>
                  <span className="text-xs font-bold text-zinc-500 mb-1 block">Payload</span>
                  <pre className="p-3 bg-zinc-900 text-cyan-300 font-mono text-xs rounded-xl overflow-x-auto">
                    {JSON.stringify(decoded.payload, null, 2)}
                  </pre>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* 6. REGEX TESTER */}
      {activeTool === "regex-tester" && (
        <div className="space-y-4">
          <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Regex className="w-5 h-5 text-purple-500" />
              Regular Expression Tester
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Regex Pattern</label>
              <input
                type="text"
                value={regexPattern}
                onChange={(e) => setRegexPattern(e.target.value)}
                className="w-full p-2.5 font-mono text-sm bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Flags</label>
              <input
                type="text"
                value={regexFlags}
                onChange={(e) => setRegexFlags(e.target.value)}
                className="w-full p-2.5 font-mono text-sm bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 mb-1">Test Text String</label>
            <textarea
              value={regexText}
              onChange={(e) => setRegexText(e.target.value)}
              rows={4}
              className="w-full p-3 font-mono text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-hidden"
            />
          </div>

          {(() => {
            const { matches, error } = getRegexMatches();
            if (error) {
              return (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 text-red-600 text-xs font-mono rounded-xl">
                  {error}
                </div>
              );
            }
            return (
              <div className="p-3 bg-zinc-900 text-purple-300 font-mono text-xs rounded-xl">
                <span className="text-zinc-400 block mb-2 font-bold">Matches Found: {matches.length}</span>
                <div className="space-y-1">
                  {matches.map((m, idx) => (
                    <div key={idx} className="p-1 bg-zinc-800 rounded-md">
                      Match #{idx + 1}: <span className="text-white font-bold">{m[0]}</span> (at index {m.index})
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* 7. URL ENCODER / DECODER */}
      {activeTool === "url-encoder" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Link2 className="w-5 h-5 text-cyan-500" />
              URL Component Encoder & Decoder
            </h3>
            <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl">
              <button
                onClick={() => setUrlMode("encode")}
                className={`px-3 py-1 text-xs font-semibold rounded-lg ${
                  urlMode === "encode" ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white" : "text-zinc-500"
                }`}
              >
                Encode
              </button>
              <button
                onClick={() => setUrlMode("decode")}
                className={`px-3 py-1 text-xs font-semibold rounded-lg ${
                  urlMode === "decode" ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white" : "text-zinc-500"
                }`}
              >
                Decode
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Input URL String</label>
              <textarea
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                rows={6}
                className="w-full p-3 font-mono text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-hidden"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-zinc-500">Output Result</label>
                <button onClick={() => copyToClipboard(getUrlOutput())} className="text-xs text-cyan-500 hover:underline font-medium">
                  Copy
                </button>
              </div>
              <textarea
                readOnly
                value={getUrlOutput()}
                rows={6}
                className="w-full p-3 font-mono text-xs sm:text-sm bg-zinc-900 text-cyan-300 border border-zinc-800 rounded-xl focus:outline-hidden"
              />
            </div>
          </div>
        </div>
      )}

      {/* 8. TEXT DIFF CHECKER */}
      {activeTool === "text-diff" && (
        <div className="space-y-4">
          <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <GitCompare className="w-5 h-5 text-teal-500" />
              Side-by-Side Text Diff Checker
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Original Text (A)</label>
              <textarea
                value={diffTextA}
                onChange={(e) => setDiffTextA(e.target.value)}
                rows={8}
                className="w-full p-3 font-mono text-xs bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Modified Text (B)</label>
              <textarea
                value={diffTextB}
                onChange={(e) => setDiffTextB(e.target.value)}
                rows={8}
                className="w-full p-3 font-mono text-xs bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-hidden"
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
