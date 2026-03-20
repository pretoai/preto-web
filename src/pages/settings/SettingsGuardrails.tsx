import { useState, useEffect } from "react";
import { getGuardrailConfig, updateGuardrailConfig } from "@/services/api";
import type { GuardrailConfig } from "@/services/realApi";

export default function SettingsGuardrails() {
  const [config, setConfig] = useState<GuardrailConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [piiEnabled, setPiiEnabled] = useState(false);
  const [blockedTopicsText, setBlockedTopicsText] = useState("");

  useEffect(() => {
    fetchConfig();
  }, []);

  async function fetchConfig() {
    try {
      const data = await getGuardrailConfig();
      setConfig(data);
      setPiiEnabled(data.pii_masking_enabled);
      setBlockedTopicsText(
        data.blocked_topics ? data.blocked_topics.join(", ") : ""
      );
    } catch {
      setConfig({
        pii_masking_enabled: false,
        blocked_topics: null,
        custom_rules_json: null,
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const topics = blockedTopicsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const updated = await updateGuardrailConfig({
        pii_masking_enabled: piiEnabled,
        blocked_topics: topics.length > 0 ? topics : null,
      });
      setConfig(updated);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-muted-foreground text-sm">
          Loading guardrail settings...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          PII Masking & Guardrails
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Control how Preto handles personally identifiable information and
          content filtering for LLM requests passing through the proxy.
        </p>
      </div>

      {/* PII Masking Toggle */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-foreground">
          PII Masking
        </label>
        <div className="flex items-start gap-4 p-4 rounded-lg border border-border bg-muted/50">
          <button
            type="button"
            role="switch"
            aria-checked={piiEnabled}
            onClick={() => setPiiEnabled(!piiEnabled)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              piiEnabled ? "bg-blue-600" : "bg-muted"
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
              When enabled, the proxy detects and masks emails, phone numbers,
              SSNs, credit cards, and IP addresses in prompts before sending
              them to LLM providers. Original values are restored in the
              response.
            </div>
          </div>
        </div>
      </div>

      {/* Blocked Topics */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">
          Blocked Topics
        </label>
        <textarea
          value={blockedTopicsText}
          onChange={(e) => setBlockedTopicsText(e.target.value)}
          placeholder="e.g. hack, exploit, weapon, illegal"
          rows={3}
          className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-blue-500 resize-none"
        />
        <p className="text-xs text-muted-foreground">
          Comma-separated keywords. Requests containing any of these keywords
          will be blocked by the proxy with a 403 response.
        </p>
      </div>

      {/* Summary */}
      <div className="p-4 rounded-lg bg-muted/50 border border-border space-y-2">
        <div className="text-sm font-medium text-foreground">
          Current Configuration
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <span className="text-muted-foreground">PII masking</span>
          <span
            className={`font-medium ${piiEnabled ? "text-green-400" : "text-muted-foreground"}`}
          >
            {piiEnabled ? "Active" : "Off"}
          </span>
          <span className="text-muted-foreground">Blocked keywords</span>
          <span className="font-medium text-foreground">
            {blockedTopicsText
              ? blockedTopicsText.split(",").filter((t) => t.trim()).length
              : 0}
          </span>
        </div>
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
