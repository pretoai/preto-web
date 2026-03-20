import { useState, useEffect } from "react";
import { getCacheConfig, updateCacheConfig, getCacheStats } from "@/services/api";

export default function SettingsCache() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [enabled, setEnabled] = useState(false);
  const [ttlSeconds, setTtlSeconds] = useState(3600);
  const [semanticEnabled, setSemanticEnabled] = useState(false);
  const [similarityThreshold, setSimilarityThreshold] = useState(0.95);
  const [excludedModels, setExcludedModels] = useState("");

  const [stats, setStats] = useState<{
    total_requests: number;
    cache_hits: number;
    hit_rate: number;
    estimated_savings_usd: number;
  } | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [config, cacheStats] = await Promise.all([
        getCacheConfig(),
        getCacheStats(),
      ]);
      setEnabled(config.enabled);
      setTtlSeconds(config.ttl_seconds);
      setSemanticEnabled(config.semantic_enabled);
      setSimilarityThreshold(config.similarity_threshold);
      setExcludedModels(config.excluded_models?.join(", ") || "");
      setStats(cacheStats);
    } catch {
      // defaults already set
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const models = excludedModels
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean);

      await updateCacheConfig({
        enabled,
        ttl_seconds: ttlSeconds,
        semantic_enabled: semanticEnabled,
        similarity_threshold: similarityThreshold,
        excluded_models: models,
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-muted-foreground text-sm">Loading cache settings...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Caching</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Cache LLM responses to reduce costs and latency for repeated or similar requests.
        </p>
      </div>

      {/* Stats Card */}
      {stats && stats.total_requests > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 rounded-lg border border-border bg-muted/50 text-center">
            <div className="text-2xl font-bold text-foreground">{(stats.hit_rate * 100).toFixed(1)}%</div>
            <div className="text-xs text-muted-foreground mt-1">Hit Rate</div>
          </div>
          <div className="p-4 rounded-lg border border-border bg-muted/50 text-center">
            <div className="text-2xl font-bold text-foreground">{stats.cache_hits.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground mt-1">Cache Hits</div>
          </div>
          <div className="p-4 rounded-lg border border-border bg-muted/50 text-center">
            <div className="text-2xl font-bold text-green-400">${stats.estimated_savings_usd.toFixed(2)}</div>
            <div className="text-xs text-muted-foreground mt-1">Estimated Savings</div>
          </div>
        </div>
      )}

      {/* Exact-match Cache Toggle */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-foreground">Exact-Match Cache</label>
        <div className="flex items-start gap-4 p-4 rounded-lg border border-border bg-muted/50">
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => setEnabled(!enabled)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              enabled ? "bg-blue-600" : "bg-muted"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition-transform ${
                enabled ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
          <div>
            <div className="text-sm font-medium text-foreground">
              {enabled ? "Enabled" : "Disabled"}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Caches identical requests (same model, messages, temperature, and max_tokens) using SHA-256 hashing.
              Cached responses are returned instantly with zero LLM cost.
            </div>
          </div>
        </div>
      </div>

      {/* TTL */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Cache TTL</label>
        <select
          value={ttlSeconds}
          onChange={(e) => setTtlSeconds(parseInt(e.target.value))}
          className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:border-blue-500"
        >
          <option value={300}>5 minutes</option>
          <option value={900}>15 minutes</option>
          <option value={1800}>30 minutes</option>
          <option value={3600}>1 hour</option>
          <option value={7200}>2 hours</option>
          <option value={14400}>4 hours</option>
          <option value={86400}>24 hours</option>
        </select>
        <p className="text-xs text-muted-foreground">
          How long cached responses are kept before expiring.
        </p>
      </div>

      {/* Semantic Cache Toggle */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-foreground">Semantic Cache</label>
        <div className="flex items-start gap-4 p-4 rounded-lg border border-border bg-muted/50">
          <button
            type="button"
            role="switch"
            aria-checked={semanticEnabled}
            onClick={() => setSemanticEnabled(!semanticEnabled)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              semanticEnabled ? "bg-blue-600" : "bg-muted"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition-transform ${
                semanticEnabled ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
          <div>
            <div className="text-sm font-medium text-foreground">
              {semanticEnabled ? "Enabled" : "Disabled"}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Uses vector embeddings to find semantically similar cached prompts (e.g. "capital of France" matches
              "What is France's capital?"). Falls back to exact-match if unavailable.
            </div>
          </div>
        </div>
      </div>

      {/* Similarity Threshold */}
      {semanticEnabled && (
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">
            Similarity Threshold: {similarityThreshold.toFixed(2)}
          </label>
          <input
            type="range"
            min={0.8}
            max={1.0}
            step={0.01}
            value={similarityThreshold}
            onChange={(e) => setSimilarityThreshold(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>0.80 (more matches)</span>
            <span>1.00 (exact only)</span>
          </div>
        </div>
      )}

      {/* Excluded Models */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Excluded Models</label>
        <textarea
          value={excludedModels}
          onChange={(e) => setExcludedModels(e.target.value)}
          placeholder="e.g. gpt-4o, claude-opus-4-5"
          rows={2}
          className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-blue-500 resize-none font-mono"
        />
        <p className="text-xs text-muted-foreground">
          Comma-separated model names that should always bypass the cache.
        </p>
      </div>

      <button
        type="button"
        onClick={handleSave}
        disabled={saving}
        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-md transition-colors"
      >
        {saving ? "Saving..." : "Save Changes"}
      </button>
    </div>
  );
}
