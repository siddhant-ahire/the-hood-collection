"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

type Reaction = "LIKE" | "DISLIKE";

interface ReactionSummary {
  likes: number;
  dislikes: number;
  reaction: Reaction | null;
}

interface BatchReactionContext {
  visitorId: string;
  summaries: Record<string, ReactionSummary>;
  loading: boolean;
  error: string;
  updateSummary: (slug: string, summary: ReactionSummary) => void;
}

const BatchReactionContext = createContext<BatchReactionContext | null>(null);
const VISITOR_STORAGE_KEY = "hood-collection-visitor-id";
const EMPTY_SUMMARY: ReactionSummary = { likes: 0, dislikes: 0, reaction: null };

export function ProductReactionsBatchProvider({ slugs, children }: { slugs: string[]; children: React.ReactNode }) {
  const [visitorId, setVisitorId] = useState("");
  const [summaries, setSummaries] = useState<Record<string, ReactionSummary>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const slugsKey = slugs.join("\n");

  useEffect(() => {
    try {
      let id = localStorage.getItem(VISITOR_STORAGE_KEY);
      if (!id) {
        id = crypto.randomUUID();
        localStorage.setItem(VISITOR_STORAGE_KEY, id);
      }
      setVisitorId(id);
    } catch {
      setError("Your browser could not save your reaction ID.");
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!visitorId || !slugsKey) return;
    let active = true;
    const params = new URLSearchParams({ visitorId });
    for (const slug of slugsKey.split("\n")) params.append("slug", slug);
    setLoading(true);
    setSummaries({});
    setError("");
    fetch(`/api/products/reactions?${params}`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load reactions.");
        if (active) setSummaries(result.summaries as Record<string, ReactionSummary>);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load reactions.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [slugsKey, visitorId]);

  const updateSummary = useCallback((slug: string, summary: ReactionSummary) => {
    setSummaries((current) => ({ ...current, [slug]: summary }));
  }, []);
  const value = useMemo(() => ({ visitorId, summaries, loading, error, updateSummary }), [visitorId, summaries, loading, error, updateSummary]);

  return <BatchReactionContext.Provider value={value}>{children}</BatchReactionContext.Provider>;
}

export function ProductReactions({ slug, compact = false }: { slug: string; compact?: boolean }) {
  const batch = useContext(BatchReactionContext);
  const [localVisitorId, setLocalVisitorId] = useState("");
  const [localSummary, setLocalSummary] = useState(EMPTY_SUMMARY);
  const [localLoading, setLocalLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [localError, setLocalError] = useState("");
  const visitorId = batch?.visitorId ?? localVisitorId;
  const inBatch = batch !== null;
  const summary = batch?.summaries[slug] ?? localSummary;
  const loading = batch?.loading ?? localLoading;
  const error = localError || batch?.error || "";

  const likeClass = summary.reaction === "LIKE"
    ? compact ? "border-ink text-ink" : "border-ink bg-ink text-white"
    : compact ? "border-transparent text-muted hover:border-line hover:text-ink" : "border-line hover:border-ink";
  const dislikeClass = summary.reaction === "DISLIKE"
    ? compact ? "border-ink text-ink" : "border-ink bg-ink text-white"
    : compact ? "border-transparent text-muted hover:border-line hover:text-ink" : "border-line hover:border-ink";

  useEffect(() => {
    if (inBatch) return;
    try {
      let id = localStorage.getItem(VISITOR_STORAGE_KEY);
      if (!id) {
        id = crypto.randomUUID();
        localStorage.setItem(VISITOR_STORAGE_KEY, id);
      }
      setLocalVisitorId(id);
    } catch {
      setLocalError("Your browser could not save your reaction ID.");
      setLocalLoading(false);
    }
  }, [inBatch]);

  useEffect(() => {
    if (inBatch || !localVisitorId) return;
    let active = true;
    setLocalLoading(true);
    setLocalSummary(EMPTY_SUMMARY);
    setLocalError("");
    fetch(`/api/products/${encodeURIComponent(slug)}/reactions?visitorId=${encodeURIComponent(localVisitorId)}`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load reactions.");
        if (active) setLocalSummary(result as ReactionSummary);
      })
      .catch((loadError: unknown) => {
        if (active) setLocalError(loadError instanceof Error ? loadError.message : "Could not load reactions.");
      })
      .finally(() => {
        if (active) setLocalLoading(false);
      });
    return () => { active = false; };
  }, [inBatch, localVisitorId, slug]);

  async function react(reaction: Reaction) {
    setLocalError("");
    setSaving(true);
    try {
      const response = await fetch(`/api/products/${encodeURIComponent(slug)}/reactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitorId, reaction }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save your reaction.");
      if (batch) batch.updateSummary(slug, result as ReactionSummary);
      else setLocalSummary(result as ReactionSummary);
    } catch (saveError) {
      setLocalError(saveError instanceof Error ? saveError.message : "Could not save your reaction.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className={compact ? "mt-3" : "mt-8 border-t border-line pt-8 md:mt-10"} aria-label="Product reactions">
      {!compact && (
        <>
          <h2 className="text-xl tracking-tightest">What do you think?</h2>
          <p className="mt-2 text-sm text-muted">No account needed.</p>
        </>
      )}
      <div className={`flex flex-wrap ${compact ? "gap-2" : "mt-5 gap-3"}`}>
        <button
          type="button"
          onClick={() => void react("LIKE")}
          disabled={loading || saving}
          aria-pressed={summary.reaction === "LIKE"}
          className={`transition-all duration-200 disabled:opacity-50 ${compact ? "border-b px-1 py-1 text-[9px] uppercase tracking-[0.1em]" : "border px-5 py-3 text-sm"} ${likeClass}`}
        >
          Like <span className="ml-1 text-muted">{summary.likes}</span>
        </button>
        <button
          type="button"
          onClick={() => void react("DISLIKE")}
          disabled={loading || saving}
          aria-pressed={summary.reaction === "DISLIKE"}
          className={`transition-all duration-200 disabled:opacity-50 ${compact ? "border-b px-1 py-1 text-[9px] uppercase tracking-[0.1em]" : "border px-5 py-3 text-sm"} ${dislikeClass}`}
        >
          Dislike <span className="ml-1 text-muted">{summary.dislikes}</span>
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
    </section>
  );
}
