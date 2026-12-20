"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Camera, FileCheck, Search, UploadCloud } from "lucide-react";
import { matterxApi } from "@/lib/api";
import type { ScannerAnalyzeResponse } from "@/lib/types";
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

export default function ScannerPage() {
  const router = useRouter();
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [validationError, setValidationError] = React.useState<string | null>(null);
  const [analyzing, setAnalyzing] = React.useState(false);
  const [result, setResult] = React.useState<ScannerAnalyzeResponse | null>(null);
  const [manualQuery, setManualQuery] = React.useState("");

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setValidationError(null);
    setResult(null);
    const file = e.target.files?.[0];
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

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setAnalyzing(true);
    setValidationError(null);
    try {
      const res = await matterxApi.analyzeImage(selectedFile);
      setResult(res);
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
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Material Scanner
          </h1>
          <Badge variant="cyan">Epistemic Safeguards Enforced</Badge>
        </div>
        <p className="text-xs text-slate-400 sm:text-sm">
          Upload an image for tentative visual screening when a vision provider is configured, or jump directly to manual material lookup.
        </p>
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
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-700/80 bg-graphite-950/60 p-8 text-center transition hover:border-teal-500/50">
              <UploadCloud className="h-8 w-8 text-teal-400" />
              <div className="text-sm font-medium text-slate-200">
                Select material image (JPEG, PNG, WEBP, GIF — max {MAX_MB} MB)
              </div>
              <div className="text-xs text-slate-400">
                {selectedFile
                  ? `${selectedFile.name} (${(selectedFile.size / 1024).toFixed(1)} KB)`
                  : "Click to choose an image file from your device"}
              </div>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Upload material image"
              />
            </label>

            {validationError && <ErrorState title="File Validation Error" message={validationError} />}

            {previewUrl && (
              <div className="space-y-3">
                <div className="overflow-hidden rounded-xl border border-slate-800 bg-graphite-950">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Uploaded material preview"
                    className="max-h-72 w-full object-contain"
                  />
                </div>
                <div className="flex justify-end">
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
          <Card>
            <CardHeader>
              <CardTitle>Analysis Result &amp; Provider State</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {!result ? (
                <p className="leading-relaxed text-slate-400">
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
                  </div>

                  {!result.available ? (
                    <div className="rounded-lg border border-amber-500/35 bg-amber-950/20 p-3.5 text-amber-100">
                      <div className="flex items-center gap-1.5 font-semibold">
                        <AlertTriangle className="h-4 w-4 text-amber-400" /> Automated Identification Unavailable
                      </div>
                      <p className="mt-1.5 leading-relaxed text-amber-200/85">{result.message}</p>
                    </div>
                  ) : result.identification_result ? (
                    <div className="space-y-2 rounded-lg border border-teal-500/35 bg-teal-950/20 p-3.5">
                      <div className="font-semibold text-teal-300">
                        Tentative Visual Class: {result.identification_result.suspected_material_name || "Unknown"}
                      </div>
                      <div className="text-slate-300">
                        Confidence: {result.identification_result.confidence || "low"}
                      </div>
                    </div>
                  ) : null}

                  <div className="rounded-lg border border-slate-800 bg-graphite-950/70 p-3 text-slate-300">
                    <div className="font-semibold text-slate-200">Epistemic Limitation</div>
                    <p className="mt-1 text-slate-400">{result.epistemic_limitation}</p>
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
              <p className="text-xs text-slate-400">
                Look up resin codes (#1 PET, #2 HDPE, #3 PVC, #5 PP), metal types, or common objects manually in the curated catalog.
              </p>
              <form onSubmit={handleManualSearch} className="flex gap-2">
                <Input
                  value={manualQuery}
                  onChange={(e) => setManualQuery(e.target.value)}
                  placeholder="e.g. PET, PVC, Copper, Battery..."
                />
                <Button type="submit" size="md">
                  <Search className="h-4 w-4" />
                </Button>
              </form>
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
                    className="rounded border border-slate-800 bg-graphite-950 px-2.5 py-1 text-[11px] text-slate-300 hover:border-teal-500/45 hover:text-teal-300"
                  >
                    {cat.label}
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
