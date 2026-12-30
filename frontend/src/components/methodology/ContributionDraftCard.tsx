"use client";

import * as React from "react";
import { Check, Copy, Download, FileEdit } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Textarea } from "@/components/ui";

function downloadText(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function ContributionDraftCard() {
  const [kind, setKind] = React.useState<"correction" | "source_suggestion">("correction");
  const [materialSlug, setMaterialSlug] = React.useState("");
  const [field, setField] = React.useState("");
  const [proposedValue, setProposedValue] = React.useState("");
  const [sourceRef, setSourceRef] = React.useState("");
  const [rationale, setRationale] = React.useState("");
  const [copied, setCopied] = React.useState(false);

  const isValid = materialSlug.trim().length >= 2 && sourceRef.trim().length >= 5 && field.trim().length >= 2;

  const buildPayload = () => ({
    submission_type: kind,
    status: "draft_pending_review",
    material_slug: materialSlug.trim().toLowerCase(),
    field_or_property: field.trim(),
    proposed_value_with_units: proposedValue.trim() || null,
    primary_source_doi_or_url: sourceRef.trim(),
    rationale_and_conditions: rationale.trim() || null,
    created_at: new Date().toISOString(),
  });

  const buildMarkdown = () =>
    [
      `### Scientific ${kind === "correction" ? "Correction" : "Source Suggestion"} — \`${materialSlug.trim().toLowerCase()}\``,
      ``,
      `- **Field / Property:** ${field.trim()}`,
      `- **Proposed Value (with units):** ${proposedValue.trim() || "N/A"}`,
      `- **Primary Source (DOI / URL):** ${sourceRef.trim()}`,
      `- **Conditions / Rationale:** ${rationale.trim() || "Not specified"}`,
      ``,
      `> *Submitted via MATTERX review-gated draft builder. Requires provenance verification before entering curated datasets.*`,
    ].join("\n");

  const handleCopyMarkdown = async () => {
    if (!isValid) return;
    try {
      await navigator.clipboard.writeText(buildMarkdown());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <FileEdit className="h-4 w-4 text-brand-fg" /> Scientific Correction &amp; Source Draft Builder
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-xs">
        <p className="text-ink-muted">
          Prepare a structured correction or source suggestion for human review. Drafts require a primary DOI or URL and are <strong>never</strong> automatically written into curated MATTERX datasets.
        </p>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] text-ink-muted">Submission Type</label>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as "correction" | "source_suggestion")}
              aria-label="Submission type"
              className="h-9 w-full rounded-[8px] border border-line-strong bg-canvas px-2.5 text-xs text-ink"
            >
              <option value="correction">Property / Data Correction</option>
              <option value="source_suggestion">New Source Suggestion</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-ink-muted">Material Slug *</label>
            <Input
              placeholder="e.g. pet, aluminium"
              value={materialSlug}
              onChange={(e) => setMaterialSlug(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-ink-muted">Field / Property *</label>
            <Input
              placeholder="e.g. Density (g/cm3)"
              value={field}
              onChange={(e) => setField(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-ink-muted">Proposed Value + Unit</label>
            <Input
              placeholder="e.g. 1.38 g/cm3"
              value={proposedValue}
              onChange={(e) => setProposedValue(e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] text-ink-muted">Primary Source DOI or URL *</label>
            <Input
              placeholder="https://doi.org/10.xxxx/... or official URL"
              value={sourceRef}
              onChange={(e) => setSourceRef(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-ink-muted">Test Conditions / Rationale</label>
            <Textarea
              rows={2}
              placeholder="Standard, temperature, sample purity, or rationale..."
              value={rationale}
              onChange={(e) => setRationale(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" size="sm" disabled={!isValid} onClick={handleCopyMarkdown}>
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied Markdown
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Copy Issue Markdown
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={!isValid}
            onClick={() =>
              downloadText(
                `matterx-contribution-${materialSlug.trim().toLowerCase() || "draft"}.json`,
                JSON.stringify(buildPayload(), null, 2),
                "application/json;charset=utf-8"
              )
            }
          >
            <Download className="h-3.5 w-3.5" /> Export JSON
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
