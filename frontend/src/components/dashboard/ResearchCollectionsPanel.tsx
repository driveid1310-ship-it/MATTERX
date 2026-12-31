"use client";

import * as React from "react";
import Link from "next/link";
import { Download, FolderPlus, Link2, Search, Share2, Trash2 } from "lucide-react";
import { useAuth } from "@/components/layout/AuthProvider";
import { matterxApi } from "@/lib/api";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input } from "@/components/ui";

const COLLECTIONS_KEY = "matterx_research_collections_v1";

export interface LocalResearchCollection {
  id: string;
  name: string;
  notes: string;
  materialSlugs: string[];
  updatedAt: string;
  isShared?: boolean;
  shareToken?: string | null;
  shareExpiresAt?: string | null;
}

function loadCollections(): LocalResearchCollection[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(COLLECTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCollections(items: LocalResearchCollection[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COLLECTIONS_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

function downloadJson(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function ResearchCollectionsPanel({
  suggestedSlugs = [],
}: {
  suggestedSlugs?: string[];
}) {
  const { user } = useAuth();
  const [collections, setCollections] = React.useState<LocalResearchCollection[]>([]);
  const [name, setName] = React.useState("");
  const [slugsInput, setSlugsInput] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [filterQuery, setFilterQuery] = React.useState("");
  const [syncMode, setSyncMode] = React.useState<"cloud" | "local">("local");
  const [syncError, setSyncError] = React.useState<string | null>(null);

  const handleToggleShare = async (col: LocalResearchCollection) => {
    if (!user || syncMode !== "cloud") return;
    setSyncError(null);
    try {
      if (col.isShared) {
        await matterxApi.revokeCollectionShare(col.id);
        setCollections((prev) =>
          prev.map((c) =>
            c.id === col.id ? { ...c, isShared: false, shareToken: null, shareExpiresAt: null } : c
          )
        );
      } else {
        const res = await matterxApi.shareCollection(col.id, 30);
        setCollections((prev) =>
          prev.map((c) =>
            c.id === col.id
              ? {
                  ...c,
                  isShared: res.is_shared,
                  shareToken: res.share_token,
                  shareExpiresAt: res.share_expires_at,
                }
              : c
          )
        );
        if (res.share_token) {
          const shareUrl = `${window.location.origin}/api/v1/dashboard/shared/${encodeURIComponent(res.share_token)}`;
          try {
            await navigator.clipboard.writeText(shareUrl);
            setCopiedId(`share-${col.id}`);
            window.setTimeout(() => setCopiedId(null), 1800);
          } catch {
            // clipboard unavailable
          }
        }
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : "Could not update collection sharing.");
    }
  };

  const filteredCollections = React.useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return collections;
    return collections.filter((c) =>
      `${c.name} ${c.notes} ${c.materialSlugs.join(" ")}`.toLowerCase().includes(q)
    );
  }, [collections, filterQuery]);

  React.useEffect(() => {
    let active = true;
    if (!user) {
      setSyncMode("local");
      setCollections(loadCollections());
      return;
    }
    matterxApi
      .listCollections()
      .then((rows) => {
        if (!active) return;
        setSyncMode("cloud");
        setSyncError(null);
        setCollections(
          rows.map((r) => ({
            id: r.id,
            name: r.name,
            notes: r.notes || "",
            materialSlugs: r.material_slugs,
            updatedAt: r.updated_at,
          }))
        );
      })
      .catch(() => {
        if (!active) return;
        setSyncMode("local");
        setCollections(loadCollections());
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    const rawSlugs = slugsInput
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const uniqueSlugs = Array.from(new Set(rawSlugs));
    setSyncError(null);

    if (user && syncMode === "cloud") {
      try {
        const created = await matterxApi.createCollection({
          name: cleanName,
          notes: notes.trim() || undefined,
          material_slugs: uniqueSlugs,
        });
        setCollections((prev) => [
          {
            id: created.id,
            name: created.name,
            notes: created.notes || "",
            materialSlugs: created.material_slugs,
            updatedAt: created.updated_at,
          },
          ...prev,
        ]);
        setName("");
        setSlugsInput("");
        setNotes("");
        return;
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : "Could not save collection to account.");
        return;
      }
    }

    const entry: LocalResearchCollection = {
      id: `${Date.now()}`,
      name: cleanName,
      notes: notes.trim(),
      materialSlugs: uniqueSlugs,
      updatedAt: new Date().toISOString(),
    };
    const next = [entry, ...collections].slice(0, 20);
    setCollections(next);
    saveCollections(next);
    setName("");
    setSlugsInput("");
    setNotes("");
  };

  const handleDelete = async (id: string) => {
    setSyncError(null);
    if (user && syncMode === "cloud") {
      try {
        await matterxApi.deleteCollection(id);
        setCollections((prev) => prev.filter((c) => c.id !== id));
        return;
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : "Could not delete collection.");
        return;
      }
    }
    const next = collections.filter((c) => c.id !== id);
    setCollections(next);
    saveCollections(next);
  };

  const handleCopyCompareLink = async (col: LocalResearchCollection) => {
    if (col.materialSlugs.length < 2) return;
    const url = `${window.location.origin}/engineering?tab=compare&materials=${encodeURIComponent(
      col.materialSlugs.slice(0, 4).join(",")
    )}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(col.id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <Card className="premium-card">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <FolderPlus className="h-4 w-4 text-brand-fg" />{" "}
            {syncMode === "cloud" ? "Research Collections" : "Local Research Collections"} ({collections.length})
            {syncMode === "cloud" && <Badge variant="emerald">Synced</Badge>}
          </CardTitle>
          {collections.length > 0 && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => downloadJson(`matterx-collections-${Date.now()}.json`, collections)}
            >
              <Download className="h-3.5 w-3.5" /> Export All
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4 text-xs">
        {syncError && <p className="text-[11px] text-rose-500">{syncError}</p>}
        <p className="text-ink-muted">
          {syncMode === "cloud"
            ? "Synced privately to your MATTERX account. Optionally generate revocable read-only share links (30-day expiry, zero personal info exposed)."
            : "Group material slugs into browser-local research collections with notes and one-click shareable Engineering comparison links. Sign in to sync across devices."}
        </p>

        {collections.length > 0 && (
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            <Input
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Filter collections by name, note, or slug..."
              aria-label="Filter research collections"
              className="h-8 pl-8 text-xs"
            />
          </div>
        )}

        <form onSubmit={handleCreate} className="grid gap-2.5 sm:grid-cols-3">
          <Input
            placeholder="Collection name (e.g. Bottle Polymers)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            placeholder="Slugs: pet, hdpe, pp"
            value={slugsInput}
            onChange={(e) => setSlugsInput(e.target.value)}
          />
          <div className="flex gap-2">
            <Input
              placeholder="Optional research notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <Button type="submit" size="sm">
              Save
            </Button>
          </div>
        </form>

        {suggestedSlugs.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-ink-muted">Quick add from saved:</span>
            {suggestedSlugs.slice(0, 6).map((slug) => (
              <button
                key={slug}
                type="button"
                onClick={() =>
                  setSlugsInput((prev) =>
                    prev.trim()
                      ? `${prev.trim().replace(/,+$/, "")}, ${slug}`
                      : slug
                  )
                }
                className="rounded border border-line bg-subtle/50 px-2 py-0.5 font-mono text-[10px] text-ink-secondary hover:border-brand/50 hover:text-brand-fg"
              >
                + {slug}
              </button>
            ))}
          </div>
        )}

        {collections.length === 0 ? (
          <div className="rounded-md border border-dashed border-line p-4 text-center text-ink-muted">
            No local collections yet. Create one above to organize materials for comparison or notes.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {filteredCollections.map((col) => (
              <div key={col.id} className="space-y-2 rounded-md border border-line bg-subtle/40 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 font-display text-sm font-semibold text-ink">
                      <span>{col.name}</span>
                      {col.isShared && <Badge variant="emerald">Shared</Badge>}
                    </div>
                    <div className="text-[10px] text-ink-muted">
                      Updated {new Date(col.updatedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(col.id)}
                    className="text-ink-muted hover:text-rose-500"
                    aria-label={`Delete collection ${col.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {col.notes && <p className="text-ink-secondary">{col.notes}</p>}
                <div className="flex flex-wrap gap-1.5">
                  {col.materialSlugs.map((slug) => (
                    <Link key={slug} href={`/materials/${slug}`}>
                      <Badge variant="cyan" className="font-mono hover:border-brand">
                        {slug}
                      </Badge>
                    </Link>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {col.materialSlugs.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => handleCopyCompareLink(col)}
                      className="inline-flex items-center gap-1 rounded border border-line bg-surface px-2 py-1 text-[11px] font-medium text-ink hover:border-brand/50 hover:text-brand-fg"
                    >
                      <Share2 className="h-3 w-3" />
                      {copiedId === col.id ? "Link Copied" : "Share Compare"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => downloadJson(`matterx-collection-${col.id}.json`, col)}
                    className="inline-flex items-center gap-1 rounded border border-line bg-surface px-2 py-1 text-[11px] font-medium text-ink-secondary hover:border-brand/50 hover:text-ink"
                  >
                    <Download className="h-3 w-3" /> JSON
                  </button>
                  {syncMode === "cloud" && (
                    <button
                      type="button"
                      onClick={() => handleToggleShare(col)}
                      className="inline-flex items-center gap-1 rounded border border-line bg-surface px-2 py-1 text-[11px] font-medium text-ink-secondary hover:border-brand/50 hover:text-brand-fg"
                    >
                      <Link2 className="h-3 w-3" />
                      {col.isShared
                        ? copiedId === `share-${col.id}`
                          ? "Share Link Copied"
                          : "Revoke Share"
                        : "Create Share Link"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
