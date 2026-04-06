import { useState, useEffect } from "react";
import {
  getRoutingConfig,
  updateRoutingConfig,
  enableLiveRouting,
  getRoutingRules,
  createRoutingRule,
  updateRoutingRule,
  deleteRoutingRule,
  getRoutingPresets,
  applyRoutingPreset,
  getDryRunSavings,
  getRoutingModels,
  getFallbackConfig,
  updateFallbackConfig,
  getFallbackStats,
} from "@/services/api";
import type { RoutingConfig, RoutingRule, FallbackConfig, FallbackStats } from "@/services/realApi";
import type { RoutingPreset } from "@/types";
import { Switch } from "@/components/ui/switch";
import { ArrowDownRight, Clock, DollarSign, Plus, Shield, Zap } from "lucide-react";

function PresetsSection({
  presets,
  applyingPreset,
  onApply,
}: {
  presets: RoutingPreset[];
  applyingPreset: string | null;
  onApply: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const applicablePresets = presets.filter((p) => p.applicable);
  const allNotApplicable = applicablePresets.length === 0;

  return (
    <div className="pt-2 border-t border-border">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center justify-between w-full py-2 text-left group"
      >
        <div>
          <span className="text-sm font-medium text-foreground">Quick Start Presets</span>
          {applicablePresets.length > 0 && (
            <span className="ml-2 text-xs bg-green-500/15 text-green-600 dark:text-green-400 px-1.5 py-0.5 rounded font-medium">
              {applicablePresets.length} available
            </span>
          )}
        </div>
        <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">
          {expanded ? "Hide" : "Show"} presets
        </span>
      </button>

      {expanded && (
        <div className="mt-2 space-y-3">
          <p className="text-xs text-muted-foreground">
            A preset instantly creates a bundle of routing rules tuned for a specific use case — no manual configuration.
            Rules created by a preset can be edited or deleted at any time.
          </p>

          {allNotApplicable ? (
            <div className="flex items-start gap-3 p-3 rounded-lg border border-border bg-muted/30">
              <Clock className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-foreground">Presets unlock after 7 days of traffic</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Preto analyses your request patterns to surface the most relevant presets. Come back once you have a week of traffic, or add rules manually above.
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {presets.map((p) => (
                    <span key={p.id} className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                      {p.name} · saves ~{p.typical_savings_pct}%
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-2">
              {presets.map((preset) => (
                <div
                  key={preset.id}
                  className={`p-3.5 rounded-lg border ${
                    preset.applicable
                      ? "border-border bg-muted/50"
                      : "border-border/40 bg-muted/10 opacity-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-foreground">{preset.name}</span>
                        <span className="text-xs text-green-500 font-medium">saves ~{preset.typical_savings_pct}%</span>
                        {!preset.applicable && (
                          <span className="text-xs text-muted-foreground">· needs more traffic data</span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{preset.description}</p>
                    </div>
                    <button
                      onClick={() => onApply(preset.id)}
                      disabled={!preset.applicable || applyingPreset === preset.id}
                      className="shrink-0 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-medium rounded-md transition-colors"
                    >
                      {applyingPreset === preset.id ? "Applying…" : "Apply"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function SettingsRouting() {
  const [config, setConfig] = useState<RoutingConfig | null>(null);
  const [rules, setRules] = useState<RoutingRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showRuleForm, setShowRuleForm] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<number | null>(null);
  const [ruleForm, setRuleForm] = useState({ name: "", max_tokens: "", target_model: "", target_provider: "openai" });
  const [presets, setPresets] = useState<RoutingPreset[]>([]);
  const [applyingPreset, setApplyingPreset] = useState<string | null>(null);
  const [dryRunSavings, setDryRunSavings] = useState<{ projected_savings_usd: number; simulated_requests: number; projection_period_days: number } | null>(null);
  const [availableModels, setAvailableModels] = useState<Record<string, { value: string; label: string }[]>>({});

  useEffect(() => {
    Promise.all([fetchConfig(), fetchRules(), fetchPresets(), fetchModels()]).finally(() => setLoading(false));
  }, []);

  async function fetchConfig() {
    try {
      const data = await getRoutingConfig();
      setConfig(data);
      if (data.enabled && data.dry_run_override) {
        getDryRunSavings().then(setDryRunSavings).catch(() => {});
      }
    } catch {
      setConfig({ enabled: false, dry_run: true, dry_run_override: true, confidence_threshold: 0.6, mode: "rule_based", paused_reason: null, simulation_ready: false });
    }
  }

  async function fetchRules() {
    try {
      const data = await getRoutingRules();
      setRules(data);
    } catch { /* ignore */ }
  }

  async function fetchPresets() {
    try {
      const data = await getRoutingPresets();
      setPresets(data.presets);
    } catch { /* ignore */ }
  }

  async function fetchModels() {
    try {
      const data = await getRoutingModels();
      setAvailableModels(data);
    } catch { /* ignore */ }
  }

  async function handleApplyPreset(presetId: string) {
    setApplyingPreset(presetId);
    try {
      await applyRoutingPreset(presetId);
      await fetchRules();
    } catch { /* ignore */ }
    finally {
      setApplyingPreset(null);
    }
  }

  async function toggleEnabled() {
    if (!config) return;
    setSaving(true);
    try {
      const data = await updateRoutingConfig({ enabled: !config.enabled });
      setConfig(data);
    } finally {
      setSaving(false);
    }
  }

  async function handleEnableLive() {
    setSaving(true);
    try {
      const data = await enableLiveRouting();
      setConfig(data);
    } finally {
      setSaving(false);
    }
  }

  function startEditRule(rule: RoutingRule) {
    setEditingRuleId(rule.id);
    setRuleForm({
      name: rule.name,
      max_tokens: rule.max_tokens ? String(rule.max_tokens) : "",
      target_model: rule.target_model,
      target_provider: rule.target_provider,
    });
    setShowRuleForm(true);
  }

  function startNewRule() {
    setEditingRuleId(null);
    setRuleForm({ name: "", max_tokens: "", target_model: "", target_provider: "openai" });
    setShowRuleForm(true);
  }

  async function submitRule() {
    if (!ruleForm.name || !ruleForm.target_model) return;
    const payload = {
      name: ruleForm.name,
      max_tokens: ruleForm.max_tokens ? parseInt(ruleForm.max_tokens) : null,
      target_model: ruleForm.target_model,
      target_provider: ruleForm.target_provider,
    };
    try {
      if (editingRuleId) {
        await updateRoutingRule(editingRuleId, payload);
      } else {
        await createRoutingRule(payload);
      }
      await fetchRules();
      setShowRuleForm(false);
      setEditingRuleId(null);
      setRuleForm({ name: "", max_tokens: "", target_model: "", target_provider: "openai" });
    } catch { /* ignore */ }
  }

  async function handleDeleteRule(id: number) {
    if (!confirm("Delete this routing rule?")) return;
    await deleteRoutingRule(id);
    await fetchRules();
  }

  if (loading) {
    return <div className="flex items-center justify-center h-48"><div className="text-muted-foreground text-sm">Loading routing settings...</div></div>;
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Auto-Routing</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Automatically route simple requests to cheaper models to reduce costs.
        </p>
      </div>

      {/* Paused Warning */}
      {config?.paused_reason === "quality_degradation" && (
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30">
          <p className="text-sm text-red-400 font-medium">Auto-routing paused</p>
          <p className="text-xs text-red-300/80 mt-1">
            Error rate for routed requests is significantly higher than baseline. Review your rules and re-enable when ready.
          </p>
        </div>
      )}

      {/* 14-day simulation banner */}
      {config?.enabled && config.dry_run_override && (
        <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/30 space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-amber-600 dark:text-amber-400 font-medium">Simulation Mode Active</p>
              <p className="text-xs text-amber-700/70 dark:text-amber-300/80 mt-1">
                Auto-routing is observing traffic for the first 14 days. No actual model substitution is happening.
              </p>
              {dryRunSavings && dryRunSavings.simulated_requests > 0 && (
                <p className="text-xs text-amber-700 dark:text-amber-300 mt-2 font-medium">
                  If routing were live this month, you would have saved an estimated{' '}
                  <span className="font-bold">
                    ${dryRunSavings.projected_savings_usd.toFixed(2)}
                  </span>{' '}
                  across {dryRunSavings.simulated_requests.toLocaleString()} simulated requests
                  {dryRunSavings.projection_period_days > 0 && ` over ${dryRunSavings.projection_period_days} days`}.
                </p>
              )}
            </div>
          </div>
          {config.simulation_ready && (
            <button
              onClick={handleEnableLive}
              disabled={saving}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium rounded-md"
            >
              Enable Live Routing
            </button>
          )}
        </div>
      )}

      {/* Enable toggle */}
      <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50 border border-border">
        <div>
          <div className="text-sm font-medium text-foreground">Enable Auto-Routing</div>
          <div className="text-xs text-muted-foreground mt-0.5">
            {config?.enabled ? "Routing is active (dry-run for first 14 days)" : "Routing is disabled"}
          </div>
        </div>
        <Switch
          checked={config?.enabled ?? false}
          onCheckedChange={toggleEnabled}
          disabled={saving}
        />
      </div>

      {/* Value proposition when disabled */}
      {!config?.enabled && (
        <div className="space-y-4">
          <div className="p-5 rounded-lg border border-dashed border-border bg-muted/30">
            <p className="text-sm font-medium text-foreground mb-3">How Auto-Routing works</p>
            <p className="text-sm text-muted-foreground mb-4">
              Preto analyzes each incoming request and automatically routes simple tasks (summaries, translations, classifications) to cheaper models — without changing your code.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex items-start gap-2.5">
                <DollarSign className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-foreground">Save 20-40%</p>
                  <p className="text-xs text-muted-foreground">on monthly LLM costs</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Shield className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-foreground">14-day dry run</p>
                  <p className="text-xs text-muted-foreground">Simulate before going live</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Zap className="w-4 h-4 text-yellow-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-foreground">Zero code changes</p>
                  <p className="text-xs text-muted-foreground">Works with your existing setup</p>
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ArrowDownRight className="w-3.5 h-3.5" />
            <span>Enable the toggle above to start a 14-day simulation with no impact on your traffic.</span>
          </div>
        </div>
      )}

      {/* Routing Rules */}
      {config?.enabled && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-foreground">Routing Rules</label>
              <p className="text-xs text-muted-foreground mt-0.5">
                Each rule defines when to route a request to a cheaper model.
              </p>
            </div>
            <button
              onClick={startNewRule}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-md transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Rule
            </button>
          </div>

          {rules.length === 0 && !showRuleForm && (
            <div className="py-10 border border-dashed border-border rounded-lg flex flex-col items-center gap-3">
              <p className="text-sm text-muted-foreground">No routing rules yet.</p>
              <button
                onClick={startNewRule}
                className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors"
              >
                <Plus className="w-4 h-4" />
                Create your first rule
              </button>
            </div>
          )}

          <div className="space-y-2">
            {rules.map((rule) => (
              <div key={rule.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted border border-border">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-foreground font-medium truncate">{rule.name}</span>
                    {rule.is_builtin && <span className="text-xs bg-muted-foreground/20 text-muted-foreground px-1.5 py-0.5 rounded">Built-in</span>}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {rule.max_tokens && `max ${rule.max_tokens} tokens → `}
                    <span className="text-blue-400">{rule.target_model}</span>
                  </div>
                </div>
                {!rule.is_builtin && (
                  <div className="flex gap-2">
                    <button onClick={() => startEditRule(rule)} className="text-muted-foreground hover:text-blue-400 text-xs">
                      Edit
                    </button>
                    <button onClick={() => handleDeleteRule(rule.id)} className="text-muted-foreground hover:text-red-400 text-xs">
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Quick Start Presets — shown inline below rules list */}
          {presets.length > 0 && !showRuleForm && (
            <PresetsSection
              presets={presets}
              applyingPreset={applyingPreset}
              onApply={handleApplyPreset}
            />
          )}

          {/* Rule Form (Create / Edit) — */}
          {showRuleForm && (
            <div className="p-4 rounded-lg bg-muted border border-blue-500/30 space-y-3">
              <p className="text-sm font-medium text-foreground">{editingRuleId ? "Edit Routing Rule" : "New Routing Rule"}</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground">Rule Name</label>
                  <input
                    value={ruleForm.name}
                    onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })}
                    placeholder="e.g. Simple tasks"
                    className="w-full mt-1 bg-background border border-border rounded px-2 py-1.5 text-sm text-foreground"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Max Tokens (trigger)</label>
                  <input
                    type="number"
                    value={ruleForm.max_tokens}
                    onChange={(e) => setRuleForm({ ...ruleForm, max_tokens: e.target.value })}
                    placeholder="e.g. 500"
                    className="w-full mt-1 bg-background border border-border rounded px-2 py-1.5 text-sm text-foreground"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Route requests with estimated prompt tokens below this threshold.
                  </p>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Provider</label>
                  <select
                    value={ruleForm.target_provider}
                    onChange={(e) => setRuleForm({ ...ruleForm, target_provider: e.target.value, target_model: "" })}
                    className="w-full mt-1 bg-background border border-border rounded px-2 py-1.5 text-sm text-foreground"
                  >
                    <option value="openai">OpenAI</option>
                    <option value="anthropic">Anthropic</option>
                    <option value="nvidia">NVIDIA</option>
                    <option value="gemini">Gemini</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="text-xs text-muted-foreground">Target Model</label>
                  <select
                    value={ruleForm.target_model}
                    onChange={(e) => setRuleForm({ ...ruleForm, target_model: e.target.value })}
                    className="w-full mt-1 bg-background border border-border rounded px-2 py-1.5 text-sm text-foreground"
                  >
                    <option value="">Select a model…</option>
                    {(availableModels[ruleForm.target_provider] ?? []).map((m) => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <button onClick={() => { setShowRuleForm(false); setEditingRuleId(null); }} className="flex-1 py-1.5 border border-border text-muted-foreground text-xs rounded">
                  Cancel
                </button>
                <button onClick={submitRule} className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded">
                  {editingRuleId ? "Update Rule" : "Create Rule"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Fallback Routing Section ────────────────────────────────────────────────
// Renders a collapsible "Fallback Routing" card at the bottom of the Auto-Routing
// settings page. Loads/saves config via /fallback API endpoints.

const DEFAULT_FALLBACK: FallbackConfig = {
  enabled: false,
  max_retries: 2,
  cooldown_ms: 100,
  chain: [],
};

function FallbackSection() {
  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState<FallbackConfig>(DEFAULT_FALLBACK);
  const [stats, setStats] = useState<FallbackStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([getFallbackConfig(), getFallbackStats()])
      .then(([cfg, st]) => {
        setConfig(cfg);
        setStats(st);
      })
      .catch(() => {}) // fail silently — feature not critical
      .finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      const updated = await updateFallbackConfig(config);
      setConfig(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch {
      setSaveError("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        type="button"
        className="w-full flex items-center justify-between px-4 py-3 bg-muted/30 hover:bg-muted/50 transition-colors text-left"
        onClick={() => setOpen(!open)}
      >
        <div>
          <span className="text-sm font-medium text-foreground">Fallback Routing</span>
          <span className="text-xs text-muted-foreground ml-2">
            Automatically retry on a secondary provider when the primary fails
          </span>
          {config.enabled && (
            <span className="ml-2 text-xs bg-green-500/15 text-green-600 dark:text-green-400 px-1.5 py-0.5 rounded font-medium">
              Active
            </span>
          )}
        </div>
        <span className="text-muted-foreground text-xs">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="px-4 py-4 space-y-5">
          {loading && (
            <p className="text-xs text-muted-foreground">Loading…</p>
          )}

          {/* Enable toggle */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Enable Fallback</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                When a provider returns 429 or 5xx, Preto retries on the next target in your chain.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={config.enabled}
              onClick={() => setConfig((c) => ({ ...c, enabled: !c.enabled }))}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                config.enabled ? "bg-blue-600" : "bg-muted"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition-transform ${
                  config.enabled ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Settings row */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">
                Max Retries (1–5)
              </label>
              <input
                type="number"
                min={1}
                max={5}
                value={config.max_retries}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    max_retries: Math.min(5, Math.max(1, Number(e.target.value))),
                  }))
                }
                className="w-full text-sm border border-border rounded-md px-2 py-1.5 bg-background text-foreground"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">
                Cooldown between retries (ms)
              </label>
              <input
                type="number"
                min={0}
                max={5000}
                step={50}
                value={config.cooldown_ms}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    cooldown_ms: Math.min(5000, Math.max(0, Number(e.target.value))),
                  }))
                }
                className="w-full text-sm border border-border rounded-md px-2 py-1.5 bg-background text-foreground"
              />
            </div>
          </div>

          {/* Fallback chain */}
          <div>
            <p className="text-xs font-medium text-foreground mb-2">
              Fallback Chain ({config.chain.length} targets)
            </p>
            {config.chain.length === 0 ? (
              <p className="text-xs text-muted-foreground italic">
                No fallback targets. Add at least one provider+model to enable automatic retries.
              </p>
            ) : (
              <div className="space-y-2">
                {config.chain
                  .slice()
                  .sort((a, b) => a.priority - b.priority)
                  .map((target, idx) => (
                    <div
                      key={target.id ?? idx}
                      className="flex items-center gap-2 p-2 rounded-md bg-muted/40 border border-border text-sm"
                    >
                      <span className="text-xs text-muted-foreground w-4 text-center">
                        {idx + 1}
                      </span>
                      <span className="font-medium text-foreground capitalize">
                        {target.provider}
                      </span>
                      <span className="text-muted-foreground">/</span>
                      <span className="text-foreground flex-1">{target.model}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((c) => ({
                            ...c,
                            chain: c.chain
                              .filter((_, i) => i !== idx)
                              .map((t, i) => ({ ...t, priority: i + 1 })),
                          }))
                        }
                        className="text-xs text-red-500 hover:text-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
              </div>
            )}

            {/* Quick add row */}
            {config.chain.length < 5 && (
              <AddFallbackTargetInline
                onAdd={(provider, model) =>
                  setConfig((c) => ({
                    ...c,
                    chain: [
                      ...c.chain,
                      { provider, model, priority: c.chain.length + 1 },
                    ],
                  }))
                }
              />
            )}
          </div>

          {/* Stats (7d) */}
          {stats && stats.total_fallbacks > 0 && (
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-muted/40 border border-border text-center">
                <p className="text-lg font-bold text-foreground">{stats.total_fallbacks}</p>
                <p className="text-xs text-muted-foreground">Fallbacks (7d)</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/40 border border-border text-center">
                <p className="text-lg font-bold text-green-600">{stats.success_rate.toFixed(0)}%</p>
                <p className="text-xs text-muted-foreground">Success Rate</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/40 border border-border text-center">
                <p className="text-lg font-bold text-foreground">
                  {stats.avg_extra_latency_ms.toFixed(0)}ms
                </p>
                <p className="text-xs text-muted-foreground">Avg Extra Latency</p>
              </div>
            </div>
          )}

          {/* Save controls */}
          {saveError && (
            <p className="text-xs text-red-500">{saveError}</p>
          )}
          {saveSuccess && (
            <p className="text-xs text-green-600">Saved successfully.</p>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-md transition-colors"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      )}
    </div>
  );
}

function AddFallbackTargetInline({
  onAdd,
}: {
  onAdd: (provider: string, model: string) => void;
}) {
  const [provider, setProvider] = useState("");
  const [model, setModel] = useState("");

  function handleAdd() {
    if (!provider.trim() || !model.trim()) return;
    onAdd(provider.trim(), model.trim());
    setProvider("");
    setModel("");
  }

  return (
    <div className="flex items-center gap-2 mt-2">
      <input
        type="text"
        placeholder="Provider (e.g. anthropic)"
        value={provider}
        onChange={(e) => setProvider(e.target.value)}
        className="flex-1 text-xs border border-border rounded-md px-2 py-1.5 bg-background text-foreground"
      />
      <input
        type="text"
        placeholder="Model (e.g. claude-3-5-sonnet-20241022)"
        value={model}
        onChange={(e) => setModel(e.target.value)}
        className="flex-1 text-xs border border-border rounded-md px-2 py-1.5 bg-background text-foreground"
      />
      <button
        type="button"
        onClick={handleAdd}
        disabled={!provider.trim() || !model.trim()}
        className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-md"
      >
        Add
      </button>
    </div>
  );
}
