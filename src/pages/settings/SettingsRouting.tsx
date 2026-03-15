import { useState, useEffect } from "react";

interface RoutingConfig {
  enabled: boolean;
  dry_run: boolean;
  dry_run_override: boolean;
  confidence_threshold: number;
  mode: string;
  paused_reason: string | null;
  simulation_ready: boolean;
}

interface RoutingRule {
  id: number;
  name: string;
  priority: number;
  max_tokens: number | null;
  min_tokens: number | null;
  target_model: string;
  target_provider: string;
  is_active: boolean;
  is_builtin: boolean;
  description: string | null;
}

export default function SettingsRouting() {
  const [config, setConfig] = useState<RoutingConfig | null>(null);
  const [rules, setRules] = useState<RoutingRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showNewRule, setShowNewRule] = useState(false);
  const [newRule, setNewRule] = useState({ name: "", max_tokens: "", target_model: "", target_provider: "openai" });

  useEffect(() => {
    Promise.all([fetchConfig(), fetchRules()]).finally(() => setLoading(false));
  }, []);

  async function apiCall(path: string, options?: RequestInit) {
    const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";
    const token = localStorage.getItem("access_token");
    const workspaceId = localStorage.getItem("workspace_id");
    return fetch(`${apiUrl}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "X-Workspace-ID": workspaceId || "",
        ...options?.headers,
      },
    });
  }

  async function fetchConfig() {
    try {
      const res = await apiCall("/routing/config");
      if (res.ok) setConfig(await res.json());
    } catch {
      setConfig({ enabled: false, dry_run: true, dry_run_override: true, confidence_threshold: 0.6, mode: "rule_based", paused_reason: null, simulation_ready: false });
    }
  }

  async function fetchRules() {
    try {
      const res = await apiCall("/routing/rules");
      if (res.ok) setRules(await res.json());
    } catch { /* ignore */ }
  }

  async function toggleEnabled() {
    if (!config) return;
    setSaving(true);
    try {
      const res = await apiCall("/routing/config", {
        method: "PUT",
        body: JSON.stringify({ enabled: !config.enabled }),
      });
      if (res.ok) setConfig(await res.json());
    } finally {
      setSaving(false);
    }
  }

  async function enableLive() {
    setSaving(true);
    try {
      await apiCall("/routing/config/enable-live", { method: "POST" });
      await fetchConfig();
    } finally {
      setSaving(false);
    }
  }

  async function createRule() {
    if (!newRule.name || !newRule.target_model) return;
    const res = await apiCall("/routing/rules", {
      method: "POST",
      body: JSON.stringify({
        name: newRule.name,
        max_tokens: newRule.max_tokens ? parseInt(newRule.max_tokens) : null,
        target_model: newRule.target_model,
        target_provider: newRule.target_provider,
      }),
    });
    if (res.ok) {
      await fetchRules();
      setShowNewRule(false);
      setNewRule({ name: "", max_tokens: "", target_model: "", target_provider: "openai" });
    }
  }

  async function deleteRule(id: number) {
    if (!confirm("Delete this routing rule?")) return;
    await apiCall(`/routing/rules/${id}`, { method: "DELETE" });
    await fetchRules();
  }

  if (loading) {
    return <div className="flex items-center justify-center h-48"><div className="text-muted-foreground text-sm">Loading routing settings...</div></div>;
  }

  return (
    <div className="space-y-8 max-w-2xl">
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
        <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/30 space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-blue-400 font-medium">Simulation Mode Active</p>
              <p className="text-xs text-blue-300/80 mt-1">
                Auto-routing is in simulation mode for the first 14 days. No actual model substitution is happening.
              </p>
            </div>
          </div>
          {config.simulation_ready && (
            <button
              onClick={enableLive}
              disabled={saving}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-md"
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
        <button
          onClick={toggleEnabled}
          disabled={saving}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
            config?.enabled ? "bg-blue-600" : "bg-muted-foreground"
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              config?.enabled ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
      </div>

      {/* Routing Rules */}
      {config?.enabled && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-foreground">Routing Rules</label>
            <button
              onClick={() => setShowNewRule(true)}
              className="text-xs text-blue-400 hover:text-blue-300"
            >
              + Add Rule
            </button>
          </div>

          {rules.length === 0 && !showNewRule && (
            <div className="text-center py-8 text-muted-foreground text-sm border border-dashed border-border rounded-lg">
              No routing rules yet. Add a rule to get started.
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
                  <button onClick={() => deleteRule(rule.id)} className="text-muted-foreground hover:text-red-400 text-xs">
                    Delete
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* New Rule Form */}
          {showNewRule && (
            <div className="p-4 rounded-lg bg-muted border border-blue-500/30 space-y-3">
              <p className="text-sm font-medium text-foreground">New Routing Rule</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground">Rule Name</label>
                  <input
                    value={newRule.name}
                    onChange={(e) => setNewRule({ ...newRule, name: e.target.value })}
                    placeholder="e.g. Simple tasks"
                    className="w-full mt-1 bg-background border border-border rounded px-2 py-1.5 text-sm text-foreground"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Max Tokens (trigger)</label>
                  <input
                    type="number"
                    value={newRule.max_tokens}
                    onChange={(e) => setNewRule({ ...newRule, max_tokens: e.target.value })}
                    placeholder="e.g. 500"
                    className="w-full mt-1 bg-background border border-border rounded px-2 py-1.5 text-sm text-foreground"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Target Model</label>
                  <input
                    value={newRule.target_model}
                    onChange={(e) => setNewRule({ ...newRule, target_model: e.target.value })}
                    placeholder="e.g. gpt-4o-mini"
                    className="w-full mt-1 bg-background border border-border rounded px-2 py-1.5 text-sm text-foreground"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Provider</label>
                  <select
                    value={newRule.target_provider}
                    onChange={(e) => setNewRule({ ...newRule, target_provider: e.target.value })}
                    className="w-full mt-1 bg-background border border-border rounded px-2 py-1.5 text-sm text-foreground"
                  >
                    <option value="openai">OpenAI</option>
                    <option value="anthropic">Anthropic</option>
                    <option value="nvidia">NVIDIA</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <button onClick={() => setShowNewRule(false)} className="flex-1 py-1.5 border border-border text-muted-foreground text-xs rounded">
                  Cancel
                </button>
                <button onClick={createRule} className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded">
                  Create Rule
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
