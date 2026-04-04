import { useState, useEffect, useCallback } from "react";
import {
  getGuardrailConfig,
  updateGuardrailConfig,
  getPIIRules,
  upsertPIIRule,
} from "@/services/api";
import type { GuardrailConfig, PIIMaskingRule, EntityRuleConfig } from "@/services/realApi";
import { AlertTriangle } from "lucide-react";

const ENTITY_TYPES = [
  { key: "EMAIL_ADDRESS", label: "Email Address" },
  { key: "PHONE_NUMBER", label: "Phone Number" },
  { key: "PERSON", label: "Person Name" },
  { key: "LOCATION", label: "Location" },
  { key: "CREDIT_CARD", label: "Credit Card" },
  { key: "IBAN_CODE", label: "IBAN / Bank Account" },
  { key: "IP_ADDRESS", label: "IP Address" },
  { key: "DATE_TIME", label: "Date / Time" },
  { key: "IN_AADHAAR", label: "Aadhaar Card (India)" },
  { key: "IN_PAN", label: "PAN Card (India)" },
  { key: "IN_PASSPORT", label: "Indian Passport" },
  { key: "IN_VOTER_ID", label: "Voter ID (India)" },
  { key: "IN_DRIVING_LICENSE", label: "Driving License (India)" },
  { key: "IN_BANK_ACCOUNT", label: "Bank Account (India)" },
  { key: "IN_GST_NUMBER", label: "GST Number (India)" },
  { key: "IN_VEHICLE_REGISTRATION", label: "Vehicle Registration (India)" },
];

const MASKING_ACTIONS = ["detect_only", "redact", "hash", "partial_mask"] as const;
type MaskingAction = typeof MASKING_ACTIONS[number];

const ACTION_LABELS: Record<MaskingAction, string> = {
  detect_only: "Detect Only",
  redact: "Redact",
  hash: "Hash",
  partial_mask: "Partial Mask",
};

// Presets shown only in Enforce mode
const ENFORCE_PRESETS = [
  { value: "strict", label: "Strict", desc: "Redact all detected entities" },
  { value: "moderate", label: "Moderate", desc: "Redact sensitive; log low-risk" },
  { value: "custom", label: "Custom", desc: "Use entity rules table below" },
];

type EnforcePreset = "strict" | "moderate" | "custom";

// pii_masking_template is stored as "detect_only" (observe mode) or a preset name (enforce mode)
function parseTemplate(raw: string | null): { mode: "observe" | "enforce"; preset: EnforcePreset } {
  if (!raw || raw === "detect_only") return { mode: "observe", preset: "moderate" };
  return { mode: "enforce", preset: (raw as EnforcePreset) ?? "moderate" };
}

type EntityRuleMap = Record<string, { enabled: boolean; action: MaskingAction }>;

function buildDefaultEntityRules(): EntityRuleMap {
  return Object.fromEntries(
    ENTITY_TYPES.map(({ key }) => [key, { enabled: true, action: "detect_only" as MaskingAction }])
  );
}

export default function SettingsGuardrails() {
  const [config, setConfig] = useState<GuardrailConfig | null>(null);
  const [workspaceRule, setWorkspaceRule] = useState<PIIMaskingRule | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form state
  const [piiEnabled, setPiiEnabled] = useState(false);
  const [mode, setMode] = useState<"observe" | "enforce">("observe");
  const [enforcePreset, setEnforcePreset] = useState<EnforcePreset>("moderate");
  const [documentMaskingEnabled, setDocumentMaskingEnabled] = useState(false);
  const [entityRules, setEntityRules] = useState<EntityRuleMap>(buildDefaultEntityRules());
  const [blockedTopicsText, setBlockedTopicsText] = useState("");

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    setLoading(true);
    try {
      const [cfg, rulesRes] = await Promise.all([
        getGuardrailConfig(),
        getPIIRules("workspace", null as any),
      ]);

      setConfig(cfg);
      setPiiEnabled(cfg.pii_masking_enabled);
      setDocumentMaskingEnabled(cfg.document_pii_masking_enabled ?? false);
      setBlockedTopicsText(cfg.blocked_topics ? cfg.blocked_topics.join(", ") : "");

      const { mode: m, preset } = parseTemplate(cfg.pii_masking_template ?? null);
      setMode(m);
      setEnforcePreset(preset);

      const wsRule = rulesRes.rules.find((r) => r.rule_level === "workspace") ?? null;
      setWorkspaceRule(wsRule);
      if (wsRule?.entity_rules) {
        const merged = { ...buildDefaultEntityRules() };
        for (const [key, val] of Object.entries(wsRule.entity_rules)) {
          if (merged[key]) {
            merged[key] = { enabled: val.enabled, action: val.action as MaskingAction };
          }
        }
        setEntityRules(merged);
      }
    } catch {
      // Use defaults on load error
    } finally {
      setLoading(false);
    }
  }

  const setEntityAction = useCallback((key: string, action: MaskingAction) => {
    setEntityRules((prev) => ({ ...prev, [key]: { ...prev[key], action } }));
  }, []);

  const setEntityEnabled = useCallback((key: string, enabled: boolean) => {
    setEntityRules((prev) => ({ ...prev, [key]: { ...prev[key], enabled } }));
  }, []);

  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      const topics = blockedTopicsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const templateValue = mode === "observe" ? "detect_only" : enforcePreset;

      const updated = await updateGuardrailConfig({
        pii_masking_enabled: piiEnabled,
        document_pii_masking_enabled: documentMaskingEnabled,
        pii_masking_template: templateValue,
        blocked_topics: topics.length > 0 ? topics : null,
      });
      setConfig(updated);

      const entityRulesPayload: Record<string, EntityRuleConfig> = {};
      for (const [key, val] of Object.entries(entityRules)) {
        entityRulesPayload[key] = { action: val.action, enabled: val.enabled };
      }
      const savedRule = await upsertPIIRule({
        rule_level: "workspace",
        scope_value: null,
        entity_rules: entityRulesPayload,
      });
      setWorkspaceRule(savedRule as PIIMaskingRule);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setSaveError(err?.message ?? "Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-muted-foreground text-sm">Loading guardrail settings...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h2 className="text-lg font-semibold text-foreground">PII Masking &amp; Guardrails</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Control how Preto detects and masks personally identifiable information in prompts before
          forwarding to LLM providers. Original values are restored in the response.
        </p>
      </div>

      {/* Master Toggle */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-foreground">PII Detection</label>
        <div className="flex items-start gap-4 p-4 rounded-lg border border-border bg-muted/50">
          <button
            type="button"
            role="switch"
            aria-checked={piiEnabled}
            onClick={() => setPiiEnabled(!piiEnabled)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              piiEnabled ? "bg-blue-600" : "bg-muted-foreground/30"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition-transform ${
                piiEnabled ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
          <div>
            <div className="text-sm font-medium text-foreground">
              {piiEnabled ? "Enabled" : "Disabled"}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              When enabled, the proxy scans all prompts for PII entities using Presidio + Indian
              recognizers.
            </div>
          </div>
        </div>
      </div>

      {piiEnabled && (
        <>
          {/* Mode radio */}
          <div className="space-y-3">
            <label className="text-sm font-medium text-foreground">Mode</label>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  {
                    value: "observe",
                    label: "Observe Only",
                    desc: "Detect and log PII — prompts forwarded to the LLM unchanged.",
                  },
                  {
                    value: "enforce",
                    label: "Enforce",
                    desc: "Detect and mask PII before forwarding. Original values restored in response.",
                  },
                ] as const
              ).map(({ value, label, desc }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setMode(value)}
                  className={`text-left px-4 py-3 rounded-lg border transition-colors ${
                    mode === value
                      ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30"
                      : "border-border bg-background hover:border-blue-400"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`w-3.5 h-3.5 rounded-full border-2 flex-shrink-0 transition-colors ${
                        mode === value
                          ? "border-blue-500 bg-blue-500"
                          : "border-muted-foreground bg-transparent"
                      }`}
                    />
                    <span
                      className={`text-sm font-medium ${
                        mode === value
                          ? "text-blue-700 dark:text-blue-300"
                          : "text-foreground"
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground pl-5">{desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Enforce preset — only shown in enforce mode */}
          {mode === "enforce" && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Masking Preset</label>
              <p className="text-xs text-muted-foreground">
                Quick presets apply when you save. Choose Custom to configure per-entity actions below.
              </p>
              <div className="flex gap-3 flex-wrap">
                {ENFORCE_PRESETS.map(({ value, label, desc }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setEnforcePreset(value as EnforcePreset)}
                    className={`px-4 py-2.5 rounded-lg border text-sm text-left transition-colors ${
                      enforcePreset === value
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300"
                        : "border-border bg-background text-foreground hover:border-blue-400"
                    }`}
                  >
                    <div className="font-medium">{label}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Entity Rules Table */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Entity Rules</label>
            <p className="text-xs text-muted-foreground">
              Workspace-level defaults applied when mode is Enforce + Custom preset, or used for
              audit logging in Observe mode.
            </p>
            <div className="rounded-lg border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground w-8">On</th>
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground">Entity Type</th>
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {ENTITY_TYPES.map(({ key, label }, idx) => {
                    const rule = entityRules[key] ?? {
                      enabled: true,
                      action: "detect_only" as MaskingAction,
                    };
                    return (
                      <tr
                        key={key}
                        className={`border-b border-border last:border-0 ${
                          idx % 2 === 0 ? "" : "bg-muted/20"
                        }`}
                      >
                        <td className="px-4 py-2">
                          <input
                            type="checkbox"
                            checked={rule.enabled}
                            onChange={(e) => setEntityEnabled(key, e.target.checked)}
                            className="h-4 w-4 rounded border-border accent-blue-600"
                          />
                        </td>
                        <td className="px-4 py-2 text-foreground">{label}</td>
                        <td className="px-4 py-2">
                          <select
                            value={rule.action}
                            disabled={!rule.enabled}
                            onChange={(e) =>
                              setEntityAction(key, e.target.value as MaskingAction)
                            }
                            className="bg-background border border-border rounded px-2 py-1 text-xs text-foreground focus:outline-none focus:border-blue-500 disabled:opacity-40"
                          >
                            {MASKING_ACTIONS.map((a) => (
                              <option key={a} value={a}>
                                {ACTION_LABELS[a]}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Document Masking */}
          <div className="space-y-3">
            <label className="text-sm font-medium text-foreground">Document Masking</label>
            <div className="flex items-start gap-4 p-4 rounded-lg border border-border bg-muted/50">
              <button
                type="button"
                role="switch"
                aria-checked={documentMaskingEnabled}
                onClick={() => setDocumentMaskingEnabled(!documentMaskingEnabled)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  documentMaskingEnabled ? "bg-blue-600" : "bg-muted-foreground/30"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition-transform ${
                    documentMaskingEnabled ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
              <div>
                <div className="text-sm font-medium text-foreground">
                  {documentMaskingEnabled ? "Enabled" : "Disabled"}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  Image blocks tagged with{" "}
                  <code className="font-mono bg-muted px-1 rounded">X-Preto-Document-Type</code>{" "}
                  are OCR-scanned and PII is masked. Images are never forwarded to LLM providers.
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Blocked Topics */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Blocked Topics</label>
        <textarea
          value={blockedTopicsText}
          onChange={(e) => setBlockedTopicsText(e.target.value)}
          placeholder="e.g. hack, exploit, weapon, illegal"
          rows={3}
          className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-blue-500 resize-none"
        />
        <p className="text-xs text-muted-foreground">
          Comma-separated keywords. Requests containing any of these will be blocked with a 403.
        </p>
      </div>

      {/* Warning banner */}
      {piiEnabled && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 text-sm text-amber-700 dark:text-amber-300">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          Changes apply to all future requests immediately.
        </div>
      )}

      {/* Feedback */}
      {saveError && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {saveError}
        </div>
      )}
      {saveSuccess && (
        <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 text-sm text-green-700 dark:text-green-300">
          Settings saved successfully.
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-md transition-colors"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
        {workspaceRule && (
          <span className="text-xs text-muted-foreground">
            Last updated: {new Date(workspaceRule.updated_at).toLocaleDateString()}
          </span>
        )}
      </div>
    </div>
  );
}
