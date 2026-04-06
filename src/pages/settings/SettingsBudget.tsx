import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { getBudgetSettings, updateBudgetSettings } from "@/services/api";
import type { BudgetStatus } from "@/services/realApi";

const CAP_HELPER: Record<string, string> = {
  none: "Cap is tracked for reference only — requests are never blocked.",
  soft: "Logging stops and you're notified when this amount is exceeded.",
  hard: "All LLM requests return 429 when this amount is exceeded.",
};

const budgetSchema = z.object({
  enforcement_mode: z.enum(["none", "soft", "hard"]),
  monthly_spend_cap: z.number().min(0).nullable(),
});

type BudgetFormValues = z.infer<typeof budgetSchema>;

export default function SettingsBudget() {
  const [status, setStatus] = useState<BudgetStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showHardBlockModal, setShowHardBlockModal] = useState(false);
  const [pendingMode, setPendingMode] = useState<"none" | "soft" | "hard" | null>(null);
  const [capRequiredError, setCapRequiredError] = useState(false);
  const capInputRef = useRef<HTMLInputElement>(null);
  const [initialValues, setInitialValues] = useState<BudgetFormValues>({
    enforcement_mode: "none",
    monthly_spend_cap: null,
  });

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      enforcement_mode: "none",
      monthly_spend_cap: null,
    },
  });

  const currentMode = watch("enforcement_mode");
  const currentCap = watch("monthly_spend_cap");

  const hasChanges =
    currentMode !== initialValues.enforcement_mode ||
    currentCap !== initialValues.monthly_spend_cap;

  useEffect(() => {
    fetchBudgetStatus();
  }, []);

  async function fetchBudgetStatus() {
    try {
      const data = await getBudgetSettings();
      setStatus(data);
      const vals: BudgetFormValues = {
        enforcement_mode: data.enforcement_mode,
        monthly_spend_cap: data.monthly_spend_cap,
      };
      setValue("enforcement_mode", data.enforcement_mode);
      setValue("monthly_spend_cap", data.monthly_spend_cap);
      setInitialValues(vals);
    } catch (e) {
      const fallback: BudgetStatus = { enforcement_mode: "none", monthly_spend_cap: null, current_month_spend_usd: 0 };
      setStatus(fallback);
      setInitialValues({ enforcement_mode: "none", monthly_spend_cap: null });
    } finally {
      setLoading(false);
    }
  }

  function handleModeChange(mode: "none" | "soft" | "hard") {
    if (mode === "hard") {
      if (!currentCap) {
        setCapRequiredError(true);
        capInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        capInputRef.current?.focus();
        return;
      }
      setPendingMode("hard");
      setShowHardBlockModal(true);
    } else {
      setCapRequiredError(false);
      setValue("enforcement_mode", mode);
    }
  }

  function confirmHardBlock() {
    if (pendingMode) {
      setValue("enforcement_mode", pendingMode);
      setPendingMode(null);
    }
    setShowHardBlockModal(false);
  }

  function handleDiscard() {
    setValue("enforcement_mode", initialValues.enforcement_mode);
    setValue("monthly_spend_cap", initialValues.monthly_spend_cap);
  }

  async function onSubmit(data: BudgetFormValues) {
    setSaving(true);
    try {
      await updateBudgetSettings(data);
      await fetchBudgetStatus();
    } finally {
      setSaving(false);
    }
  }

  const spendAmount = status?.current_month_spend_usd ?? 0;
  const capAmount = status?.monthly_spend_cap ?? null;
  const spendPercent = capAmount && capAmount > 0
    ? Math.min((spendAmount / capAmount) * 100, 100)
    : 0;

  const modeOptions = [
    {
      value: "none" as const,
      label: "No Enforcement",
      description: "Requests are never blocked, regardless of spend.",
      dot: <span className="w-4 h-4 rounded-full border-2 border-muted-foreground/40 mt-0.5 shrink-0" />,
      activeDot: <span className="w-4 h-4 rounded-full border-2 border-primary mt-0.5 shrink-0 bg-primary/20 ring-2 ring-primary/20" />,
      activeCard: "border-primary/40 bg-primary/5",
      badgeCls: "bg-primary/10 text-primary",
    },
    {
      value: "soft" as const,
      label: "Soft Cap",
      description: "Requests continue when cap exceeded, but logging stops and you're notified.",
      dot: <span className="w-4 h-4 rounded-full border-2 border-muted-foreground/40 mt-0.5 shrink-0" />,
      activeDot: <span className="w-4 h-4 rounded-full border-2 border-yellow-500 mt-0.5 shrink-0 bg-yellow-500/20 ring-2 ring-yellow-500/20" />,
      activeCard: "border-yellow-500 bg-yellow-500/10",
      badgeCls: "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400",
    },
    {
      value: "hard" as const,
      label: "Hard Block",
      description: "Requests return 429 when monthly cap is exceeded. Prevents overspend.",
      dot: <span className="w-4 h-4 rounded-full border-2 border-muted-foreground/40 mt-0.5 shrink-0" />,
      activeDot: <span className="w-4 h-4 rounded-full border-2 border-red-500 mt-0.5 shrink-0 bg-red-500/20 ring-2 ring-red-500/20" />,
      activeCard: "border-red-500 bg-red-500/10",
      badgeCls: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400",
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-muted-foreground text-sm">Loading budget settings...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Budget & Limits</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Control how Preto responds when your workspace exceeds its monthly cost cap.
        </p>
      </div>

      {/* Current Month Spend — always visible */}
      {status && (
        <div className="p-4 rounded-lg bg-muted/50 border border-border space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Current month spend</span>
            <span className="font-medium text-foreground">
              ${spendAmount.toFixed(2)}
              {capAmount ? ` / $${capAmount.toFixed(2)}` : ""}
            </span>
          </div>
          {/* Progress bar — always shown when a cap is set */}
          {capAmount && capAmount > 0 ? (
            <>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className={`h-2 rounded-full transition-all duration-500 ${
                    spendPercent >= 90 ? "bg-red-500" : spendPercent >= 70 ? "bg-yellow-500" : "bg-primary"
                  }`}
                  style={{ width: `${spendPercent}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">{spendPercent.toFixed(1)}% of monthly cap used</p>
            </>
          ) : (
            <>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div className="h-2 rounded-full bg-primary" style={{ width: "0%" }} />
              </div>
              <p className="text-xs text-muted-foreground">No monthly cap set — spend is tracked for reference only.</p>
            </>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        {/* Enforcement Mode */}
        <div className="space-y-3">
          <label className="text-sm font-medium text-foreground">Enforcement Mode</label>
          <div className="grid grid-cols-1 gap-3">
            {modeOptions.map((opt) => {
              const isActive = currentMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleModeChange(opt.value)}
                  className={`flex items-start gap-4 p-4 rounded-lg border text-left transition-all ${
                    isActive
                      ? `${opt.activeCard} shadow-sm`
                      : "border-border bg-muted/30 hover:bg-muted/50 hover:border-border/70"
                  }`}
                >
                  {/* Radio dot */}
                  {isActive ? opt.activeDot : opt.dot}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">{opt.label}</span>
                      {isActive && (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${opt.badgeCls}`}>
                          Active
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">{opt.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Monthly Cap — de-emphasised when No Enforcement is active */}
        <div className={`space-y-2 transition-opacity duration-200 ${currentMode === "none" ? "opacity-60" : ""}`}>
          <label className="text-sm font-medium text-foreground">Monthly Cost Cap (USD)</label>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-sm">$</span>
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="e.g., 500.00"
              {...register("monthly_spend_cap", {
                valueAsNumber: true,
                onChange: () => setCapRequiredError(false),
              })}
              ref={(el) => {
                register("monthly_spend_cap").ref(el);
                (capInputRef as React.MutableRefObject<HTMLInputElement | null>).current = el;
              }}
              className={`flex-1 bg-background border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary ${
                capRequiredError ? "border-red-500" : "border-border"
              }`}
            />
          </div>
          {capRequiredError ? (
            <p className="text-xs text-red-400">Set a monthly cost cap before enabling Hard Block.</p>
          ) : (
            <p className="text-xs text-muted-foreground">{CAP_HELPER[currentMode]}</p>
          )}
          {errors.monthly_spend_cap && (
            <p className="text-xs text-red-400">{errors.monthly_spend_cap.message}</p>
          )}
        </div>

        {/* Sticky Save Bar */}
        {hasChanges ? (
          <div className="fixed bottom-0 left-0 right-0 z-50 px-6 py-3 bg-background/95 backdrop-blur border-t border-border flex items-center justify-between">
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
              You have unsaved changes
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleDiscard}
                className="px-3 py-1.5 border border-border text-sm text-muted-foreground rounded-md hover:bg-muted"
              >
                Discard
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 bg-primary hover:bg-primary/90 disabled:opacity-50 text-primary-foreground text-sm font-medium rounded-md transition-colors"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 border border-border text-sm text-muted-foreground rounded-md hover:bg-muted disabled:opacity-50 transition-colors"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        )}
      </form>

      {/* Hard Block Confirmation Modal */}
      {showHardBlockModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-card border border-border rounded-xl p-6 max-w-md mx-4 space-y-4">
            <h3 className="text-foreground font-semibold">Enable Hard Block?</h3>
            <p className="text-muted-foreground text-sm">
              When monthly spend exceeds your cap, <strong className="text-foreground">all LLM requests will return 429</strong> until the next billing cycle.
              Make sure your application handles this gracefully.
            </p>
            <p className="text-xs text-muted-foreground">You can switch back to Soft Cap or No Enforcement at any time from this page.</p>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => { setShowHardBlockModal(false); setPendingMode(null); }}
                className="flex-1 px-4 py-2 border border-border text-muted-foreground text-sm rounded-md hover:border-border/70"
              >
                Cancel
              </button>
              <button
                onClick={confirmHardBlock}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-md"
              >
                Enable Hard Block
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
