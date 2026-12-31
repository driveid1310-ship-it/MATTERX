"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  Cpu,
  Database,
  Download,
  ExternalLink,
  HelpCircle,
  History,
  Send,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { matterxApi } from "@/lib/api";
import type { AdapterStatus, ResearchResponse } from "@/lib/types";
import { MaterialCard } from "@/components/materials/MaterialCard";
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
  Textarea,
} from "@/components/ui";

const SUGGESTED_QUESTIONS = [
  "How does PET chemical glycolysis differ from mechanical recycling?",
  "Why is selective polymer dissolution different from degradation?",
  "What hazards prevent non-industrial processing of spent lithium-ion batteries?",
  "Can cotton-polyester blended textiles be separated for recycling?",
];

function renderFormattedInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedScientificAnswer({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="space-y-3 text-xs leading-relaxed text-ink-secondary sm:text-sm">
      {blocks.map((block, idx) => {
        const lines = block.split("\n").filter((line) => line.trim().length > 0);
        if (lines.length > 0 && lines.every((line) => line.trim().startsWith("- "))) {
          return (
            <ul key={idx} className="space-y-1.5 pl-4">
              {lines.map((line, lineIdx) => (
                <li key={lineIdx} className="list-disc text-ink-secondary">
                  {renderFormattedInline(line.trim().slice(2))}
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className="space-y-1">
            {lines.map((line, lineIdx) => (
              <React.Fragment key={lineIdx}>
                {lineIdx > 0 && <br />}
                {renderFormattedInline(line)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

const HISTORY_KEY = "matterx_research_history_v1";
const MAX_HISTORY = 8;

interface ResearchHistoryEntry {
  id: string;
  question: string;
  materialSlug: string;
  timestamp: string;
  response: ResearchResponse;
}

function loadHistory(): ResearchHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY) : [];
  } catch {
    return [];
  }
}

function saveHistory(entries: ResearchHistoryEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY)));
  } catch {
    // ignore storage quota errors
  }
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function buildMarkdownReport(question: string, res: ResearchResponse): string {
  const refs = res.supporting_references.map((c, idx) => {
    const doiOrUrl = c.source.doi ? `DOI: ${c.source.doi}` : c.source.url || "No URL";
    return `${idx + 1}. **${c.source.title}** — ${c.source.authors_or_org}, ${c.source.publisher} (${c.source.publication_date}) [${doiOrUrl}]\n   - Relevance: ${c.relevance_note}`;
  });
  return [
    `# MATTERX Research Report`,
    ``,
    `- **Generated:** ${new Date().toISOString()}`,
    `- **Query:** ${question}`,
    `- **Retrieval Mode:** ${res.mode === "rag_llm" ? "RAG + Configured LLM" : "Deterministic Retrieval (No LLM Active)"}`,
    `- **Provider:** ${res.provider_name}`,
    `- **Confidence:** ${res.confidence}`,
    ``,
    `## Safety & Scope Notice`,
    res.safety_notice,
    ``,
    `## Evidence-Grounded Answer`,
    res.answer,
    ``,
    `## Uncertainty & Scope`,
    res.uncertainty_summary,
    ``,
    `## Missing Information`,
    ...res.missing_information.map((m) => `- ${m}`),
    ``,
    `## Supporting References`,
    ...(refs.length ? refs : ["No linked references returned for this query."]),
    ``,
    `---`,
    `*Exported from MATTERX (https://matterx.vercel.app). Non-operational scientific reference only.*`,
  ].join("\n");
}

function formatAdapterStatus(raw: string): string {
  const map: Record<string, string> = {
    available: "Available",
    requires_api_key: "Requires API Key",
    restricted_terms_no_scraping: "Restricted (No Scraping)",
    disabled: "Disabled",
  };
  return map[raw] || raw.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function AssistantClient() {
  const searchParams = useSearchParams();
  const initialMaterial = searchParams.get("material") || "";

  const [question, setQuestion] = React.useState(
    initialMaterial
      ? `Explain composition, degradation, separation, and documented transformation routes for ${initialMaterial}.`
      : ""
  );
  const [materialSlug, setMaterialSlug] = React.useState(initialMaterial);
  const [includeExternal, setIncludeExternal] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [response, setResponse] = React.useState<ResearchResponse | null>(null);
  const [adapters, setAdapters] = React.useState<AdapterStatus[]>([]);
  const [history, setHistory] = React.useState<ResearchHistoryEntry[]>([]);
  const [copiedCitationIdx, setCopiedCitationIdx] = React.useState<number | null>(null);

  React.useEffect(() => {
    matterxApi.listAdapters().then(setAdapters).catch(() => {});
    setHistory(loadHistory());
  }, []);

  const submitQuestion = async (qText: string) => {
    const clean = qText.trim();
    if (clean.length < 3) return;
    setLoading(true);
    setError(null);
    try {
      const res = await matterxApi.researchQuery({
        question: clean,
        material_slug: materialSlug.trim() || undefined,
        include_external_literature: includeExternal,
      });
      setResponse(res);
      setHistory((prev) => {
        const entry: ResearchHistoryEntry = {
          id: `${Date.now()}`,
          question: clean,
          materialSlug: materialSlug.trim(),
          timestamp: new Date().toISOString(),
          response: res,
        };
        const next = [entry, ...prev.filter((h) => h.question !== clean)].slice(0, MAX_HISTORY);
        saveHistory(next);
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to query Research Assistant.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCitation = async (idx: number, cit: ResearchResponse["supporting_references"][number]) => {
    const text = `${cit.source.authors_or_org} (${cit.source.publication_date}). ${cit.source.title}. ${cit.source.publisher}.${cit.source.doi ? ` https://doi.org/${cit.source.doi}` : cit.source.url ? ` ${cit.source.url}` : ""}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCitationIdx(idx);
      window.setTimeout(() => setCopiedCitationIdx(null), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuestion(question);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="space-y-2">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-brand-fg">
            04 / Source-Grounded Retrieval
          </p>
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink sm:text-4xl">
            Research <span className="font-serif font-normal italic text-ink-secondary">Assistant</span>
          </h1>
          <p className="max-w-2xl text-xs leading-relaxed text-ink-muted sm:text-sm">
            Query curated MATTERX records with linked citations and missing-data reporting. When no external LLM provider is configured, deterministic retrieval runs explicitly without simulating generative AI.
          </p>
        </div>
        <Badge variant="cyan">Deterministic &amp; RAG Ready</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Query Column */}
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardContent className="space-y-4">
              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-secondary">
                    Scientific Material Question
                  </label>
                  <Textarea
                    rows={3}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask about polymer dissolution, battery black-mass separation, PVC HCl hazards, or material compatibility..."
                    required
                    minLength={3}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-ink-muted">
                      Optional Material Focus Slug (e.g. pet, pvc, lithium-ion-battery)
                    </label>
                    <Input
                      value={materialSlug}
                      onChange={(e) => setMaterialSlug(e.target.value)}
                      placeholder="Optional material slug..."
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="flex cursor-pointer items-center gap-2 rounded-md border border-line bg-subtle/50 px-3 py-2 text-xs text-ink-secondary">
                      <input
                        type="checkbox"
                        checked={includeExternal}
                        onChange={(e) => setIncludeExternal(e.target.checked)}
                        className="accent-teal-700"
                      />
                      Query OpenAlex / Crossref open metadata
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-ink-muted">
                    Safety filter blocks operational chemical recipes and hazardous DIY steps.
                  </span>
                  <Button type="submit" disabled={loading || question.trim().length < 3}>
                    <Send className="h-3.5 w-3.5" />
                    {loading ? "Retrieving Evidence..." : "Submit Scientific Query"}
                  </Button>
                </div>
              </form>

              {response && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setResponse(null);
                      setError(null);
                      setQuestion("");
                    }}
                    className="text-[11px] font-medium text-ink-muted hover:text-brand-fg"
                  >
                    Clear response &amp; start new query
                  </button>
                </div>
              )}

              <div className="border-t border-line pt-3">
                <div className="mb-2 text-[11px] font-medium text-ink-muted">Example scientific prompts:</div>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        setQuestion(q);
                        submitQuestion(q);
                      }}
                      className="rounded-lg border border-line bg-subtle/50 px-3 py-2 text-left text-[11px] text-ink-secondary transition-colors hover:border-brand/50 hover:bg-brand-soft/70 hover:text-brand-fg"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {error && <ErrorState message={error} />}

          {response && (
            <div className="space-y-5">
              {/* Mode & Confidence Bar */}
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={response.provider_configured ? "teal" : "amber"}>
                  <Cpu className="h-3 w-3" />
                  Mode: {response.mode === "rag_llm" ? "RAG + Configured LLM" : "Deterministic Retrieval (No LLM Configured)"}
                </Badge>
                <Badge variant="cyan">Confidence: {response.confidence}</Badge>
                <Badge>Provider: {response.provider_name}</Badge>
              </div>

              <SafetyBanner
                classification={response.safety_notice.includes("SAFETY RESTRICTION") ? "hazardous_restricted" : "industrial_process"}
                message={response.safety_notice}
              />

              {/* Grounded Answer */}
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle>Evidence-Grounded Response</CardTitle>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          downloadFile(
                            `matterx-research-report-${Date.now()}.md`,
                            buildMarkdownReport(question.trim() || "Research Query", response),
                            "text/markdown;charset=utf-8"
                          )
                        }
                      >
                        <Download className="h-3.5 w-3.5" /> Export MD
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          downloadFile(
                            `matterx-research-report-${Date.now()}.json`,
                            JSON.stringify(
                              {
                                exported_at: new Date().toISOString(),
                                question: question.trim(),
                                material_slug: materialSlug.trim() || null,
                                ...response,
                              },
                              null,
                              2
                            ),
                            "application/json;charset=utf-8"
                          )
                        }
                      >
                        <Download className="h-3.5 w-3.5" /> JSON
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormattedScientificAnswer text={response.answer} />

                  <div className="grid gap-4 border-t border-line pt-4 md:grid-cols-2">
                    <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs dark:border-amber-500/30 dark:bg-amber-950/20">
                      <div className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-200">
                        <AlertCircle className="h-3.5 w-3.5" /> Uncertainty &amp; Scope
                      </div>
                      <p className="mt-1 text-amber-900 dark:text-slate-300">{response.uncertainty_summary}</p>
                    </div>
                    <div className="rounded-md border border-line bg-subtle/50 p-3 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-ink">
                        <HelpCircle className="h-3.5 w-3.5 text-brand-fg" /> Missing Information
                      </div>
                      <ul className="mt-1.5 space-y-1 text-ink-muted">
                        {response.missing_information.map((m, idx) => (
                          <li key={idx}>• {m}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {(response.citation_validation || (response.contradiction_notes && response.contradiction_notes.length > 0)) && (
                    <div className="space-y-2 rounded-md border border-line bg-subtle/40 p-3 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        {response.retrieval_mode && (
                          <Badge variant="cyan">{response.retrieval_mode.replace(/_/g, " ")}</Badge>
                        )}
                        {response.citation_validation && (
                          <Badge variant={response.citation_validation.valid ? "emerald" : "amber"}>
                            {response.citation_validation.valid
                              ? `Citations verified (${response.citation_validation.retrieved_source_count} retrieved)`
                              : `${response.citation_validation.unverified_dois.length} unverified DOI(s)`}
                          </Badge>
                        )}
                        {response.evidence_tiers_present &&
                          Object.entries(response.evidence_tiers_present).map(([tier, count]) => (
                            <Badge key={tier}>
                              {tier.replace(/_/g, " ")}: {count}
                            </Badge>
                          ))}
                      </div>
                      {response.contradiction_notes && response.contradiction_notes.length > 0 && (
                        <ul className="space-y-1 text-[11px] text-amber-700 dark:text-amber-300">
                          {response.contradiction_notes.map((note, idx) => (
                            <li key={idx}>• {note}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Supporting References */}
              {response.supporting_references.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-brand-fg" /> Supporting References
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5 text-xs">
                    {response.supporting_references.map((cit, idx) => (
                      <div
                        key={idx}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-subtle/40 p-3"
                      >
                        <div>
                          <div className="font-semibold text-ink">{cit.source.title}</div>
                          <div className="text-ink-muted">
                            {cit.source.authors_or_org} · {cit.source.publisher} ({cit.source.publication_date})
                          </div>
                          <div className="mt-1 text-ink-secondary">{cit.relevance_note}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyCitation(idx, cit)}
                            className="inline-flex items-center gap-1 rounded border border-line bg-surface px-2 py-1 text-[11px] font-medium text-ink-secondary hover:border-brand/50 hover:text-brand-fg"
                            aria-label="Copy formatted citation"
                          >
                            {copiedCitationIdx === idx ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-500" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" /> Cite
                              </>
                            )}
                          </button>
                          {cit.source.url && (
                            <a
                              href={cit.source.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-brand-fg hover:underline"
                            >
                              {cit.source.doi ? `DOI` : `Link`} <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {/* Relevant Materials */}
              {response.relevant_materials.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-display text-sm font-semibold text-ink">
                    Relevant Material Profiles
                  </h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    {response.relevant_materials.map((m) => (
                      <MaterialCard key={m.id} material={m} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Safety Policy & External Adapter Status */}
        <div className="space-y-4 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400" /> Reliability &amp; Safety Guardrails
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs leading-relaxed text-ink-muted">
              <p>
                MATTERX never invents DOIs, experimental yields, or chemical properties. If retrieved records do not cover your question, missing data is reported explicitly.
              </p>
              <p>
                Requests seeking operational chemical dissolution steps, strong acid ratios, or DIY battery/e-waste processing are refused for safety.
              </p>
            </CardContent>
          </Card>

          {history.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <History className="h-4 w-4 text-brand-fg" /> Local Session History
                  </CardTitle>
                  <button
                    type="button"
                    onClick={() => {
                      setHistory([]);
                      saveHistory([]);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-ink-muted hover:text-rose-500"
                    aria-label="Clear local research history"
                  >
                    <Trash2 className="h-3 w-3" /> Clear
                  </button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {history.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      setQuestion(entry.question);
                      setMaterialSlug(entry.materialSlug);
                      setResponse(entry.response);
                      setError(null);
                    }}
                    className="block w-full rounded-md border border-line bg-subtle/40 p-2.5 text-left transition-colors hover:border-brand/50 hover:bg-brand-soft/40"
                  >
                    <div className="line-clamp-2 font-medium text-ink">{entry.question}</div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-ink-muted">
                      <span>{entry.response.confidence} confidence</span>
                      <span>{new Date(entry.timestamp).toLocaleDateString()}</span>
                    </div>
                  </button>
                ))}
                <p className="pt-1 text-[10px] text-ink-muted">
                  Stored locally in your browser only — never sent to third-party servers.
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Database className="h-4 w-4 text-brand-fg" /> Scientific Source Adapters
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {adapters.map((a) => (
                <div key={a.adapter_name} className="rounded-md border border-line bg-subtle/40 p-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0 font-semibold leading-snug text-ink">{a.display_name}</span>
                    <Badge
                      className="shrink-0 whitespace-nowrap"
                      variant={
                        a.status === "available"
                          ? "emerald"
                          : a.status === "requires_api_key"
                            ? "amber"
                            : "rose"
                      }
                    >
                      {formatAdapterStatus(a.status)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-ink-muted">{a.license_summary}</p>
                </div>
              ))}
              <Link href="/explorer" className="block pt-1 text-center font-medium text-brand-fg hover:underline">
                Browse curated database manually
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
