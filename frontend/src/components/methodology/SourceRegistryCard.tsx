"use client";

import * as React from "react";
import { BookOpen, ExternalLink, Search } from "lucide-react";
import { matterxApi } from "@/lib/api";
import type { SourceRecord } from "@/lib/types";
import { Badge, Card, CardContent, CardHeader, CardTitle, Input } from "@/components/ui";

export function SourceRegistryCard() {
  const [sources, setSources] = React.useState<SourceRecord[]>([]);
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    matterxApi
      .listSources()
      .then((rows) => {
        if (active) setSources(rows);
      })
      .catch(() => {
        if (active) setError("Could not load registered scientific sources.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sources;
    return sources.filter((s) =>
      `${s.title} ${s.authors_or_org || ""} ${s.publisher || ""} ${s.doi || ""} ${s.source_type || ""}`
        .toLowerCase()
        .includes(q)
    );
  }, [sources, query]);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <BookOpen className="h-4 w-4 text-brand-fg" /> Source &amp; Evidence Registry ({sources.length})
          </CardTitle>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter title, publisher, or DOI..."
              aria-label="Filter scientific sources"
              className="h-8 pl-8 text-xs"
            />
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2.5 text-xs">
        {loading ? (
          <p className="text-ink-muted">Loading registered sources...</p>
        ) : error ? (
          <p className="text-rose-500">{error}</p>
        ) : filtered.length === 0 ? (
          <p className="text-ink-muted">No sources match &ldquo;{query}&rdquo;.</p>
        ) : (
          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
            {filtered.map((src) => (
              <div
                key={src.id}
                className="rounded-md border border-line bg-subtle/35 p-3 transition-colors hover:border-line-strong"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold leading-snug text-ink">{src.title}</div>
                    <div className="mt-0.5 text-[11px] text-ink-muted">
                      {[src.authors_or_org, src.publisher, src.publication_date].filter(Boolean).join(" · ")}
                    </div>
                  </div>
                  <Badge className="shrink-0 whitespace-nowrap" variant="cyan">
                    {(src.source_type || "reference").replace(/_/g, " ")}
                  </Badge>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px]">
                  {src.doi && (
                    <span className="font-mono text-ink-secondary">DOI: {src.doi}</span>
                  )}
                  {src.url && (
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-brand-fg hover:underline"
                    >
                      Open Source <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                {src.license_terms && (
                  <p className="mt-1 text-[10.5px] text-ink-muted">{src.license_terms}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
