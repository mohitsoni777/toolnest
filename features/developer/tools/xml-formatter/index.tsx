"use client";

import type { FieldDef } from "@/components/tool-kit";
import { CodeTool } from "../../_shared/developer-p0w2-1/code-tool";
import { formatXml, xmlOptionsFromValues } from "./logic";

const options: FieldDef[] = [
  {
    type: "select",
    key: "indent",
    label: "Indent",
    default: "2",
    options: [
      { value: "2", label: "2 spaces" },
      { value: "4", label: "4 spaces" },
      { value: "tab", label: "Tab" },
    ],
  },
  { type: "toggle", key: "trimText", label: "Trim spaces around text", default: true, hint: "Applies to text that is alone inside an element." },
  { type: "toggle", key: "selfClose", label: "Write empty elements as <a/>", default: false },
  { type: "toggle", key: "wrapAttributes", label: "One attribute per line for long tags", default: false, hint: "Used when a tag is longer than 100 characters." },
];

const SAMPLE = `<?xml version="1.0" encoding="UTF-8"?><catalog xmlns:dc="http://purl.org/dc/elements/1.1/"><!-- Two books --><book id="bk101" lang="en"><dc:title>XML Developer's Guide</dc:title><author>Gambardella, Matthew</author><price currency="USD">44.95</price><description>An in-depth look at creating applications with <em>XML</em>.</description></book><book id="bk102" lang="en"><dc:title>Midnight Rain</dc:title><author>Ralls, Kim</author><price currency="USD">5.95</price><notes/></book></catalog>`;

const run = (input: string, v: Record<string, unknown>) => formatXml(input, xmlOptionsFromValues(v));

export default function XmlFormatter() {
  return (
    <CodeTool
      storageKey="xml-formatter"
      options={options}
      inputLabel="XML input"
      outputLabel="Formatted XML"
      outputLang="xml"
      sample={SAMPLE}
      run={run}
      outputFilename="formatted.xml"
      outputMime="application/xml"
      accept=".xml,.svg,.rss,.atom,.xsd,.xsl,.xslt,.plist,.txt,text/*,application/xml"
      actionLabel="Format"
      placeholder="Paste XML here, or drop a file onto this box…"
      idleHint="Your formatted XML appears here."
    />
  );
}
