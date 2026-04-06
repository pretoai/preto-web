import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  getGuardrailConfig,
  updateGuardrailConfig,
  getPIIRules,
  createPIIRule,
  updatePIIRule,
} from "@/services/api";
import type { GuardrailConfig, PIIMaskingRule, EntityRuleConfig } from "@/services/realApi";
import { AlertTriangle, Info, X, ShieldOff, ChevronDown, ChevronRight, Shield, Zap, FileCode, Save } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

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

const INDIA_ENTITY_KEYS = new Set([
  "IN_AADHAAR", "IN_PAN", "IN_PASSPORT", "IN_VOTER_ID",
  "IN_DRIVING_LICENSE", "IN_BANK_ACCOUNT", "IN_GST_NUMBER", "IN_VEHICLE_REGISTRATION",
]);

const SENSITIVE_ENTITY_KEYS = new Set([
  "CREDIT_CARD", "IBAN_CODE", "IN_AADHAAR", "IN_PAN", "IN_PASSPORT",
  "IN_BANK_ACCOUNT", "IN_GST_NUMBER", "PHONE_NUMBER", "EMAIL_ADDRESS",
]);

const MASKING_ACTIONS = ["detect_only", "redact", "hash", "partial_mask"] as const;
type MaskingAction = typeof MASKING_ACTIONS[number];

const ACTION_LABELS: Record<MaskingAction, string> = {
  detect_only: "Detect Only",
  redact: "Redact",
  hash: "Hash",
  partial_mask: "Partial Mask",
};

const ACTION_DESCRIPTIONS: Record<MaskingAction, { desc: string; example: string }> = {
  detect_only: {
    desc: "Log the entity but forward the original value unchanged to the LLM.",
    example: '"Call John at 9876543210" → "Call John at 9876543210"',
  },
  redact: {
    desc: "Replace with a labeled placeholder. The original value is restored in the response.",
    example: '"Call John at 9876543210" → "Call [PERSON] at [PHONE_NUMBER]"',
  },
  hash: {
    desc: "Replace with a consistent SHA-256 hash. The same input always produces the same hash, enabling correlation without exposing data.",
    example: '"john@acme.com" → "[a3f2b1c9d4...]"',
  },
  partial_mask: {
    desc: "Mask the middle characters, preserving the first and last few for context.",
    example: '"9876543210" → "98****3210"',
  },
};

const ENFORCE_PRESETS = [
  { value: "strict", label: "Strict", desc: "Redact all detected entities" },
  { value: "moderate", label: "Moderate", desc: "Redact sensitive; log low-risk" },
  { value: "custom", label: "Custom", desc: "Use entity rules table below" },
];

type EnforcePreset = "strict" | "moderate" | "custom";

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
  const { workspace: currentWorkspace } = useAuth();
  const workspaceId = currentWorkspace?.id;

  const [config, setConfig] = useState<GuardrailConfig | null>(null);
  const [workspaceRule, setWorkspaceRule] = useState<PIIMaskingRule | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Form state
  const [piiEnabled, setPiiEnabled] = useState(false);
  const [mode, setMode] = useState<"observe" | "enforce">("observe");
  const [enforcePreset, setEnforcePreset] = useState<EnforcePreset>("moderate");
  const [documentMaskingEnabled, setDocumentMaskingEnabled] = useState(false);
  const [entityRules, setEntityRules] = useState<EntityRuleMap>(buildDefaultEntityRules());
  const [blockedTopics, setBlockedTopics] = useState<string[]>([]);
  const [topicInput, setTopicInput] = useState("");
  const [indiaExpanded, setIndiaExpanded] = useState(true);
  const [toxicityEnabled, setToxicityEnabled] = useState(false);
  const [injectionEnabled, setInjectionEnabled] = useState(false);

  const topicInputRef = useRef<HTMLInputElement>(null);
  const isFirstPresetRender = useRef(true);
  const isLoadingRef = useRef(false);

  // Mark dirty on any form change (skip during initial load)
  function markDirty() {
    if (!isLoadingRef.current) setIsDirty(true);
  }

  useEffect(() => {
    if (workspaceId) loadAll();
  }, [workspaceId]);

  useEffect(() => {
    if (isFirstPresetRender.current) {
      isFirstPresetRender.current = false;
      return;
    }
    if (enforcePreset === "custom") return;
    setEntityRules((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(next)) {
        if (enforcePreset === "strict") {
          next[key] = { ...next[key], action: "redact" };
        } else {
          next[key] = {
            ...next[key],
            action: SENSITIVE_ENTITY_KEYS.has(key) ? "redact" : "detect_only",
          };
        }
      }
      return next;
    });
    markDirty();
  }, [enforcePreset]);

  async function loadAll() {
    if (!workspaceId) return;
    isLoadingRef.current = true;
    setLoading(true);
    try {
      const [cfg, rulesRes] = await Promise.all([
        getGuardrailConfig(),
        getPIIRules(workspaceId, "workspace", null as any),
      ]);

      setConfig(cfg);
      setPiiEnabled(cfg.pii_masking_enabled);
      setDocumentMaskingEnabled(cfg.document_pii_masking_enabled ?? false);
      setToxicityEnabled(cfg.toxicity_detection_enabled ?? false);
      setInjectionEnabled(cfg.injection_detection_enabled ?? false);
      setBlockedTopics(
        cfg.blocked_topics ? cfg.blocked_topics.map((t) => t.trim()).filter(Boolean) : []
      );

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
      setIsDirty(false);
    } catch {
      // use defaults
    } finally {
      setLoading(false);
      isLoadingRef.current = false;
    }
  }

  const setEntityAction = useCallback((key: string, action: MaskingAction) => {
    setEntityRules((prev) => ({ ...prev, [key]: { ...prev[key], action } }));
    markDirty();
  }, []);

  const setEntityEnabled = useCallback((key: string, enabled: boolean) => {
    setEntityRules((prev) => ({ ...prev, [key]: { ...prev[key], enabled } }));
    markDirty();
  }, []);

  function addTopic(value: string) {
    const trimmed = value.trim().replace(/,+$/, "");
    if (trimmed && !blockedTopics.includes(trimmed)) {
      setBlockedTopics((prev) => [...prev, trimmed]);
      markDirty();
    }
    setTopicInput("");
  }

  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      const templateValue = mode === "observe" ? "detect_only" : enforcePreset;

      const updated = await updateGuardrailConfig({
        pii_masking_enabled: piiEnabled,
        document_pii_masking_enabled: documentMaskingEnabled,
        pii_masking_template: templateValue,
        blocked_topics: blockedTopics.length > 0 ? blockedTopics : null,
        toxicity_detection_enabled: toxicityEnabled,
        injection_detection_enabled: injectionEnabled,
      });
      setConfig(updated);

      const entityRulesPayload: Record<string, EntityRuleConfig> = {};
      for (const [key, val] of Object.entries(entityRules)) {
        entityRulesPayload[key] = { action: val.action, enabled: val.enabled };
      }
      const savedRule = workspaceRule?.id
        ? await updatePIIRule(workspaceId!, workspaceRule.id, { entity_rules: entityRulesPayload })
        : await createPIIRule(workspaceId!, {
            rule_level: "workspace",
            scope_value: null,
            entity_rules: entityRulesPayload,
          });
      setWorkspaceRule(savedRule as PIIMaskingRule);
      setSaveSuccess(true);
      setIsDirty(false);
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

  const standardEntities = ENTITY_TYPES.filter(({ key }) => !INDIA_ENTITY_KEYS.has(key));
  const indiaEntities = ENTITY_TYPES.filter(({ key }) => INDIA_ENTITY_KEYS.has(key));
  const isObserve = mode === "observe";

  function renderEntityRow({ key, label }: { key: string; label: string }, idx: number) {
    const rule = entityRules[key] ?? { enabled: true, action: "detect_only" as MaskingAction };
    return (
      <tr
        key={key}
        className={`border-b border-border last:border-0 ${idx % 2 === 0 ? "" : "bg-muted/20"}`}
      >
        {/* Fix #1: checkboxes always enabled — disabled state was causing them to look unchecked */}
        <td className="px-4 py-2">
          <input
            type="checkbox"
            checked={rule.enabled}
            onChange={(e) => setEntityEnabled(key, e.target.checked)}
            className="h-4 w-4 rounded border-border accent-blue-600 cursor-pointer"
          />
        </td>
        <td className="px-4 py-2 text-foreground">{label}</td>
        {/* Fix #2: action column only shown in enforce mode */}
        {!isObserve && (
          <td className="px-4 py-2">
            <select
              value={rule.action}
              disabled={!rule.enabled}
              onChange={(e) => setEntityAction(key, e.target.value as MaskingAction)}
              className="bg-background border border-border rounded px-2 py-1 text-xs text-foreground focus:outline-none focus:border-blue-500 disabled:opacity-40 cursor-pointer"
            >
              {MASKING_ACTIONS.map((a) => (
                <option key={a} value={a}>
                  {ACTION_LABELS[a]}
                </option>
              ))}
            </select>
          </td>
        )}
      </tr>
    );
  }

  return (
    <div className="space-y-5 pb-24">
      <div>
        <h2 className="text-lg font-semibold text-foreground">PII Masking &amp; Guardrails</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Control how Preto detects and masks personally identifiable information in prompts before
          forwarding to LLM providers. Original values are restored in the response.
        </p>
      </div>

      {/* ── PII Detection ─────────────────────────────── */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-foreground">PII Detection</label>
        <div className="flex items-start gap-4 p-4 rounded-lg border border-border bg-muted/50">
          <button
            type="button"
            role="switch"
            aria-checked={piiEnabled}
            onClick={() => { setPiiEnabled(!piiEnabled); markDirty(); }}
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

      {!piiEnabled && (
        <div className="border border-dashed border-border rounded-lg p-6 text-center space-y-2">
          <ShieldOff className="w-8 h-8 mx-auto text-muted-foreground opacity-40" />
          <p className="text-sm font-medium text-foreground">PII Detection is disabled</p>
          <p className="text-xs text-muted-foreground">
            Enable PII Detection above to configure masking mode, entity-level actions, and
            document scanning.
          </p>
        </div>
      )}

      {piiEnabled && (
        <>
          {/* ── Mode ──────────────────────────────────── */}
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
                  onClick={() => { setMode(value); markDirty(); }}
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
                        mode === value ? "text-blue-700 dark:text-blue-300" : "text-foreground"
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground pl-5">{desc}</p>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 text-amber-600 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-md px-3 py-2 text-xs">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              Changes apply to all future requests immediately.
            </div>
          </div>

          {/* ── Enforce preset ────────────────────────── */}
          {mode === "enforce" && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Masking Preset</label>
              <p className="text-xs text-muted-foreground">
                Quick presets apply when you save. Choose Custom to configure per-entity actions
                below.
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

          {/* ── Entity Rules ──────────────────────────── */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Entity Rules</label>
            <p className="text-xs text-muted-foreground">
              Workspace-level defaults applied when mode is Enforce + Custom preset, or used for
              audit logging in Observe mode.
            </p>
            {/* Fix #2: observe mode banner replaces action column */}
            {isObserve && (
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-md px-3 py-2 text-xs">
                <Info className="w-3.5 h-3.5 shrink-0" />
                In Observe mode all entities are logged — no masking is applied. Switch to Enforce to configure per-entity masking actions.
              </div>
            )}
            <div className="rounded-lg border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground w-8">
                      On
                    </th>
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground">
                      Entity Type
                    </th>
                    {/* Fix #2: only show Action column in enforce mode */}
                    {!isObserve && (
                      <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground">
                        <span className="flex items-center gap-1">
                          Action
                          <Popover>
                            <PopoverTrigger asChild>
                              <button
                                type="button"
                                aria-label="Explain action types"
                                className="text-muted-foreground hover:text-foreground transition-colors"
                              >
                                <Info className="w-3.5 h-3.5" />
                              </button>
                            </PopoverTrigger>
                            <PopoverContent side="right" align="start" className="w-80 p-4 space-y-3 text-sm">
                              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                Action types explained
                              </p>
                              {MASKING_ACTIONS.map((action) => (
                                <div key={action}>
                                  <span className="text-sm font-medium text-foreground">
                                    {ACTION_LABELS[action]}:
                                  </span>{" "}
                                  <span className="text-sm text-muted-foreground">
                                    {ACTION_DESCRIPTIONS[action].desc}
                                  </span>
                                  <code className="block mt-1 text-xs text-muted-foreground bg-muted px-2 py-1.5 rounded font-mono">
                                    {ACTION_DESCRIPTIONS[action].example}
                                  </code>
                                </div>
                              ))}
                            </PopoverContent>
                          </Popover>
                        </span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {standardEntities.map((entity, idx) => renderEntityRow(entity, idx))}
                  <tr
                    className="border-b border-border bg-muted/40 cursor-pointer hover:bg-muted/60 transition-colors"
                    onClick={() => setIndiaExpanded((v) => !v)}
                  >
                    <td colSpan={isObserve ? 2 : 3} className="px-4 py-2">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        {indiaExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                        India-specific ({indiaEntities.length})
                      </span>
                    </td>
                  </tr>
                  {indiaExpanded && indiaEntities.map((entity, idx) => renderEntityRow(entity, idx))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Fix #4: Document Masking grouped inside PII section, right after entity rules */}
          <div className="space-y-3">
            <label className="text-sm font-medium text-foreground">Document Masking</label>
            <div className="flex items-start gap-4 p-4 rounded-lg border border-border bg-muted/50">
              <button
                type="button"
                role="switch"
                aria-checked={documentMaskingEnabled}
                onClick={() => { setDocumentMaskingEnabled(!documentMaskingEnabled); markDirty(); }}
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

      {/* ── Active Checks ─────────────────────────────── */}
      {/* Fix #3: coloured badges — blue pill for Observe, orange for Enforce */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Active Checks</label>
        <div className="rounded-lg border border-border overflow-hidden divide-y divide-border">
          {[
            {
              key: "pii",
              label: "PII Masking",
              icon: Shield,
              active: piiEnabled,
              modeLabel: piiEnabled ? (mode === "enforce" ? "Enforce" : "Observe") : null,
            },
            {
              key: "toxicity",
              label: "Toxicity Detection",
              icon: Zap,
              active: toxicityEnabled,
              modeLabel: toxicityEnabled ? "Observe" : null,
            },
            {
              key: "injection",
              label: "Prompt Injection",
              icon: FileCode,
              active: injectionEnabled,
              modeLabel: injectionEnabled ? "Observe" : null,
            },
          ].map(({ key, label, icon: Icon, active, modeLabel }) => (
            <div key={key} className="flex items-center gap-3 px-4 py-3 bg-background">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  active ? "bg-green-500" : "bg-muted-foreground/30"
                }`}
              />
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  active ? "text-foreground" : "text-muted-foreground/50"
                }`}
              />
              <span className={`text-sm flex-1 ${active ? "text-foreground" : "text-muted-foreground"}`}>
                {label}
              </span>
              {active && modeLabel ? (
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                    modeLabel === "Enforce"
                      ? "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300"
                      : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                  }`}
                >
                  {modeLabel}
                </span>
              ) : (
                <span className="text-xs text-muted-foreground/60 italic">Inactive</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ── Toxicity Detection ────────────────────────── */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-foreground">Toxicity Detection</label>
        <div className="rounded-lg border border-border bg-background p-4 space-y-3">
          <div className="flex items-start gap-4">
            <button
              type="button"
              role="switch"
              aria-checked={toxicityEnabled}
              onClick={() => { setToxicityEnabled(!toxicityEnabled); markDirty(); }}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                toxicityEnabled ? "bg-blue-600" : "bg-muted-foreground/30"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition-transform ${
                  toxicityEnabled ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
            <div>
              <div className="text-sm font-medium text-foreground">
                {toxicityEnabled ? "Enabled" : "Disabled"}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Powered by OpenAI Moderation API (free — no additional cost). Follows the global
                guardrail mode (currently:{" "}
                <span className="font-medium">{mode === "enforce" ? "Enforce" : "Observe"}</span>).
              </div>
            </div>
          </div>
          {toxicityEnabled && (
            <div className="pl-14 space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Detection categories
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "hate", "hate/threatening", "harassment", "harassment/threatening",
                  "self-harm", "self-harm/intent", "self-harm/instructions",
                  "sexual", "sexual/minors", "violence", "violence/graphic",
                ].map((cat) => (
                  <span
                    key={cat}
                    className="text-xs px-2 py-0.5 bg-muted text-muted-foreground rounded-full"
                  >
                    {cat}
                  </span>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Requires an OpenAI API key stored under{" "}
                <span className="font-medium text-foreground">Provider Keys → OpenAI</span>.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ── Prompt Injection ─────────────────────────── */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-foreground">Prompt Injection Detection</label>
        <div className="rounded-lg border border-border bg-background p-4">
          <div className="flex items-start gap-4">
            <button
              type="button"
              role="switch"
              aria-checked={injectionEnabled}
              onClick={() => { setInjectionEnabled(!injectionEnabled); markDirty(); }}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                injectionEnabled ? "bg-blue-600" : "bg-muted-foreground/30"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition-transform ${
                  injectionEnabled ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
            <div>
              <div className="text-sm font-medium text-foreground">
                {injectionEnabled ? "Enabled" : "Disabled"}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                No external API required. Detection runs locally using 13 regex patterns. Covers
                instruction overrides, jailbreak attempts, delimiter injection, and more.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Blocked Topics ───────────────────────────── */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Blocked Topics</label>
        <div
          className="flex flex-wrap gap-1.5 p-2 border border-border rounded-md bg-background min-h-[42px] cursor-text focus-within:border-blue-500 transition-colors"
          onClick={() => topicInputRef.current?.focus()}
        >
          {blockedTopics.map((topic) => (
            <span
              key={topic}
              className="flex items-center gap-1 px-2 py-0.5 bg-muted text-sm rounded-full text-foreground"
            >
              {topic}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setBlockedTopics((prev) => prev.filter((t) => t !== topic));
                  markDirty();
                }}
                aria-label={`Remove ${topic}`}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          <input
            ref={topicInputRef}
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === ",") && topicInput.trim()) {
                e.preventDefault();
                addTopic(topicInput);
              }
              if (e.key === "Backspace" && !topicInput && blockedTopics.length > 0) {
                setBlockedTopics((prev) => prev.slice(0, -1));
                markDirty();
              }
            }}
            onBlur={() => { if (topicInput.trim()) addTopic(topicInput); }}
            placeholder={blockedTopics.length === 0 ? "e.g. hack, exploit (press Enter to add)" : ""}
            className="flex-1 min-w-[160px] bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Press Enter or comma to add a keyword. Used by Prompt Injection Detection above —
          requests containing these topics are flagged (blocked in Enforce mode).
        </p>
      </div>

      {/* Inline feedback */}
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

      {/* Fix #5: Sticky save bar — appears only when there are unsaved changes */}
      {isDirty && (
        <div className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-between gap-4 px-6 py-3 bg-background/95 backdrop-blur border-t border-border shadow-lg">
          <p className="text-sm text-muted-foreground">
            <span className="w-2 h-2 rounded-full bg-amber-500 inline-block mr-2" />
            You have unsaved changes
          </p>
          <div className="flex items-center gap-3">
            {workspaceRule && (
              <span className="text-xs text-muted-foreground hidden sm:block">
                Last saved: {new Date(workspaceRule.updated_at).toLocaleDateString()}
              </span>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-md transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      )}

      {/* Static save button when no unsaved changes */}
      {!isDirty && (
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
              Last saved: {new Date(workspaceRule.updated_at).toLocaleDateString()}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
