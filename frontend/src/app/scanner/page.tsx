"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Camera, FileCheck, Search, UploadCloud } from "lucide-react";
import { matterxApi } from "@/lib/api";
import type { ScannerAnalyzeResponse, ScannerLabelParseResponse } from "@/lib/types";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  Input,
  SafetyBanner,
} from "@/components/ui";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_MB = 8;
const SCAN_HISTORY_KEY = "matterx_scanner_history_v1";

const RESIN_CODES: Array<{ code: string; label: string; href: string; note: string }> = [
  { code: "1", label: "PET", href: "/materials/pet", note: "Polyethylene terephthalate" },
  { code: "2", label: "HDPE", href: "/materials/hdpe", note: "High-density polyethylene" },
  { code: "3", label: "PVC", href: "/materials/pvc", note: "Polyvinyl chloride (HCl hazard)" },
  { code: "4", label: "LDPE", href: "/materials/ldpe", note: "Low-density polyethylene" },
  { code: "5", label: "PP", href: "/materials/pp", note: "Polypropylene" },
  { code: "6", label: "PS", href: "/materials/ps", note: "Polystyrene" },
  { code: "7", label: "OTHER", href: "/explorer?category=plastics-polymers", note: "Mixed / multilayer / specialty" },
];

interface ScanHistoryItem {
  filename: string;
  dimensions: string | null;
  status: string;
  timestamp: string;
}

function loadScanHistory(): ScanHistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SCAN_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

interface ImageQualityStats {
  width: number;
  height: number;
  megapixels: number;
  aspectRatio: string;
  meanLuminance: number | null;
  warnings: string[];
}

function inspectImageLocally(img: HTMLImageElement): ImageQualityStats {
  const w = img.naturalWidth || 0;
  const h = img.naturalHeight || 0;
  const mp = w > 0 && h > 0 ? Number(((w * h) / 1_000_000).toFixed(2)) : 0;
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const d = w > 0 && h > 0 ? gcd(w, h) : 1;
  const aspectRatio = w > 0 && h > 0 ? `${Math.round(w / d)}:${Math.round(h / d)}` : "—";

  let meanLuminance: number | null = null;
  const warnings: string[] = [];
  if (w > 0 && h > 0) {
    if (w < 400 || h < 400) warnings.push("Low resolution (<400px) — fine surface/label cues may be lost.");
    try {
      const sample = 64;
      const canvas = document.createElement("canvas");
      canvas.width = sample;
      canvas.height = sample;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, sample, sample);
        const data = ctx.getImageData(0, 0, sample, sample).data;
        let sum = 0;
        const count = data.length / 4;
        for (let i = 0; i < data.length; i += 4) {
          sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
        }
        meanLuminance = Math.round(sum / count);
        if (meanLuminance < 45) warnings.push("Image appears underexposed / very dark.");
        if (meanLuminance > 220) warnings.push("Image appears overexposed / washed out.");
      }
    } catch {
      // canvas read unavailable
    }
  }
  return { width: w, height: h, megapixels: mp, aspectRatio, meanLuminance, warnings };
}

export default function ScannerPage() {
  const router = useRouter();
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [qualityStats, setQualityStats] = React.useState<ImageQualityStats | null>(null);
  const [validationError, setValidationError] = React.useState<string | null>(null);
  const [analyzing, setAnalyzing] = React.useState(false);
  const [result, setResult] = React.useState<ScannerAnalyzeResponse | null>(null);
  const [manualQuery, setManualQuery] = React.useState("");
  const [isDragging, setIsDragging] = React.useState(false);
  const [scanHistory, setScanHistory] = React.useState<ScanHistoryItem[]>([]);
  const [labelText, setLabelText] = React.useState("");
  const [labelParsing, setLabelParsing] = React.useState(false);
  const [labelResult, setLabelResult] = React.useState<ScannerLabelParseResponse | null>(null);
  const [labelError, setLabelError] = React.useState<string | null>(null);

  const handleParseLabel = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = labelText.trim();
    if (!trimmed) return;
    setLabelParsing(true);
    setLabelError(null);
    try {
      const res = await matterxApi.parseScannerLabel(trimmed);
      setLabelResult(res);
    } catch (err) {
      setLabelError(err instanceof Error ? err.message : "Could not parse label text.");
    } finally {
      setLabelParsing(false);
    }
  };

  React.useEffect(() => {
    setScanHistory(loadScanHistory());
  }, []);

  const validateAndSelectFile = (file: File | undefined) => {
    setValidationError(null);
    setResult(null);
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setSelectedFile(null);
      setPreviewUrl(null);
      setValidationError(`Unsupported file type '${file.type || "unknown"}'. Upload JPEG, PNG, WEBP, or GIF.`);
      return;
    }

    if (file.size > MAX_MB * 1024 * 1024) {
      setSelectedFile(null);
      setPreviewUrl(null);
      setValidationError(`Image exceeds the ${MAX_MB} MB upload limit.`);
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    validateAndSelectFile(e.target.files?.[0]);
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    validateAndSelectFile(e.dataTransfer.files?.[0]);
  };

  const handleClearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setQualityStats(null);
    setResult(null);
    setValidationError(null);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setAnalyzing(true);
    setValidationError(null);
    try {
      const res = await matterxApi.analyzeImage(selectedFile);
      setResult(res);
      setScanHistory((prev) => {
        const entry: ScanHistoryItem = {
          filename: res.filename,
          dimensions: res.image_dimensions
            ? `${res.image_dimensions.width}×${res.image_dimensions.height} ${res.image_dimensions.format}`
            : null,
          status: res.available ? "Screened" : "Validated (No vision provider)",
          timestamp: new Date().toISOString(),
        };
        const next = [entry, ...prev].slice(0, 6);
        try {
          window.localStorage.setItem(SCAN_HISTORY_KEY, JSON.stringify(next));
        } catch {
          // ignore quota errors
        }
        return next;
      });
    } catch (err) {
      setValidationError(err instanceof Error ? err.message : "Image analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleManualSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = manualQuery.trim();
    router.push(q ? `/explorer?q=${encodeURIComponent(q)}` : "/explorer");
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="space-y-2">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-brand-fg">
            05 / Visual Screening Instrument
          </p>
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">
            Material <span className="font-serif font-normal italic text-ink-secondary">Scanner</span>
          </h1>
          <p className="max-w-2xl text-xs leading-relaxed text-ink-muted sm:text-sm">
            Upload or capture an image for local quality diagnostics and tentative screening when a vision provider is configured, or jump straight to ASTM D7611 resin codes.
          </p>
        </div>
        <Badge variant="cyan">Epistemic Safeguards Enforced</Badge>
      </div>

      <SafetyBanner
        classification="unknown_insufficient"
        message="CRITICAL SCIENTIFIC LIMITATION: A photograph can NEVER establish exact chemical composition, polymer resin grade, plasticizer/flame-retardant additives, or metal alloy stoichiometry. Never select a thermal or chemical process based solely on visual appearance."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Upload & Preview */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Image Upload &amp; Validation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`group flex min-h-56 cursor-pointer flex-col items-center justify-center gap-3 rounded-[8px] border-2 border-dashed p-8 text-center transition-colors duration-150 ${
                isDragging
                  ? "border-brand bg-brand-soft/60"
                  : "border-line-strong bg-canvas hover:border-brand hover:bg-brand-soft/30"
              }`}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-[8px] border border-brand/25 bg-brand-soft text-brand-fg transition-transform duration-150 group-hover:-translate-y-0.5">
                <UploadCloud className="h-6 w-6" />
              </span>
              <div className="text-sm font-medium text-ink">
                Drag &amp; drop or select a material image
              </div>
              <div className="text-xs text-ink-muted">
                {selectedFile
                  ? `${selectedFile.name} (${(selectedFile.size / 1024).toFixed(1)} KB)`
                  : `Supported: JPEG, PNG, WEBP, GIF — max ${MAX_MB} MB`}
              </div>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Upload material image"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-line bg-subtle/60 px-3 py-1.5 font-medium text-ink transition-colors hover:border-brand/50 hover:text-brand-fg">
                <Camera className="h-3.5 w-3.5" />
                Capture from Camera (Mobile)
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="sr-only"
                  aria-label="Capture material image with camera"
                />
              </label>
              <span className="text-[11px] text-ink-muted">
                Quality diagnostics run locally in your browser.
              </span>
            </div>

            {validationError && <ErrorState title="File Validation Error" message={validationError} />}

            {previewUrl && (
              <div className="space-y-3">
                <div className="overflow-hidden rounded-lg border border-line bg-subtle/30">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Uploaded material preview"
                    onLoad={(e) => setQualityStats(inspectImageLocally(e.currentTarget))}
                    className="max-h-72 w-full object-contain"
                  />
                </div>
                {qualityStats && (
                  <div className="space-y-1.5 rounded-md border border-line bg-subtle/40 p-3 text-[11px]">
                    <div className="flex flex-wrap gap-2 font-mono text-ink-secondary">
                      <span>{qualityStats.width}×{qualityStats.height}px</span>
                      <span>· {qualityStats.megapixels} MP</span>
                      <span>· Aspect {qualityStats.aspectRatio}</span>
                      {qualityStats.meanLuminance !== null && (
                        <span>· Luma {qualityStats.meanLuminance}/255</span>
                      )}
                    </div>
                    {qualityStats.warnings.map((w, i) => (
                      <div key={i} className="text-amber-600 dark:text-amber-400">
                        • {w}
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button variant="ghost" size="sm" onClick={handleClearFile} disabled={analyzing}>
                    Remove Image
                  </Button>
                  <Button onClick={handleAnalyze} disabled={analyzing}>
                    <Camera className="h-4 w-4" />
                    {analyzing ? "Validating & Checking Provider..." : "Analyze Uploaded Image"}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Screening Result & Manual Fallback */}
        <div className="space-y-5 lg:col-span-5">
          <Card className="premium-card">
            <CardHeader>
              <CardTitle>Analysis Result &amp; Provider State</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {!result ? (
                <p className="leading-relaxed text-ink-muted">
                  Upload and submit an image to validate format/dimensions and query the configured vision screening provider (if enabled).
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant={result.available ? "emerald" : "amber"}>
                      {result.available ? "Vision Screening Ready" : "Vision Provider Unavailable"}
                    </Badge>
                    {result.image_dimensions && (
                      <Badge variant="cyan">
                        <FileCheck className="h-3 w-3" /> {result.image_dimensions.width}×{result.image_dimensions.height} {result.image_dimensions.format}
                      </Badge>
                    )}
                    {result.image_dimensions &&
                      (result.image_dimensions.width < 400 || result.image_dimensions.height < 400) && (
                        <Badge variant="amber">Low resolution (&lt;400px)</Badge>
                      )}
                  </div>

                  {!result.available ? (
                    <div className="rounded-md border border-amber-300 bg-amber-50 p-3.5 text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/25 dark:text-amber-100">
                      <div className="flex items-center gap-1.5 font-semibold">
                        <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-400" /> Automated Identification Unavailable
                      </div>
                      <p className="mt-1.5 leading-relaxed text-amber-800 dark:text-amber-200/85">{result.message}</p>
                    </div>
                  ) : result.identification_result ? (
                    <div className="space-y-2 rounded-md border border-teal-300 bg-teal-50 p-3.5 dark:border-teal-500/35 dark:bg-teal-950/25">
                      <div className="font-semibold text-teal-800 dark:text-teal-300">
                        Tentative Visual Class: {result.identification_result.suspected_material_name || "Unknown"}
                      </div>
                      <div className="text-ink-secondary">
                        Confidence: {result.identification_result.confidence || "low"}
                      </div>
                    </div>
                  ) : null}

                  <div className="rounded-md border border-line bg-subtle/50 p-3 text-ink-secondary">
                    <div className="font-semibold text-ink">Epistemic Limitation</div>
                    <p className="mt-1 text-ink-muted">{result.epistemic_limitation}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Manual Material Search</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-ink-muted">
                Look up resin codes (#1 PET, #2 HDPE, #3 PVC, #5 PP), metal types, or common objects manually in the curated catalog.
              </p>
              <form onSubmit={handleManualSearch} className="flex gap-2">
                <Input
                  value={manualQuery}
                  onChange={(e) => setManualQuery(e.target.value)}
                  placeholder="e.g. PET, PVC, Copper, Battery..."
                />
                <Button type="submit" size="md" aria-label="Search materials manually">
                  <Search className="h-4 w-4" />
                </Button>
              </form>
              <div className="border-t border-line pt-3">
                <div className="mb-2 text-[11px] font-medium text-ink-muted">
                  Resin Identification Code Quick Lookup (ASTM D7611):
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {RESIN_CODES.map((rc) => (
                    <Link
                      key={rc.code}
                      href={rc.href}
                      className="rounded-md border border-line bg-subtle/50 px-2.5 py-2 text-left transition-colors hover:border-brand/50 hover:text-brand-fg"
                      title={rc.note}
                    >
                      <div className="font-mono text-xs font-semibold text-ink">
                        #{rc.code} {rc.label}
                      </div>
                      <div className="truncate text-[10px] text-ink-muted">{rc.note}</div>
                    </Link>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  { slug: "plastics-polymers", label: "Plastics & Polymers" },
                  { slug: "metals-alloys", label: "Metals & Alloys" },
                  { slug: "glass-ceramics", label: "Glass & Ceramics" },
                  { slug: "batteries-ewaste", label: "Batteries & E-Waste" },
                ].map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/explorer?category=${cat.slug}`}
                    className="rounded border border-line bg-subtle/60 px-2.5 py-1 text-[11px] text-ink-secondary hover:border-brand hover:text-brand-fg"
                  >
                    {cat.label}
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Printed Label / Recycling Code Parser (Offline)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <p className="text-ink-muted">
                Paste visible molded stamps or printed packaging marks (e.g., <code>01 PETE</code>, <code>05 PP</code>, <code>07 OTHER EN 13432</code>, <code>41 ALU</code>) to extract candidate material classes. Requires human confirmation.
              </p>
              <form onSubmit={handleParseLabel} className="flex gap-2">
                <Input
                  value={labelText}
                  onChange={(e) => setLabelText(e.target.value)}
                  placeholder="e.g., 01 PETE, 41 ALU, 07 OTHER..."
                  aria-label="Printed packaging label or resin code text"
                />
                <Button type="submit" size="sm" variant="secondary" disabled={labelParsing || !labelText.trim()}>
                  {labelParsing ? "Parsing..." : "Parse"}
                </Button>
              </form>
              {labelError && <ErrorState title="Label Parser Error" message={labelError} />}
              {labelResult && (
                <div className="space-y-2 rounded-md border border-line bg-subtle/40 p-3">
                  {labelResult.candidates.length > 0 && (
                    <div className="space-y-1.5">
                      {labelResult.candidates.map((c) => (
                        <div key={`${c.detected_code}-${c.candidate_material_slug}`} className="flex flex-wrap items-center justify-between gap-2">
                          <Link
                            href={`/materials/${c.candidate_material_slug}`}
                            className="font-mono font-semibold text-brand-fg hover:underline"
                          >
                            {c.detected_code} → {c.candidate_material_slug}
                          </Link>
                          <Badge variant={c.confidence === "moderate" ? "cyan" : "amber"}>
                            {c.confidence} confidence
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                  {labelResult.ambiguity_warnings.map((w, i) => (
                    <div key={i} className="text-[11px] text-amber-600 dark:text-amber-400">
                      • {w}
                    </div>
                  ))}
                  <div className="text-[10px] text-ink-muted">
                    Human confirmation required — markings do not verify purity, additives, or exact grade.
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {scanHistory.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-sm">Local Scan History</CardTitle>
                  <button
                    type="button"
                    onClick={() => {
                      setScanHistory([]);
                      try {
                        window.localStorage.removeItem(SCAN_HISTORY_KEY);
                      } catch {
                        // ignore
                      }
                    }}
                    className="text-[11px] text-ink-muted hover:text-rose-500"
                  >
                    Clear
                  </button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {scanHistory.map((item, idx) => (
                  <div
                    key={`${item.filename}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-subtle/40 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-mono text-[11px] font-medium text-ink">
                        {item.filename}
                      </div>
                      <div className="text-[10px] text-ink-muted">
                        {item.status}
                        {item.dimensions ? ` · ${item.dimensions}` : ""}
                      </div>
                    </div>
                    <span className="text-[10px] text-ink-muted">
                      {new Date(item.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
