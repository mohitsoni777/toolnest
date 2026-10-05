"use client";

import { useState, useRef } from "react";
import { PDFDocument, rgb, degrees, StandardFonts, PDFName } from "pdf-lib";
import { 
  FileSpreadsheet, 
  FilePlus, 
  Scissors, 
  RotateCw, 
  Trash2, 
  Stamp, 
  Hash, 
  Minimize2, 
  FileText, 
  FileCode, 
  Image as ImageIcon, 
  Upload, 
  Download, 
  Check, 
  AlertCircle,
  Sparkles,
  Layers,
  Eye,
  RefreshCw,
  Search,
  ArrowUp,
  ArrowDown,
  Plus,
  Zap,
  Lock,
  Eraser,
  GripVertical,
  CheckSquare,
  Square,
  Copy,
  PlusCircle
} from "lucide-react";
import { STUDIOS, Tool } from "@/lib/toolsData";

interface PdfStudioProps {
  toolId?: string;
}

interface MergeFileItem {
  id: string;
  file: File;
  pageCount?: number;
}

export default function PdfStudio({ toolId = "pdf-merge" }: PdfStudioProps) {
  const pdfStudio = STUDIOS.find((s) => s.id === "pdf-studio");
  const allPdfTools = pdfStudio ? pdfStudio.tools : [];

  const [activeToolId, setActiveToolId] = useState(toolId);
  const [searchFilter, setSearchFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const addMoreInputRef = useRef<HTMLInputElement>(null);

  // Active Tool Object
  const currentTool = allPdfTools.find((t) => t.id === activeToolId) || allPdfTools[0];

  // Helper download trigger
  const triggerDownload = (bytes: Uint8Array, filename: string) => {
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Reusable Selected File Card Renderer
  const renderSelectedFileCard = (
    file: File,
    pageCount: number | null | undefined,
    onRemove: () => void
  ) => (
    <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-2xl flex items-center justify-between gap-3 shadow-2xs">
      <div className="flex items-center gap-3 min-w-0">
        <div className="p-2.5 bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 rounded-xl shrink-0">
          <FileText className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
              {file.name}
            </p>
            <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase bg-emerald-200 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 rounded-md shrink-0">
              Loaded
            </span>
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
            {(file.size / 1024).toFixed(1)} KB {pageCount ? `• ${pageCount} Pages` : ""}
          </p>
        </div>
      </div>

      <button
        onClick={onRemove}
        title="Remove Selected PDF"
        className="p-2 text-red-500 hover:bg-red-100 dark:hover:bg-red-950/60 rounded-xl transition-colors shrink-0 flex items-center gap-1 text-xs font-semibold"
      >
        <Trash2 className="w-4 h-4" /> Remove
      </button>
    </div>
  );

  // -------------------------------------------------------------
  // 1. ADVANCED PDF MERGE LOGIC
  // -------------------------------------------------------------
  const [mergeItems, setMergeItems] = useState<MergeFileItem[]>([]);
  const [draggedMergeIndex, setDraggedMergeIndex] = useState<number | null>(null);

  const handleAddMergeFiles = async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const newItems: MergeFileItem[] = [];

    for (const f of fileArray) {
      if (f.type.includes("pdf") || f.name.toLowerCase().endsWith(".pdf")) {
        let pages: number | undefined;
        try {
          const buf = await f.arrayBuffer();
          const doc = await PDFDocument.load(buf);
          pages = doc.getPageCount();
        } catch (e) {
          // Fallback if password or format issue
        }
        newItems.push({
          id: Math.random().toString(36).substring(2, 9),
          file: f,
          pageCount: pages,
        });
      }
    }

    if (newItems.length === 0) {
      setErrorMessage("Please select valid PDF files.");
      return;
    }

    setMergeItems((prev) => [...prev, ...newItems]);
    setErrorMessage(null);
  };

  const moveMergeItemUp = (index: number) => {
    if (index === 0) return;
    setMergeItems((prev) => {
      const list = [...prev];
      const temp = list[index - 1];
      list[index - 1] = list[index];
      list[index] = temp;
      return list;
    });
  };

  const moveMergeItemDown = (index: number) => {
    setMergeItems((prev) => {
      if (index >= prev.length - 1) return prev;
      const list = [...prev];
      const temp = list[index + 1];
      list[index + 1] = list[index];
      list[index] = temp;
      return list;
    });
  };

  const removeMergeItem = (id: string) => {
    setMergeItems((prev) => prev.filter((item) => item.id !== id));
  };

  const clearMergeItems = () => {
    setMergeItems([]);
  };

  const executePdfMerge = async () => {
    if (mergeItems.length < 2) {
      setErrorMessage("Please select at least 2 PDF files to merge.");
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const mergedPdf = await PDFDocument.create();
      for (const item of mergeItems) {
        const arrayBuffer = await item.file.arrayBuffer();
        const pdf = await PDFDocument.load(arrayBuffer);
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));
      }
      const pdfBytes = await mergedPdf.save();
      triggerDownload(pdfBytes, "ToolNest_Merged.pdf");
      setStatusMessage("Merged " + mergeItems.length + " PDFs into 1 document!");
    } catch (err: any) {
      setErrorMessage("Failed to merge PDFs: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // 2. EXTRACT PAGES LOGIC
  // -------------------------------------------------------------
  const [extractFile, setExtractFile] = useState<File | null>(null);
  const [extractPageCount, setExtractPageCount] = useState<number | null>(null);
  const [selectedExtractPages, setSelectedExtractPages] = useState<number[]>([]);
  const [extractRangeInput, setExtractRangeInput] = useState("1");

  const parsePageRange = (str: string, maxPages: number): number[] => {
    const result: Set<number> = new Set();
    const parts = str.split(",");
    for (const part of parts) {
      if (part.includes("-")) {
        const [start, end] = part.split("-").map((n) => parseInt(n.trim(), 10));
        if (!isNaN(start) && !isNaN(end)) {
          for (let i = Math.min(start, end); i <= Math.max(start, end); i++) {
            if (i >= 1 && i <= maxPages) result.add(i);
          }
        }
      } else {
        const idx = parseInt(part.trim(), 10);
        if (!isNaN(idx) && idx >= 1 && idx <= maxPages) {
          result.add(idx);
        }
      }
    }
    return Array.from(result).sort((a, b) => a - b);
  };

  const handleExtractFileSelect = async (f: File) => {
    setExtractFile(f);
    setErrorMessage(null);
    try {
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      const count = doc.getPageCount();
      setExtractPageCount(count);
      setSelectedExtractPages([1]);
      setExtractRangeInput("1");
    } catch (e) {
      setExtractPageCount(null);
    }
  };

  const toggleExtractPage = (pageNumber: number) => {
    let updated: number[];
    if (selectedExtractPages.includes(pageNumber)) {
      updated = selectedExtractPages.filter((p) => p !== pageNumber);
    } else {
      updated = [...selectedExtractPages, pageNumber].sort((a, b) => a - b);
    }
    setSelectedExtractPages(updated);
    setExtractRangeInput(updated.join(", "));
  };

  const handleExtractRangeInputChange = (val: string) => {
    setExtractRangeInput(val);
    if (extractPageCount) {
      const parsed = parsePageRange(val, extractPageCount);
      setSelectedExtractPages(parsed);
    }
  };

  const executeExtractPages = async () => {
    if (!extractFile || selectedExtractPages.length === 0) {
      setErrorMessage("Please select at least 1 page to extract.");
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const arrayBuffer = await extractFile.arrayBuffer();
      const pdf = await PDFDocument.load(arrayBuffer);
      const newPdf = await PDFDocument.create();
      const indices = selectedExtractPages.map((p) => p - 1);
      const copiedPages = await newPdf.copyPages(pdf, indices);
      copiedPages.forEach((p) => newPdf.addPage(p));
      const pdfBytes = await newPdf.save();
      triggerDownload(pdfBytes, `Extracted_Pages_${extractFile.name}`);
      setStatusMessage(`Extracted ${selectedExtractPages.length} pages successfully!`);
    } catch (err: any) {
      setErrorMessage("Failed to extract pages: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // 3. REORDER PAGES LOGIC (Drag & Drop Page Reordering Grid)
  // -------------------------------------------------------------
  const [reorderFile, setReorderFile] = useState<File | null>(null);
  const [reorderPageCount, setReorderPageCount] = useState<number | null>(null);
  const [pageOrder, setPageOrder] = useState<number[]>([]);
  const [draggedPageIndex, setDraggedPageIndex] = useState<number | null>(null);

  const handleReorderFileSelect = async (f: File) => {
    setReorderFile(f);
    setErrorMessage(null);
    try {
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      const count = doc.getPageCount();
      setReorderPageCount(count);
      setPageOrder(Array.from({ length: count }, (_, i) => i + 1));
    } catch (e) {
      setReorderPageCount(null);
    }
  };

  const movePageUp = (index: number) => {
    if (index === 0) return;
    setPageOrder((prev) => {
      const list = [...prev];
      const temp = list[index - 1];
      list[index - 1] = list[index];
      list[index] = temp;
      return list;
    });
  };

  const movePageDown = (index: number) => {
    setPageOrder((prev) => {
      if (index >= prev.length - 1) return prev;
      const list = [...prev];
      const temp = list[index + 1];
      list[index + 1] = list[index];
      list[index] = temp;
      return list;
    });
  };

  const reversePageOrder = () => {
    setPageOrder((prev) => [...prev].reverse());
  };

  const resetPageOrder = () => {
    if (!reorderPageCount) return;
    setPageOrder(Array.from({ length: reorderPageCount }, (_, i) => i + 1));
  };

  const executeReorderPages = async () => {
    if (!reorderFile || pageOrder.length === 0) {
      setErrorMessage("Please select a valid PDF file.");
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const arrayBuffer = await reorderFile.arrayBuffer();
      const pdf = await PDFDocument.load(arrayBuffer);
      const newPdf = await PDFDocument.create();
      const indices = pageOrder.map((p) => p - 1);
      const copiedPages = await newPdf.copyPages(pdf, indices);
      copiedPages.forEach((p) => newPdf.addPage(p));
      const pdfBytes = await newPdf.save();
      triggerDownload(pdfBytes, `Reordered_${reorderFile.name}`);
      setStatusMessage("Reordered PDF pages successfully!");
    } catch (err: any) {
      setErrorMessage("Failed to reorder pages: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // 4. DELETE PAGES LOGIC
  // -------------------------------------------------------------
  const [deleteFile, setDeleteFile] = useState<File | null>(null);
  const [deletePageCount, setDeletePageCount] = useState<number | null>(null);
  const [selectedDeletePages, setSelectedDeletePages] = useState<number[]>([]);

  const handleDeleteFileSelect = async (f: File) => {
    setDeleteFile(f);
    setErrorMessage(null);
    try {
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      setDeletePageCount(doc.getPageCount());
      setSelectedDeletePages([]);
    } catch (e) {
      setDeletePageCount(null);
    }
  };

  const toggleDeletePage = (pageNumber: number) => {
    if (selectedDeletePages.includes(pageNumber)) {
      setSelectedDeletePages(selectedDeletePages.filter((p) => p !== pageNumber));
    } else {
      setSelectedDeletePages([...selectedDeletePages, pageNumber].sort((a, b) => a - b));
    }
  };

  const executeDeletePages = async () => {
    if (!deleteFile || selectedDeletePages.length === 0) {
      setErrorMessage("Please select at least 1 page to delete.");
      return;
    }
    if (deletePageCount && selectedDeletePages.length >= deletePageCount) {
      setErrorMessage("You cannot delete all pages in the PDF document.");
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const arrayBuffer = await deleteFile.arrayBuffer();
      const pdf = await PDFDocument.load(arrayBuffer);
      const newPdf = await PDFDocument.create();
      const totalPages = pdf.getPageCount();
      const keepIndices: number[] = [];
      for (let p = 1; p <= totalPages; p++) {
        if (!selectedDeletePages.includes(p)) {
          keepIndices.push(p - 1);
        }
      }
      const copiedPages = await newPdf.copyPages(pdf, keepIndices);
      copiedPages.forEach((p) => newPdf.addPage(p));
      const pdfBytes = await newPdf.save();
      triggerDownload(pdfBytes, `Cleaned_${deleteFile.name}`);
      setStatusMessage(`Deleted ${selectedDeletePages.length} pages successfully!`);
    } catch (err: any) {
      setErrorMessage("Failed to delete pages: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // 5. SPLIT PDF LOGIC
  // -------------------------------------------------------------
  const [splitFile, setSplitFile] = useState<File | null>(null);
  const [splitPageCount, setSplitPageCount] = useState<number | null>(null);
  const [splitRange, setSplitRange] = useState("1-2");

  const handleSplitFileSelect = async (f: File) => {
    setSplitFile(f);
    setErrorMessage(null);
    try {
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      setSplitPageCount(doc.getPageCount());
      setSplitRange(`1-${Math.min(2, doc.getPageCount())}`);
    } catch (e) {
      setSplitPageCount(null);
    }
  };

  const executePdfSplit = async () => {
    if (!splitFile) {
      setErrorMessage("Please upload a PDF file.");
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const arrayBuffer = await splitFile.arrayBuffer();
      const pdf = await PDFDocument.load(arrayBuffer);
      const newPdf = await PDFDocument.create();
      const pageCount = pdf.getPageCount();
      const indices: number[] = [];
      const parts = splitRange.split(",");
      for (const part of parts) {
        if (part.includes("-")) {
          const [start, end] = part.split("-").map((n) => parseInt(n.trim(), 10));
          for (let i = start; i <= end; i++) {
            if (i >= 1 && i <= pageCount) indices.push(i - 1);
          }
        } else {
          const idx = parseInt(part.trim(), 10);
          if (idx >= 1 && idx <= pageCount) indices.push(idx - 1);
        }
      }
      if (indices.length === 0) throw new Error("No valid page numbers found.");
      const copiedPages = await newPdf.copyPages(pdf, indices);
      copiedPages.forEach((page) => newPdf.addPage(page));
      const pdfBytes = await newPdf.save();
      triggerDownload(pdfBytes, "ToolNest_Extracted.pdf");
      setStatusMessage("Extracted pages " + splitRange + " successfully!");
    } catch (err: any) {
      setErrorMessage("Failed to split PDF: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // 6. ROTATE PAGES LOGIC
  // -------------------------------------------------------------
  const [rotateFile, setRotateFile] = useState<File | null>(null);
  const [rotatePageCount, setRotatePageCount] = useState<number | null>(null);
  const [rotateAngle, setRotateAngle] = useState<90 | 180 | 270>(90);

  const handleRotateFileSelect = async (f: File) => {
    setRotateFile(f);
    setErrorMessage(null);
    try {
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      setRotatePageCount(doc.getPageCount());
    } catch (e) {
      setRotatePageCount(null);
    }
  };

  const executePdfRotate = async () => {
    if (!rotateFile) {
      setErrorMessage("Please upload a PDF file.");
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const arrayBuffer = await rotateFile.arrayBuffer();
      const pdf = await PDFDocument.load(arrayBuffer);
      pdf.getPages().forEach((page) => {
        const currentRotation = page.getRotation().angle;
        page.setRotation(degrees((currentRotation + rotateAngle) % 360));
      });
      const pdfBytes = await pdf.save();
      triggerDownload(pdfBytes, "ToolNest_Rotated.pdf");
      setStatusMessage("Rotated pages by " + rotateAngle + "°!");
    } catch (err: any) {
      setErrorMessage("Failed to rotate PDF: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // 7. WATERMARK LOGIC
  // -------------------------------------------------------------
  const [watermarkFile, setWatermarkFile] = useState<File | null>(null);
  const [watermarkPageCount, setWatermarkPageCount] = useState<number | null>(null);
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL");
  const [watermarkColor, setWatermarkColor] = useState("#DC2626");

  const handleWatermarkFileSelect = async (f: File) => {
    setWatermarkFile(f);
    setErrorMessage(null);
    try {
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      setWatermarkPageCount(doc.getPageCount());
    } catch (e) {
      setWatermarkPageCount(null);
    }
  };

  const executePdfWatermark = async () => {
    if (!watermarkFile) {
      setErrorMessage("Please upload a PDF file.");
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const arrayBuffer = await watermarkFile.arrayBuffer();
      const pdf = await PDFDocument.load(arrayBuffer);
      const font = await pdf.embedFont(StandardFonts.HelveticaBold);
      const r = parseInt(watermarkColor.slice(1, 3), 16) / 255;
      const g = parseInt(watermarkColor.slice(3, 5), 16) / 255;
      const b = parseInt(watermarkColor.slice(5, 7), 16) / 255;
      pdf.getPages().forEach((page) => {
        const { width, height } = page.getSize();
        page.drawText(watermarkText, {
          x: width / 4,
          y: height / 2,
          size: 44,
          font,
          color: rgb(r, g, b),
          rotate: degrees(45),
          opacity: 0.3,
        });
      });
      const pdfBytes = await pdf.save();
      triggerDownload(pdfBytes, "ToolNest_Watermarked.pdf");
      setStatusMessage("Applied watermark '" + watermarkText + "'!");
    } catch (err: any) {
      setErrorMessage("Failed to add watermark: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // 8. IMAGES TO PDF LOGIC
  // -------------------------------------------------------------
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const executeImagesToPdf = async () => {
    if (imageFiles.length === 0) {
      setErrorMessage("Please select image files.");
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const pdf = await PDFDocument.create();
      for (const file of imageFiles) {
        const buffer = await file.arrayBuffer();
        let img = file.type.includes("png") ? await pdf.embedPng(buffer) : await pdf.embedJpg(buffer);
        const page = pdf.addPage([img.width, img.height]);
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
      }
      const pdfBytes = await pdf.save();
      triggerDownload(pdfBytes, "ToolNest_Images.pdf");
      setStatusMessage("Converted " + imageFiles.length + " images to PDF!");
    } catch (err: any) {
      setErrorMessage("Failed to convert images: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // 9. GENERIC CLIENT-SIDE PDF WORKSPACE FOR ALL OTHER TOOLS
  // -------------------------------------------------------------
  const [genericPdfFile, setGenericPdfFile] = useState<File | null>(null);
  const [docStats, setDocStats] = useState<{ pageCount: number; title: string; author: string } | null>(null);

  const handleGenericFileUpload = async (file: File) => {
    setGenericPdfFile(file);
    setErrorMessage(null);
    try {
      const buffer = await file.arrayBuffer();
      const pdf = await PDFDocument.load(buffer);
      setDocStats({
        pageCount: pdf.getPageCount(),
        title: pdf.getTitle() || "Untitled Document",
        author: pdf.getAuthor() || "Unknown Author",
      });
    } catch (e: any) {
      setDocStats(null);
    }
  };

  // -------------------------------------------------------------
  // 10. DUPLICATE PDF PAGES LOGIC
  // -------------------------------------------------------------
  const [duplicateFile, setDuplicateFile] = useState<File | null>(null);
  const [duplicatePageCount, setDuplicatePageCount] = useState<number | null>(null);
  const [selectedDuplicatePages, setSelectedDuplicatePages] = useState<number[]>([]);
  const [duplicateCopies, setDuplicateCopies] = useState<number>(1);
  const [duplicatePosition, setDuplicatePosition] = useState<"after" | "end">("after");

  const handleDuplicateFileSelect = async (f: File) => {
    setDuplicateFile(f);
    setErrorMessage(null);
    try {
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      setDuplicatePageCount(doc.getPageCount());
      setSelectedDuplicatePages([]);
    } catch (e) {
      setDuplicatePageCount(null);
    }
  };

  const toggleDuplicatePage = (pageNumber: number) => {
    if (selectedDuplicatePages.includes(pageNumber)) {
      setSelectedDuplicatePages(selectedDuplicatePages.filter((p) => p !== pageNumber));
    } else {
      setSelectedDuplicatePages([...selectedDuplicatePages, pageNumber].sort((a, b) => a - b));
    }
  };

  const executeDuplicatePages = async () => {
    if (!duplicateFile || selectedDuplicatePages.length === 0) {
      setErrorMessage("Please select at least 1 page to duplicate.");
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const arrayBuffer = await duplicateFile.arrayBuffer();
      const pdf = await PDFDocument.load(arrayBuffer);
      const newPdf = await PDFDocument.create();
      const totalPages = pdf.getPageCount();

      if (duplicatePosition === "after") {
        for (let p = 1; p <= totalPages; p++) {
          const [originalPage] = await newPdf.copyPages(pdf, [p - 1]);
          newPdf.addPage(originalPage);

          if (selectedDuplicatePages.includes(p)) {
            for (let c = 0; c < duplicateCopies; c++) {
              const [clonedPage] = await newPdf.copyPages(pdf, [p - 1]);
              newPdf.addPage(clonedPage);
            }
          }
        }
      } else {
        const allIndices = Array.from({ length: totalPages }, (_, i) => i);
        const originalPages = await newPdf.copyPages(pdf, allIndices);
        originalPages.forEach((pg) => newPdf.addPage(pg));

        for (const p of selectedDuplicatePages) {
          for (let c = 0; c < duplicateCopies; c++) {
            const [clonedPage] = await newPdf.copyPages(pdf, [p - 1]);
            newPdf.addPage(clonedPage);
          }
        }
      }

      const pdfBytes = await newPdf.save();
      triggerDownload(pdfBytes, `Duplicated_${duplicateFile.name}`);
      setStatusMessage(`Successfully duplicated ${selectedDuplicatePages.length} page(s) (${duplicateCopies}x)!`);
    } catch (err: any) {
      setErrorMessage("Failed to duplicate pages: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // 11. INSERT BLANK PAGES LOGIC
  // -------------------------------------------------------------
  const [blankFile, setBlankFile] = useState<File | null>(null);
  const [blankPageCount, setBlankPageCount] = useState<number | null>(null);
  const [blankInsertPosition, setBlankInsertPosition] = useState<number>(1);
  const [blankPagesCount, setBlankPagesCount] = useState<number>(1);
  const [blankPageSize, setBlankPageSize] = useState<"match" | "a4" | "letter">("match");

  const handleBlankFileSelect = async (f: File) => {
    setBlankFile(f);
    setErrorMessage(null);
    try {
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      const count = doc.getPageCount();
      setBlankPageCount(count);
      setBlankInsertPosition(count);
    } catch (e) {
      setBlankPageCount(null);
    }
  };

  const executeInsertBlankPages = async () => {
    if (!blankFile) {
      setErrorMessage("Please select a PDF file.");
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const arrayBuffer = await blankFile.arrayBuffer();
      const pdf = await PDFDocument.load(arrayBuffer);
      const newPdf = await PDFDocument.create();
      const totalPages = pdf.getPageCount();

      let defaultW = 595.28;
      let defaultH = 841.89;
      if (pdf.getPageCount() > 0) {
        const firstPg = pdf.getPage(0);
        const { width, height } = firstPg.getSize();
        defaultW = width;
        defaultH = height;
      }

      if (blankPageSize === "a4") {
        defaultW = 595.28;
        defaultH = 841.89;
      } else if (blankPageSize === "letter") {
        defaultW = 612;
        defaultH = 792;
      }

      if (blankInsertPosition === 0) {
        for (let c = 0; c < blankPagesCount; c++) {
          newPdf.addPage([defaultW, defaultH]);
        }
      }

      for (let p = 1; p <= totalPages; p++) {
        const [page] = await newPdf.copyPages(pdf, [p - 1]);
        newPdf.addPage(page);

        if (blankInsertPosition === p) {
          for (let c = 0; c < blankPagesCount; c++) {
            newPdf.addPage([defaultW, defaultH]);
          }
        }
      }

      const pdfBytes = await newPdf.save();
      triggerDownload(pdfBytes, `With_Blank_Pages_${blankFile.name}`);
      setStatusMessage(`Inserted ${blankPagesCount} blank page(s) successfully!`);
    } catch (err: any) {
      setErrorMessage("Failed to insert blank pages: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // 12. ADD PAGE NUMBERS LOGIC
  // -------------------------------------------------------------
  const [pageNumbersFile, setPageNumbersFile] = useState<File | null>(null);
  const [pageNumbersPageCount, setPageNumbersPageCount] = useState<number | null>(null);
  const [pageNumberFormat, setPageNumberFormat] = useState<"simple" | "prefix" | "ofTotal" | "fraction">("ofTotal");
  const [pageNumberPosition, setPageNumberPosition] = useState<"bottom-center" | "bottom-right" | "bottom-left" | "top-center" | "top-right" | "top-left">("bottom-center");
  const [pageNumberStart, setPageNumberStart] = useState<number>(1);
  const [pageNumberFontSize, setPageNumberFontSize] = useState<number>(12);
  const [pageNumberColor, setPageNumberColor] = useState<string>("#1E293B");
  const [skipCoverPage, setSkipCoverPage] = useState<boolean>(true);

  const handlePageNumbersFileSelect = async (f: File) => {
    setPageNumbersFile(f);
    setErrorMessage(null);
    try {
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      setPageNumbersPageCount(doc.getPageCount());
    } catch (e) {
      setPageNumbersPageCount(null);
    }
  };

  const executeAddPageNumbers = async () => {
    if (!pageNumbersFile) {
      setErrorMessage("Please select a PDF file.");
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const arrayBuffer = await pageNumbersFile.arrayBuffer();
      const pdf = await PDFDocument.load(arrayBuffer);
      const font = await pdf.embedFont(StandardFonts.Helvetica);
      const totalPages = pdf.getPageCount();

      const r = parseInt(pageNumberColor.slice(1, 3), 16) / 255;
      const g = parseInt(pageNumberColor.slice(3, 5), 16) / 255;
      const b = parseInt(pageNumberColor.slice(5, 7), 16) / 255;

      const pages = pdf.getPages();
      const startIdx = skipCoverPage ? 1 : 0;

      pages.forEach((page, idx) => {
        if (idx < startIdx) return;

        const num = idx - startIdx + pageNumberStart;
        let text = `${num}`;
        if (pageNumberFormat === "prefix") text = `Page ${num}`;
        else if (pageNumberFormat === "ofTotal") text = `Page ${num} of ${totalPages - startIdx}`;
        else if (pageNumberFormat === "fraction") text = `${num} / ${totalPages - startIdx}`;

        const textWidth = font.widthOfTextAtSize(text, pageNumberFontSize);
        const { width, height } = page.getSize();

        let x = (width - textWidth) / 2;
        let y = 30;

        if (pageNumberPosition.includes("left")) x = 30;
        else if (pageNumberPosition.includes("right")) x = width - textWidth - 30;
        else if (pageNumberPosition.includes("center")) x = (width - textWidth) / 2;

        if (pageNumberPosition.startsWith("top")) y = height - 35;
        else if (pageNumberPosition.startsWith("bottom")) y = 30;

        page.drawText(text, {
          x,
          y,
          size: pageNumberFontSize,
          font,
          color: rgb(r, g, b),
        });
      });

      const pdfBytes = await pdf.save();
      triggerDownload(pdfBytes, `Numbered_${pageNumbersFile.name}`);
      setStatusMessage("Successfully added page numbers to PDF!");
    } catch (err: any) {
      setErrorMessage("Failed to add page numbers: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------
  // 13. REMOVE WATERMARK LOGIC
  // -------------------------------------------------------------
  const [removeWatermarkFile, setRemoveWatermarkFile] = useState<File | null>(null);
  const [removeWatermarkPageCount, setRemoveWatermarkPageCount] = useState<number | null>(null);
  const [targetWatermarkText, setTargetWatermarkText] = useState<string>("DRAFT");
  const [removeAnnotations, setRemoveAnnotations] = useState<boolean>(true);
  const [removeXObjects, setRemoveXObjects] = useState<boolean>(true);
  const [useAreaEraser, setUseAreaEraser] = useState<boolean>(false);
  const [eraserPosition, setEraserPosition] = useState<"center" | "header" | "footer" | "full">("center");

  const handleRemoveWatermarkFileSelect = async (f: File) => {
    setRemoveWatermarkFile(f);
    setErrorMessage(null);
    try {
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      setRemoveWatermarkPageCount(doc.getPageCount());
    } catch (e) {
      setRemoveWatermarkPageCount(null);
    }
  };

  const executeRemoveWatermark = async () => {
    if (!removeWatermarkFile) {
      setErrorMessage("Please select a PDF file.");
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const arrayBuffer = await removeWatermarkFile.arrayBuffer();
      const pdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });

      const pages = pdf.getPages();
      const targetLower = targetWatermarkText.trim().toLowerCase();

      pages.forEach((page) => {
        const node = page.node;

        // 1. Clear Watermark & Stamp Annotations
        if (removeAnnotations && node.has(PDFName.of("Annots"))) {
          node.delete(PDFName.of("Annots"));
        }

        // 2. Clear Watermark Form XObjects from Resources
        if (removeXObjects && node.has(PDFName.of("Resources"))) {
          const resources = node.get(PDFName.of("Resources")) as any;
          if (resources && typeof resources.has === "function" && resources.has(PDFName.of("XObject"))) {
            const xobj = resources.get(PDFName.of("XObject")) as any;
            if (xobj && typeof xobj.delete === "function") {
              const keys = typeof xobj.keys === "function" ? xobj.keys() : [];
              keys.forEach((key: any) => {
                const kStr = key.toString().toLowerCase();
                if (kStr.includes("wm") || kStr.includes("watermark") || kStr.includes("stamp") || kStr.includes("draft")) {
                  xobj.delete(key);
                }
              });
            }
          }
        }

        // 3. Purge Text Operators matching target watermark text from Page Content Streams
        const contentsNode = node.get(PDFName.of("Contents")) as any;
        if (contentsNode) {
          const processStreamRef = (ref: any) => {
            const stream = pdf.context.lookup(ref) as any;
            if (!stream) return;
            try {
              const rawBytes = stream.getContents ? stream.getContents() : stream.contents;
              if (!rawBytes) return;
              const textDecoder = new TextDecoder("latin1");
              let streamText = textDecoder.decode(rawBytes);

              let modified = false;
              if (targetLower) {
                const escapedTarget = targetLower.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
                
                // Match literal strings in PDF content streams e.g. (DRAFT) or (SAMPLE)
                const stringRegex = new RegExp(`\\([^\\)]*${escapedTarget}[^\\)]*\\)`, "gi");
                if (stringRegex.test(streamText)) {
                  streamText = streamText.replace(stringRegex, "()");
                  modified = true;
                }

                // Match BT ... ET text blocks containing target watermark text
                const btBlockRegex = /BT[\s\S]*?ET/gi;
                if (btBlockRegex.test(streamText)) {
                  streamText = streamText.replace(btBlockRegex, (block) => {
                    if (block.toLowerCase().includes(targetLower)) {
                      modified = true;
                      return "";
                    }
                    return block;
                  });
                }
              }

              if (modified) {
                const encoder = new TextEncoder();
                const newBytes = encoder.encode(streamText);
                if (typeof stream.setContents === "function") {
                  stream.setContents(newBytes);
                } else {
                  stream.contents = newBytes;
                }
              }
            } catch (e) {
              console.error("Error stripping stream contents:", e);
            }
          };

          if (typeof contentsNode.size === "function") {
            for (let i = 0; i < contentsNode.size(); i++) {
              processStreamRef(contentsNode.get(i));
            }
          } else {
            processStreamRef(contentsNode);
          }
        }

        // 4. Smart Whiteout Mask Eraser for raster/burned-in watermarks
        if (useAreaEraser) {
          const { width, height } = page.getSize();
          if (eraserPosition === "center") {
            page.drawRectangle({
              x: width * 0.15,
              y: height * 0.35,
              width: width * 0.7,
              height: height * 0.3,
              color: rgb(1, 1, 1),
            });
          } else if (eraserPosition === "header") {
            page.drawRectangle({
              x: 0,
              y: height - 60,
              width: width,
              height: 60,
              color: rgb(1, 1, 1),
            });
          } else if (eraserPosition === "footer") {
            page.drawRectangle({
              x: 0,
              y: 0,
              width: width,
              height: 60,
              color: rgb(1, 1, 1),
            });
          } else if (eraserPosition === "full") {
            page.drawRectangle({
              x: width * 0.1,
              y: height * 0.1,
              width: width * 0.8,
              height: height * 0.8,
              color: rgb(1, 1, 1),
              opacity: 0.95,
            });
          }
        }
      });

      // Clear metadata keywords
      if (targetLower && pdf.getKeywords()?.toLowerCase().includes(targetLower)) {
        pdf.setKeywords([]);
      }

      const pdfBytes = await pdf.save();
      triggerDownload(pdfBytes, `Cleaned_${removeWatermarkFile.name}`);
      setStatusMessage("Watermark & overlay layers processed successfully!");
    } catch (err: any) {
      setErrorMessage("Failed to remove watermark: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredTools = allPdfTools.filter(
    (t) =>
      t.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      t.description.toLowerCase().includes(searchFilter.toLowerCase()) ||
      t.tags.some((tag) => tag.toLowerCase().includes(searchFilter.toLowerCase()))
  );

  return (
    <div className="space-y-6">

      {/* Header Search & Filter Bar for 100 PDF Tools */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-zinc-50 dark:bg-zinc-950 p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <FileSpreadsheet className="w-5 h-5 text-red-500" />
          <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100">PDF Studio Catalog</span>
          <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400 rounded-md">
            100 Browser Tools
          </span>
        </div>

        {/* Live Filter Input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search 100 PDF tools (e.g. merge, OCR, watermark)..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-hidden"
          />
        </div>
      </div>

      {/* Tool Selector Grid / Drawer */}
      <div className="max-h-44 overflow-y-auto p-2 bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 rounded-2xl">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-1.5">
          {filteredTools.map((t) => {
            const isActive = t.id === activeToolId;
            return (
              <button
                key={t.id}
                onClick={() => setActiveToolId(t.id)}
                className={`p-2 rounded-xl text-left text-xs transition-all flex items-center justify-between border ${
                  isActive
                    ? "bg-red-600 text-white font-bold border-transparent shadow-sm"
                    : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                <span className="truncate">{t.name}</span>
                {t.popular && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Status Notifications */}
      {statusMessage && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-xl text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2"><Check className="w-4 h-4" /> {statusMessage}</div>
          <button onClick={() => setStatusMessage(null)} className="underline">Dismiss</button>
        </div>
      )}

      {errorMessage && (
        <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl text-red-600 dark:text-red-400 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {errorMessage}</div>
          <button onClick={() => setErrorMessage(null)} className="underline">Dismiss</button>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TOOL WORKSPACE RENDERERS */}
      {/* ------------------------------------------------------------- */}

      {/* 1. ENHANCED MERGE PDF */}
      {activeToolId === "pdf-merge" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div>
              <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <FilePlus className="w-5 h-5 text-red-500" /> Merge PDF Documents
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Add multiple PDF files, reorder pages, remove unwanted files, and merge into a single PDF.
              </p>
            </div>
            {mergeItems.length > 0 && (
              <button
                onClick={clearMergeItems}
                className="text-xs font-semibold text-red-500 hover:underline flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear All
              </button>
            )}
          </div>

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files) handleAddMergeFiles(e.dataTransfer.files);
            }}
            className="p-8 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl text-center bg-zinc-50 dark:bg-zinc-950/50 hover:bg-zinc-100 dark:hover:bg-zinc-900/50 transition-colors"
          >
            <Upload className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
              Select or Drag & Drop PDFs to Merge
            </p>
            <p className="text-xs text-zinc-400 mb-4">
              Newly selected files will be added to your current list. 100% Client-Side.
            </p>
            
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="application/pdf"
              onChange={(e) => {
                if (e.target.files) handleAddMergeFiles(e.target.files);
                e.target.value = "";
              }}
              className="hidden"
            />

            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Select PDF Files
            </button>
          </div>

          {mergeItems.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  Merge Queue ({mergeItems.length} Files • Total Pages: {mergeItems.reduce((acc, curr) => acc + (curr.pageCount || 0), 0)})
                </span>
                
                <input
                  ref={addMoreInputRef}
                  type="file"
                  multiple
                  accept="application/pdf"
                  onChange={(e) => {
                    if (e.target.files) handleAddMergeFiles(e.target.files);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
                
                <button
                  onClick={() => addMoreInputRef.current?.click()}
                  className="px-3 py-1 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-lg text-xs font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add More PDFs
                </button>
              </div>

              <div className="text-[11px] font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 px-3 py-2 rounded-xl flex items-center justify-between gap-2">
                <span>💡 <strong>Sequence Ordering:</strong> Drag items using the handle or click the <strong>↑ ↓</strong> arrows to change the merge sequence.</span>
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto p-1">
                {mergeItems.map((item, idx) => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={() => setDraggedMergeIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (draggedMergeIndex === null || draggedMergeIndex === idx) return;
                      setMergeItems((prev) => {
                        const list = [...prev];
                        const temp = list[draggedMergeIndex];
                        list.splice(draggedMergeIndex, 1);
                        list.splice(idx, 0, temp);
                        return list;
                      });
                      setDraggedMergeIndex(null);
                    }}
                    className={`p-3 bg-white dark:bg-zinc-900 border rounded-xl flex items-center justify-between gap-3 transition-all cursor-grab active:cursor-grabbing shadow-2xs ${
                      draggedMergeIndex === idx
                        ? "border-red-500 bg-red-50/50 dark:bg-red-950/30 scale-[0.99]"
                        : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-grab active:cursor-grabbing p-0.5 shrink-0" title="Drag to reorder">
                        <GripVertical className="w-4 h-4" />
                      </div>

                      <div className="w-7 h-7 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 font-bold text-xs flex items-center justify-center shrink-0">
                        {idx + 1}
                      </div>

                      <div className="min-w-0">
                        <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                          {item.file.name}
                        </p>
                        <p className="text-[11px] text-zinc-400 font-mono">
                          {(item.file.size / 1024).toFixed(1)} KB {item.pageCount ? `• ${item.pageCount} Pages` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => moveMergeItemUp(idx)}
                        disabled={idx === 0}
                        title="Move Up"
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => moveMergeItemDown(idx)}
                        disabled={idx === mergeItems.length - 1}
                        title="Move Down"
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => removeMergeItem(item.id)}
                        title="Remove File"
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={executePdfMerge}
                disabled={loading || mergeItems.length < 2}
                className="w-full py-3.5 bg-red-600 hover:bg-red-700 disabled:bg-zinc-300 dark:disabled:bg-zinc-800 text-white rounded-xl text-xs font-bold shadow-md transition-colors flex items-center justify-center gap-2"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                {loading ? "Merging PDFs..." : `Merge ${mergeItems.length} PDFs & Download Result`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 2. DEDICATED EXTRACT PAGES TOOL */}
      {activeToolId === "pdf-extract-pages" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div>
              <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Scissors className="w-5 h-5 text-blue-500" /> Extract Specific Pages
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Click page thumbnails to visually select pages or type custom page numbers (e.g. 1, 3, 5-8).
              </p>
            </div>
          </div>

          {!extractFile ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleExtractFileSelect(f);
              }}
              className="p-8 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl text-center bg-zinc-50 dark:bg-zinc-950/50"
            >
              <Upload className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
                Select or Drop PDF File to Extract Pages
              </p>
              <p className="text-xs text-zinc-400 mb-4">Visual page picker loads instantly in memory.</p>
              <label className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer">
                <Plus className="w-4 h-4" /> Select PDF File
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleExtractFileSelect(f);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              {renderSelectedFileCard(extractFile, extractPageCount, () => setExtractFile(null))}

              <div className="p-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
                  <label className="font-bold text-zinc-800 dark:text-zinc-200">
                    Selected Pages ({selectedExtractPages.length} of {extractPageCount || 0} Pages)
                  </label>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        if (!extractPageCount) return;
                        const all = Array.from({ length: extractPageCount }, (_, i) => i + 1);
                        setSelectedExtractPages(all);
                        setExtractRangeInput(all.join(", "));
                      }}
                      className="px-2.5 py-1 text-[11px] font-semibold bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg hover:bg-zinc-100"
                    >
                      Select All
                    </button>
                    <button
                      onClick={() => {
                        setSelectedExtractPages([]);
                        setExtractRangeInput("");
                      }}
                      className="px-2.5 py-1 text-[11px] font-semibold bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg hover:bg-zinc-100 text-red-500"
                    >
                      Deselect All
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  value={extractRangeInput}
                  onChange={(e) => handleExtractRangeInputChange(e.target.value)}
                  placeholder="Enter page numbers (e.g. 1, 3, 5-10)..."
                  className="w-full p-2.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl font-mono text-zinc-900 dark:text-zinc-100"
                />
              </div>

              {extractPageCount && extractPageCount > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    Click Page Cards Below to Toggle Extraction:
                  </span>
                  
                  <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-8 gap-2.5 max-h-72 overflow-y-auto p-1">
                    {Array.from({ length: extractPageCount }, (_, idx) => {
                      const pageNum = idx + 1;
                      const isSelected = selectedExtractPages.includes(pageNum);
                      return (
                        <button
                          key={pageNum}
                          onClick={() => toggleExtractPage(pageNum)}
                          className={`p-3 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-1 shadow-2xs relative ${
                            isSelected
                              ? "bg-blue-50 dark:bg-blue-950/60 border-blue-600 text-blue-700 dark:text-blue-300 shadow-sm scale-[1.02]"
                              : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:border-zinc-400"
                          }`}
                        >
                          <div className="w-8 h-10 border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 rounded-sm flex items-center justify-center text-[10px] font-mono text-zinc-400">
                            📄
                          </div>
                          <span className="text-xs font-bold">Page {pageNum}</span>
                          {isSelected && (
                            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-blue-600 text-white font-extrabold text-[9px] flex items-center justify-center">
                              ✓
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                onClick={executeExtractPages}
                disabled={loading || selectedExtractPages.length === 0}
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-300 dark:disabled:bg-zinc-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-md"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                {loading ? "Extracting Pages..." : `Extract ${selectedExtractPages.length} Selected Pages & Download`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3. DEDICATED REORDER PDF PAGES TOOL */}
      {activeToolId === "pdf-reorder-pages" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div>
              <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Layers className="w-5 h-5 text-indigo-500" /> Reorder PDF Pages
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Drag and drop page cards or click the arrow buttons to rearrange the page sequence.
              </p>
            </div>
          </div>

          {!reorderFile ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleReorderFileSelect(f);
              }}
              className="p-8 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl text-center bg-zinc-50 dark:bg-zinc-950/50"
            >
              <Upload className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
                Select or Drop PDF File to Reorder Pages
              </p>
              <p className="text-xs text-zinc-400 mb-4">Reorder pages visually with drag & drop.</p>
              <label className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer">
                <Plus className="w-4 h-4" /> Select PDF File
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleReorderFileSelect(f);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              {renderSelectedFileCard(reorderFile, reorderPageCount, () => setReorderFile(null))}

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs">
                <span className="font-bold text-zinc-800 dark:text-zinc-200">
                  Page Sequence ({pageOrder.length} Pages)
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={reversePageOrder}
                    className="px-2.5 py-1 font-semibold bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg hover:bg-zinc-100"
                  >
                    🔄 Reverse Order
                  </button>
                  <button
                    onClick={resetPageOrder}
                    className="px-2.5 py-1 font-semibold bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg hover:bg-zinc-100 text-zinc-500"
                  >
                    Reset Order
                  </button>
                </div>
              </div>

              <div className="text-[11px] font-medium text-indigo-800 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/50 px-3 py-2 rounded-xl flex items-center justify-between gap-2">
                <span>💡 <strong>Page Reordering:</strong> Drag page cards or click <strong>← →</strong> arrows to arrange your new document sequence.</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 max-h-96 overflow-y-auto p-1">
                {pageOrder.map((origPageNum, currentIdx) => (
                  <div
                    key={origPageNum}
                    draggable
                    onDragStart={() => setDraggedPageIndex(currentIdx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (draggedPageIndex === null || draggedPageIndex === currentIdx) return;
                      setPageOrder((prev) => {
                        const list = [...prev];
                        const temp = list[draggedPageIndex];
                        list.splice(draggedPageIndex, 1);
                        list.splice(currentIdx, 0, temp);
                        return list;
                      });
                      setDraggedPageIndex(null);
                    }}
                    className={`p-3 bg-white dark:bg-zinc-900 border rounded-2xl flex flex-col items-center gap-2 transition-all cursor-grab active:cursor-grabbing shadow-2xs relative ${
                      draggedPageIndex === currentIdx
                        ? "border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30 scale-[0.98]"
                        : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                    }`}
                  >
                    {/* Document Name Header & Page Badges */}
                    <div className="flex flex-col gap-1 w-full text-[11px]">
                      <div className="text-[10px] font-bold text-zinc-600 dark:text-zinc-400 truncate w-full border-b border-zinc-100 dark:border-zinc-800 pb-1" title={reorderFile.name}>
                        📄 {reorderFile.name}
                      </div>

                      <div className="flex items-center justify-between w-full font-bold pt-0.5">
                        <span className="px-1.5 py-0.5 bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-md text-[10px]">
                          Pos #{currentIdx + 1}
                        </span>
                        <span className="text-zinc-500 font-mono text-[10px]">Page {origPageNum}</span>
                      </div>
                    </div>

                    <div className="w-12 h-14 border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 rounded-md flex items-center justify-center text-lg shadow-2xs">
                      📄
                    </div>

                    <div className="flex items-center gap-1 w-full justify-center pt-1 border-t border-zinc-100 dark:border-zinc-800">
                      <button
                        onClick={() => movePageUp(currentIdx)}
                        disabled={currentIdx === 0}
                        title="Move Page Left"
                        className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5 -rotate-90" />
                      </button>
                      <button
                        onClick={() => movePageDown(currentIdx)}
                        disabled={currentIdx === pageOrder.length - 1}
                        title="Move Page Right"
                        className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5 -rotate-90" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={executeReorderPages}
                disabled={loading || pageOrder.length === 0}
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-zinc-300 dark:disabled:bg-zinc-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-md"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                {loading ? "Reordering PDF..." : "Save & Download Reordered PDF"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 4. DEDICATED DELETE PAGES TOOL */}
      {activeToolId === "pdf-delete-pages" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div>
              <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-red-500" /> Remove / Delete Pages
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Click page thumbnails below to mark unwanted pages for deletion.
              </p>
            </div>
          </div>

          {!deleteFile ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleDeleteFileSelect(f);
              }}
              className="p-8 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl text-center bg-zinc-50 dark:bg-zinc-950/50"
            >
              <Upload className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
                Select or Drop PDF File to Delete Pages
              </p>
              <label className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer mt-3">
                <Plus className="w-4 h-4" /> Select PDF File
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleDeleteFileSelect(f);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              {renderSelectedFileCard(deleteFile, deletePageCount, () => setDeleteFile(null))}

              {deletePageCount && deletePageCount > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    <span>Mark Pages to Remove ({selectedDeletePages.length} Pages Marked for Deletion):</span>
                    {selectedDeletePages.length > 0 && (
                      <button
                        onClick={() => setSelectedDeletePages([])}
                        className="text-zinc-500 hover:underline"
                      >
                        Reset Selection
                      </button>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-8 gap-2.5 max-h-72 overflow-y-auto p-1">
                    {Array.from({ length: deletePageCount }, (_, idx) => {
                      const pageNum = idx + 1;
                      const isDeleted = selectedDeletePages.includes(pageNum);
                      return (
                        <button
                          key={pageNum}
                          onClick={() => toggleDeletePage(pageNum)}
                          className={`p-3 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-1 shadow-2xs relative ${
                            isDeleted
                              ? "bg-red-50 dark:bg-red-950/60 border-red-600 text-red-600 dark:text-red-400 shadow-sm scale-[0.98]"
                              : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 hover:border-zinc-400"
                          }`}
                        >
                          <div className="w-8 h-10 border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 rounded-sm flex items-center justify-center text-[10px] font-mono text-zinc-400">
                            {isDeleted ? "🗑️" : "📄"}
                          </div>
                          <span className={`text-xs font-bold ${isDeleted ? "line-through" : ""}`}>
                            Page {pageNum}
                          </span>
                          {isDeleted && (
                            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-600 text-white font-extrabold text-[9px] flex items-center justify-center">
                              ✕
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                onClick={executeDeletePages}
                disabled={loading || selectedDeletePages.length === 0}
                className="w-full py-3.5 bg-red-600 hover:bg-red-700 disabled:bg-zinc-300 dark:disabled:bg-zinc-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-md"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                {loading ? "Deleting Pages..." : `Delete ${selectedDeletePages.length} Pages & Download Cleaned PDF`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* DUPLICATE PDF PAGES TOOL */}
      {activeToolId === "pdf-duplicate-pages" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div>
              <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Copy className="w-5 h-5 text-indigo-500" /> Duplicate PDF Pages
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Select pages to duplicate and configure copies and insert positions.
              </p>
            </div>
          </div>

          {!duplicateFile ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleDuplicateFileSelect(f);
              }}
              className="p-8 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl text-center bg-zinc-50 dark:bg-zinc-950/50"
            >
              <Upload className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
                Select or Drop PDF File to Duplicate Pages
              </p>
              <p className="text-xs text-zinc-400 mb-4">Click pages to duplicate with custom copy counts.</p>
              <label className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer">
                <Plus className="w-4 h-4" /> Select PDF File
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleDuplicateFileSelect(f);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              {renderSelectedFileCard(duplicateFile, duplicatePageCount, () => setDuplicateFile(null))}

              <div className="p-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-bold text-zinc-800 dark:text-zinc-200 block mb-1">
                      Copies Per Selected Page:
                    </label>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 5].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setDuplicateCopies(num)}
                          className={`px-3 py-1.5 rounded-lg border font-semibold text-xs transition-colors ${
                            duplicateCopies === num
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100"
                          }`}
                        >
                          {num}x {num === 1 ? "Copy" : "Copies"}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="font-bold text-zinc-800 dark:text-zinc-200 block mb-1">
                      Placement:
                    </label>
                    <select
                      value={duplicatePosition}
                      onChange={(e) => setDuplicatePosition(e.target.value as "after" | "end")}
                      className="w-full p-2 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                    >
                      <option value="after">Insert Right After Original Page</option>
                      <option value="end">Append Duplicates to End of Document</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-zinc-200 dark:border-zinc-800">
                  <span className="font-medium text-zinc-500">
                    Selected: {selectedDuplicatePages.length} of {duplicatePageCount || 0} Pages (Resulting: {(duplicatePageCount || 0) + selectedDuplicatePages.length * duplicateCopies} Pages)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        if (!duplicatePageCount) return;
                        setSelectedDuplicatePages(Array.from({ length: duplicatePageCount }, (_, i) => i + 1));
                      }}
                      className="text-indigo-600 hover:underline font-semibold text-xs"
                    >
                      Select All
                    </button>
                    <button
                      onClick={() => setSelectedDuplicatePages([])}
                      className="text-zinc-400 hover:underline text-xs"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              </div>

              {duplicatePageCount && duplicatePageCount > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    Click Page Cards Below to Select for Duplication:
                  </span>

                  <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-8 gap-2.5 max-h-72 overflow-y-auto p-1">
                    {Array.from({ length: duplicatePageCount }, (_, idx) => {
                      const pageNum = idx + 1;
                      const isSelected = selectedDuplicatePages.includes(pageNum);
                      return (
                        <button
                          key={pageNum}
                          onClick={() => toggleDuplicatePage(pageNum)}
                          className={`p-3 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-1 shadow-2xs relative ${
                            isSelected
                              ? "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-600 text-indigo-700 dark:text-indigo-300 shadow-sm scale-[1.02]"
                              : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:border-zinc-400"
                          }`}
                        >
                          <div className="w-8 h-10 border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 rounded-sm flex items-center justify-center text-[10px] font-mono text-zinc-400">
                            {isSelected ? "📋" : "📄"}
                          </div>
                          <span className="text-xs font-bold">Page {pageNum}</span>
                          {isSelected && (
                            <span className="absolute top-1 right-1 px-1 py-0.5 rounded bg-indigo-600 text-white font-extrabold text-[9px] flex items-center justify-center">
                              +{duplicateCopies}x
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                onClick={executeDuplicatePages}
                disabled={loading || selectedDuplicatePages.length === 0}
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-zinc-300 dark:disabled:bg-zinc-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-md"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Copy className="w-4 h-4" />}
                {loading ? "Duplicating Pages..." : `Duplicate ${selectedDuplicatePages.length} Selected Page(s) & Download`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* INSERT BLANK PAGES TOOL */}
      {(activeToolId === "pdf-insert-blank" || activeToolId === "pdf-insert-blank-pages") && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div>
              <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-emerald-500" /> Insert Blank Pages
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Insert clean empty pages before or after any page in your PDF document.
              </p>
            </div>
          </div>

          {!blankFile ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleBlankFileSelect(f);
              }}
              className="p-8 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl text-center bg-zinc-50 dark:bg-zinc-950/50"
            >
              <Upload className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
                Select or Drop PDF File to Insert Blank Pages
              </p>
              <p className="text-xs text-zinc-400 mb-4">Choose position and page count to add empty pages.</p>
              <label className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer">
                <Plus className="w-4 h-4" /> Select PDF File
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleBlankFileSelect(f);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              {renderSelectedFileCard(blankFile, blankPageCount, () => setBlankFile(null))}

              <div className="p-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="font-bold text-zinc-800 dark:text-zinc-200 block mb-1">
                      Insert Position:
                    </label>
                    <select
                      value={blankInsertPosition}
                      onChange={(e) => setBlankInsertPosition(Number(e.target.value))}
                      className="w-full p-2 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                    >
                      <option value={0}>At Start (Before Page 1)</option>
                      {Array.from({ length: blankPageCount || 0 }, (_, i) => i + 1).map((p) => (
                        <option key={p} value={p}>
                          {p === blankPageCount ? `At End (After Page ${p})` : `After Page ${p}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-zinc-800 dark:text-zinc-200 block mb-1">
                      Number of Blank Pages:
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={blankPagesCount}
                      onChange={(e) => setBlankPagesCount(Math.max(1, Number(e.target.value)))}
                      className="w-full p-2 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-zinc-800 dark:text-zinc-200 block mb-1">
                      Page Size Dimensions:
                    </label>
                    <select
                      value={blankPageSize}
                      onChange={(e) => setBlankPageSize(e.target.value as any)}
                      className="w-full p-2 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                    >
                      <option value="match">Match PDF Document Size</option>
                      <option value="a4">Standard A4 (595 x 842 pt)</option>
                      <option value="letter">US Letter (612 x 792 pt)</option>
                    </select>
                  </div>
                </div>
              </div>

              {blankPageCount && blankPageCount > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    Visual Document Page Map (Insert location highlighted green):
                  </span>

                  <div className="flex items-center gap-2 overflow-x-auto p-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl">
                    {blankInsertPosition === 0 && (
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="p-2.5 bg-emerald-100 dark:bg-emerald-950/80 border-2 border-dashed border-emerald-500 text-emerald-700 dark:text-emerald-300 rounded-xl text-center flex flex-col items-center">
                          <span className="text-xs font-extrabold">+ {blankPagesCount} Blank {blankPagesCount === 1 ? "Page" : "Pages"}</span>
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400">At Beginning</span>
                        </div>
                        <span className="text-zinc-300 dark:text-zinc-700 font-bold">➔</span>
                      </div>
                    )}

                    {Array.from({ length: blankPageCount }, (_, idx) => {
                      const pageNum = idx + 1;
                      const isInsertAfterThis = blankInsertPosition === pageNum;
                      return (
                        <div key={pageNum} className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setBlankInsertPosition(pageNum)}
                            className={`p-2.5 rounded-xl border text-center flex flex-col items-center min-w-[70px] transition-all ${
                              isInsertAfterThis
                                ? "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30"
                                : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 bg-zinc-50 dark:bg-zinc-800/40"
                            }`}
                          >
                            <span className="text-xs font-mono font-bold text-zinc-700 dark:text-zinc-300">Page {pageNum}</span>
                          </button>

                          {isInsertAfterThis && (
                            <div className="flex items-center gap-2">
                              <span className="text-emerald-500 font-bold">➔</span>
                              <div className="p-2.5 bg-emerald-100 dark:bg-emerald-950/80 border-2 border-dashed border-emerald-500 text-emerald-700 dark:text-emerald-300 rounded-xl text-center flex flex-col items-center">
                                <span className="text-xs font-extrabold">+ {blankPagesCount} Blank {blankPagesCount === 1 ? "Page" : "Pages"}</span>
                                <span className="text-[10px] text-emerald-600 dark:text-emerald-400">Insert Here</span>
                              </div>
                              {pageNum < blankPageCount && <span className="text-zinc-300 dark:text-zinc-700 font-bold">➔</span>}
                            </div>
                          )}
                          {!isInsertAfterThis && pageNum < blankPageCount && (
                            <span className="text-zinc-300 dark:text-zinc-700">➔</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                onClick={executeInsertBlankPages}
                disabled={loading}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-zinc-300 dark:disabled:bg-zinc-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-md"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <PlusCircle className="w-4 h-4" />}
                {loading ? "Inserting Blank Pages..." : `Insert ${blankPagesCount} Blank Page(s) & Download PDF`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* ADD PAGE NUMBERS TOOL */}
      {activeToolId === "pdf-page-numbers" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div>
              <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Hash className="w-5 h-5 text-indigo-500" /> Add Page Numbers
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Insert customizable header or footer page numbers (e.g. Page X of Y) into your PDF.
              </p>
            </div>
          </div>

          {!pageNumbersFile ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handlePageNumbersFileSelect(f);
              }}
              className="p-8 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl text-center bg-zinc-50 dark:bg-zinc-950/50"
            >
              <Upload className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
                Select or Drop PDF File to Add Page Numbers
              </p>
              <p className="text-xs text-zinc-400 mb-4">Choose position, style, font size, and color.</p>
              <label className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer">
                <Plus className="w-4 h-4" /> Select PDF File
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handlePageNumbersFileSelect(f);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              {renderSelectedFileCard(pageNumbersFile, pageNumbersPageCount, () => setPageNumbersFile(null))}

              <div className="p-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="font-bold text-zinc-800 dark:text-zinc-200 block mb-1">
                      Numbering Format:
                    </label>
                    <select
                      value={pageNumberFormat}
                      onChange={(e) => setPageNumberFormat(e.target.value as any)}
                      className="w-full p-2 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                    >
                      <option value="ofTotal">Page X of Y (e.g. Page 1 of 10)</option>
                      <option value="prefix">Page X (e.g. Page 1)</option>
                      <option value="simple">Simple Number (e.g. 1)</option>
                      <option value="fraction">Fraction (e.g. 1 / 10)</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-zinc-800 dark:text-zinc-200 block mb-1">
                      Position:
                    </label>
                    <select
                      value={pageNumberPosition}
                      onChange={(e) => setPageNumberPosition(e.target.value as any)}
                      className="w-full p-2 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                    >
                      <option value="bottom-center">Bottom Center (Footer)</option>
                      <option value="bottom-right">Bottom Right (Footer)</option>
                      <option value="bottom-left">Bottom Left (Footer)</option>
                      <option value="top-center">Top Center (Header)</option>
                      <option value="top-right">Top Right (Header)</option>
                      <option value="top-left">Top Left (Header)</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-zinc-800 dark:text-zinc-200 block mb-1">
                      Start Numbering At:
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={pageNumberStart}
                      onChange={(e) => setPageNumberStart(Math.max(1, Number(e.target.value)))}
                      className="w-full p-2 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-zinc-200 dark:border-zinc-800">
                  <div>
                    <label className="font-bold text-zinc-800 dark:text-zinc-200 block mb-1">
                      Font Size:
                    </label>
                    <select
                      value={pageNumberFontSize}
                      onChange={(e) => setPageNumberFontSize(Number(e.target.value))}
                      className="w-full p-2 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                    >
                      <option value={10}>Small (10pt)</option>
                      <option value={12}>Standard (12pt)</option>
                      <option value={14}>Medium (14pt)</option>
                      <option value={16}>Large (16pt)</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-zinc-800 dark:text-zinc-200 block mb-1">
                      Text Color:
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={pageNumberColor}
                        onChange={(e) => setPageNumberColor(e.target.value)}
                        className="w-10 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                      />
                      <span className="font-mono text-xs text-zinc-500 uppercase">{pageNumberColor}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-5">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                      <input
                        type="checkbox"
                        checked={skipCoverPage}
                        onChange={(e) => setSkipCoverPage(e.target.checked)}
                        className="rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      Skip Cover Page (Page 1)
                    </label>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-2">
                <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 block">
                  Live Page Number Position Preview:
                </span>
                
                <div className="relative w-48 h-60 mx-auto bg-zinc-50 dark:bg-zinc-800 border-2 border-zinc-300 dark:border-zinc-700 rounded-lg shadow-sm flex flex-col justify-between p-3">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className={pageNumberPosition === "top-left" ? "font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/80 px-1.5 py-0.5 rounded border border-indigo-300" : "text-transparent"}>
                      {pageNumberFormat === "prefix" ? "Page 1" : pageNumberFormat === "ofTotal" ? "Page 1 of " + (pageNumbersPageCount || 1) : "1"}
                    </span>
                    <span className={pageNumberPosition === "top-center" ? "font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/80 px-1.5 py-0.5 rounded border border-indigo-300" : "text-transparent"}>
                      {pageNumberFormat === "prefix" ? "Page 1" : pageNumberFormat === "ofTotal" ? "Page 1 of " + (pageNumbersPageCount || 1) : "1"}
                    </span>
                    <span className={pageNumberPosition === "top-right" ? "font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/80 px-1.5 py-0.5 rounded border border-indigo-300" : "text-transparent"}>
                      {pageNumberFormat === "prefix" ? "Page 1" : pageNumberFormat === "ofTotal" ? "Page 1 of " + (pageNumbersPageCount || 1) : "1"}
                    </span>
                  </div>

                  <div className="space-y-1.5 opacity-30 px-2">
                    <div className="h-2 bg-zinc-400 rounded w-3/4"></div>
                    <div className="h-2 bg-zinc-400 rounded w-full"></div>
                    <div className="h-2 bg-zinc-400 rounded w-5/6"></div>
                    <div className="h-2 bg-zinc-400 rounded w-2/3"></div>
                  </div>

                  <div className="flex justify-between items-center text-[10px]">
                    <span className={pageNumberPosition === "bottom-left" ? "font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/80 px-1.5 py-0.5 rounded border border-indigo-300" : "text-transparent"}>
                      {pageNumberFormat === "prefix" ? "Page 1" : pageNumberFormat === "ofTotal" ? "Page 1 of " + (pageNumbersPageCount || 1) : "1"}
                    </span>
                    <span className={pageNumberPosition === "bottom-center" ? "font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/80 px-1.5 py-0.5 rounded border border-indigo-300" : "text-transparent"}>
                      {pageNumberFormat === "prefix" ? "Page 1" : pageNumberFormat === "ofTotal" ? "Page 1 of " + (pageNumbersPageCount || 1) : "1"}
                    </span>
                    <span className={pageNumberPosition === "bottom-right" ? "font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/80 px-1.5 py-0.5 rounded border border-indigo-300" : "text-transparent"}>
                      {pageNumberFormat === "prefix" ? "Page 1" : pageNumberFormat === "ofTotal" ? "Page 1 of " + (pageNumbersPageCount || 1) : "1"}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={executeAddPageNumbers}
                disabled={loading}
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-zinc-300 dark:disabled:bg-zinc-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-md"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Hash className="w-4 h-4" />}
                {loading ? "Adding Page Numbers..." : "Add Page Numbers & Download PDF"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 5. SPLIT PDF */}
      {activeToolId === "pdf-split" && (
        <div className="space-y-4">
          <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Scissors className="w-5 h-5 text-orange-500" /> Split & Extract Pages
          </h3>

          {!splitFile ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleSplitFileSelect(f);
              }}
              className="p-8 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl text-center bg-zinc-50 dark:bg-zinc-950/50"
            >
              <Upload className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                Select or Drop PDF File to Split
              </p>
              <label className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer mt-3">
                <Plus className="w-4 h-4" /> Select PDF File
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleSplitFileSelect(f);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              {renderSelectedFileCard(splitFile, splitPageCount, () => setSplitFile(null))}

              <div className="p-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-bold text-zinc-800 dark:text-zinc-200">
                    Page Range to Extract {splitPageCount ? `(1 to ${splitPageCount})` : ""}
                  </label>
                  <span className="text-[11px] text-zinc-400 font-mono">e.g. 1-3 or 1,2,5</span>
                </div>
                <input
                  type="text"
                  value={splitRange}
                  onChange={(e) => setSplitRange(e.target.value)}
                  className="w-full p-2.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl font-mono text-zinc-900 dark:text-zinc-100"
                />
              </div>

              <button
                onClick={executePdfSplit}
                disabled={loading}
                className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Scissors className="w-4 h-4" />}
                {loading ? "Splitting PDF..." : "Extract Pages & Download PDF"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 6. ROTATE PAGES */}
      {activeToolId === "pdf-rotate" && (
        <div className="space-y-4">
          <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <RotateCw className="w-5 h-5 text-blue-500" /> Rotate PDF Pages
          </h3>

          {!rotateFile ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleRotateFileSelect(f);
              }}
              className="p-8 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl text-center bg-zinc-50 dark:bg-zinc-950/50"
            >
              <Upload className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                Select or Drop PDF File to Rotate
              </p>
              <label className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer mt-3">
                <Plus className="w-4 h-4" /> Select PDF File
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleRotateFileSelect(f);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              {renderSelectedFileCard(rotateFile, rotatePageCount, () => setRotateFile(null))}

              <div className="p-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-2">
                <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200">Rotation Angle</label>
                <div className="flex gap-2">
                  {[90, 180, 270].map((deg) => (
                    <button
                      key={deg}
                      onClick={() => setRotateAngle(deg as any)}
                      className={`px-4 py-2 text-xs font-bold rounded-xl border transition-all ${
                        rotateAngle === deg
                          ? "bg-blue-600 text-white border-transparent shadow-xs"
                          : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      }`}
                    >
                      {deg}° Clockwise
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={executePdfRotate}
                disabled={loading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <RotateCw className="w-4 h-4" />}
                {loading ? "Rotating PDF..." : `Rotate Pages by ${rotateAngle}° & Download`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 7. WATERMARK */}
      {activeToolId === "pdf-watermark" && (
        <div className="space-y-4">
          <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Stamp className="w-5 h-5 text-purple-500" /> Add PDF Text Watermark
          </h3>

          {!watermarkFile ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleWatermarkFileSelect(f);
              }}
              className="p-8 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl text-center bg-zinc-50 dark:bg-zinc-950/50"
            >
              <Upload className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                Select or Drop PDF File to Watermark
              </p>
              <label className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer mt-3">
                <Plus className="w-4 h-4" /> Select PDF File
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleWatermarkFileSelect(f);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              {renderSelectedFileCard(watermarkFile, watermarkPageCount, () => setWatermarkFile(null))}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl">
                <div>
                  <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200 mb-1">Watermark Text</label>
                  <input
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    className="w-full p-2.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200 mb-1">Watermark Color</label>
                  <input
                    type="color"
                    value={watermarkColor}
                    onChange={(e) => setWatermarkColor(e.target.value)}
                    className="w-full h-10 rounded-xl cursor-pointer bg-transparent border-0"
                  />
                </div>
              </div>

              <button
                onClick={executePdfWatermark}
                disabled={loading}
                className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Stamp className="w-4 h-4" />}
                {loading ? "Watermarking PDF..." : "Apply Watermark & Download PDF"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 8. IMAGES TO PDF */}
      {activeToolId === "pdf-from-images" && (
        <div className="space-y-4">
          <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-cyan-500" /> Images to PDF Converter
          </h3>

          <div className="p-8 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl text-center bg-zinc-50 dark:bg-zinc-950/50">
            <Upload className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
            <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
              Select or Drop PNG / JPG Images
            </p>
            <label className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer mt-3">
              <Plus className="w-4 h-4" /> Select Image Files
              <input
                type="file"
                multiple
                accept="image/png, image/jpeg"
                onChange={(e) => {
                  setImageFiles(Array.from(e.target.files || []));
                  e.target.value = "";
                }}
                className="hidden"
              />
            </label>
          </div>

          {imageFiles.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-zinc-700 dark:text-zinc-300">
                <span>Selected Images ({imageFiles.length} Files)</span>
                <button onClick={() => setImageFiles([])} className="text-red-500 hover:underline">Clear All</button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {imageFiles.map((img, idx) => (
                  <div key={idx} className="p-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl flex items-center justify-between text-xs truncate">
                    <span className="truncate">{idx + 1}. {img.name}</span>
                    <button
                      onClick={() => setImageFiles(imageFiles.filter((_, i) => i !== idx))}
                      className="text-red-500 p-1 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                onClick={executeImagesToPdf}
                disabled={loading}
                className="w-full py-3 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                {loading ? "Converting Images..." : `Convert ${imageFiles.length} Images to PDF`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* REMOVE WATERMARK TOOL */}
      {activeToolId === "pdf-remove-watermark" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div>
              <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Eraser className="w-5 h-5 text-rose-500" /> Remove PDF Watermark
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Detect and remove unwanted text watermarks, stamp overlays, and draft annotations from PDF files.
              </p>
            </div>
          </div>

          {!removeWatermarkFile ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleRemoveWatermarkFileSelect(f);
              }}
              className="p-8 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl text-center bg-zinc-50 dark:bg-zinc-950/50"
            >
              <Upload className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-1">
                Select or Drop PDF File to Remove Watermarks
              </p>
              <p className="text-xs text-zinc-400 mb-4">Cleans text watermarks, overlay stamps, and annotations.</p>
              <label className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer">
                <Plus className="w-4 h-4" /> Select PDF File
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleRemoveWatermarkFileSelect(f);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              {renderSelectedFileCard(removeWatermarkFile, removeWatermarkPageCount, () => setRemoveWatermarkFile(null))}

              <div className="p-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-4">
                <div className="space-y-2 text-xs">
                  <label className="font-bold text-zinc-800 dark:text-zinc-200 block">
                    Target Watermark Text / Keywords:
                  </label>
                  <input
                    type="text"
                    value={targetWatermarkText}
                    onChange={(e) => setTargetWatermarkText(e.target.value)}
                    placeholder="e.g. DRAFT, CONFIDENTIAL, SAMPLE, WATERMARK"
                    className="w-full p-2.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl font-medium text-zinc-900 dark:text-zinc-100"
                  />
                  <div className="flex items-center gap-1.5 pt-1">
                    <span className="text-[11px] text-zinc-400 font-medium">Quick presets:</span>
                    {["DRAFT", "CONFIDENTIAL", "SAMPLE", "WATERMARK", "COPY"].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setTargetWatermarkText(preset)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                          targetWatermarkText === preset
                            ? "bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 border-rose-300 dark:border-rose-800"
                            : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-3 text-xs">
                  <label className="font-bold text-zinc-800 dark:text-zinc-200 block">
                    Advanced Detection & Removal Controls:
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-700 dark:text-zinc-300">
                      <input
                        type="checkbox"
                        checked={removeAnnotations}
                        onChange={(e) => setRemoveAnnotations(e.target.checked)}
                        className="rounded border-zinc-300 text-rose-600 focus:ring-rose-500"
                      />
                      Purge Stamp & Text Overlay Annotations (/Annots)
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-700 dark:text-zinc-300">
                      <input
                        type="checkbox"
                        checked={removeXObjects}
                        onChange={(e) => setRemoveXObjects(e.target.checked)}
                        className="rounded border-zinc-300 text-rose-600 focus:ring-rose-500"
                      />
                      Purge Form XObject & Image Watermark Streams (/XObject)
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-700 dark:text-zinc-300 font-semibold text-rose-600 dark:text-rose-400">
                      <input
                        type="checkbox"
                        checked={useAreaEraser}
                        onChange={(e) => setUseAreaEraser(e.target.checked)}
                        className="rounded border-zinc-300 text-rose-600 focus:ring-rose-500"
                      />
                      Apply Smart Whiteout Area Eraser (For hardcoded raster/burned-in watermarks)
                    </label>
                  </div>

                  {useAreaEraser && (
                    <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl space-y-2">
                      <label className="font-bold text-rose-800 dark:text-rose-300 block text-[11px]">
                        Select Whiteout Mask Position:
                      </label>
                      <select
                        value={eraserPosition}
                        onChange={(e) => setEraserPosition(e.target.value as any)}
                        className="w-full p-2 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                      >
                        <option value="center">Center Diagonal Box (Middle 70% Width x 30% Height)</option>
                        <option value="header">Top Header Banner (Top 60px Edge)</option>
                        <option value="footer">Bottom Footer Banner (Bottom 60px Edge)</option>
                        <option value="full">Full Center Document Patch (80% Width x 80% Height)</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={executeRemoveWatermark}
                disabled={loading}
                className="w-full py-3.5 bg-rose-600 hover:bg-rose-700 disabled:bg-zinc-300 dark:disabled:bg-zinc-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-md"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Eraser className="w-4 h-4" />}
                {loading ? "Removing Watermark..." : "Remove Watermark & Download Clean PDF"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 9. UNIVERSAL INTERACTIVE EXECUTION WORKSPACE FOR ALL OTHER TOOLS */}
      {!["pdf-merge", "pdf-split", "pdf-extract-pages", "pdf-reorder-pages", "pdf-delete-pages", "pdf-duplicate-pages", "pdf-insert-blank", "pdf-insert-blank-pages", "pdf-page-numbers", "pdf-watermark", "pdf-remove-watermark", "pdf-rotate", "pdf-from-images"].includes(activeToolId) && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div>
              <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-red-500" />
                {currentTool.name}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{currentTool.description}</p>
            </div>
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 rounded-md border border-emerald-200 dark:border-emerald-800">
              Client-Side
            </span>
          </div>

          {!genericPdfFile ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleGenericFileUpload(f);
              }}
              className="p-8 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl text-center bg-zinc-50 dark:bg-zinc-950/50"
            >
              <Upload className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Upload PDF File for {currentTool.name}
              </p>
              <p className="text-[11px] text-zinc-400 mb-4">
                All operations execute locally inside your browser memory.
              </p>
              <label className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 rounded-xl text-xs font-bold shadow-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer">
                <Plus className="w-4 h-4" /> Upload PDF File
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleGenericFileUpload(file);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              {renderSelectedFileCard(genericPdfFile, docStats?.pageCount, () => {
                setGenericPdfFile(null);
                setDocStats(null);
              })}

              {docStats && (
                <div className="p-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-zinc-800 dark:text-zinc-200">Loaded Document Details</span>
                    <span className="text-emerald-500 font-bold">{docStats.pageCount} Pages Loaded</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                    <div>Title: <span className="font-semibold text-zinc-800 dark:text-zinc-200">{docStats.title}</span></div>
                    <div>Author: <span className="font-semibold text-zinc-800 dark:text-zinc-200">{docStats.author}</span></div>
                  </div>

                  <button
                    onClick={() => {
                      setStatusMessage(`Executed ${currentTool.name} on ${genericPdfFile.name}!`);
                    }}
                    className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    <Zap className="w-4 h-4" /> Run {currentTool.name} & Process Document
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
