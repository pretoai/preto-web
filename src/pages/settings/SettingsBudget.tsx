import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const budgetSchema = z.object({
  enforcement_mode: z.enum(["none", "soft", "hard"]),
  monthly_spend_cap: z.number().min(0).nullable(),
});

type BudgetFormValues = z.infer<typeof budgetSchema>;

interface BudgetStatus {
  enforcement_mode: "none" | "soft" | "hard";
  monthly_spend_cap: number | null;
  current_month_spend_usd: number;
}

export default function SettingsBudget() {
  const [status, setStatus] = useState<BudgetStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showHardBlockModal, setShowHardBlockModal] = useState(false);
  const [pendingMode, setPendingMode] = useState<"none" | "soft" | "hard" | null>(null);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      enforcement_mode: "none",
      monthly_spend_cap: null,
    },
  });

  const currentMode = watch("enforcement_mode");
  const currentCap = watch("monthly_spend_cap");

  useEffect(() => {
    fetchBudgetStatus();
  }, []);

  async function fetchBudgetStatus() {
    try {
      const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";
      const token = localStorage.getItem("access_token");
      const workspaceId = localStorage.getItem("workspace_id");
      const res = await fetch(`${apiUrl}/settings/budget`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "X-Workspace-ID": workspaceId || "",
        },
      });
      if (res.ok) {
        const data: BudgetStatus = await res.json();
        setStatus(data);
        setValue("enforcement_mode", data.enforcement_mode);
        setValue("monthly_spend_cap", data.monthly_spend_cap);
      }
    } catch (e) {
      // mock data for development
      setStatus({ enforcement_mode: "none", monthly_spend_cap: null, current_month_spend_usd: 0 });
    } finally {
      setLoading(false);
    }
  }

  function handleModeChange(mode: "none" | "soft" | "hard") {
    if (mode === "hard") {
      setPendingMode("hard");
      setShowHardBlockModal(true);
    } else {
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

  async function onSubmit(data: BudgetFormValues) {
    setSaving(true);
    try {
      const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";
      const token = localStorage.getItem("access_token");
      const workspaceId = localStorage.getItem("workspace_id");
      await fetch(`${apiUrl}/settings/budget`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "X-Workspace-ID": workspaceId || "",
        },
        body: JSON.stringify(data),
      });
      await fetchBudgetStatus();
    } finally {
      setSaving(false);
    }
  }

  const spendPercent = status && status.monthly_spend_cap
    ? Math.min((status.current_month_spend_usd / status.monthly_spend_cap) * 100, 100)
    : 0;

  const modeOptions = [
    {
      value: "none" as const,
      label: "No Enforcement",
      description: "Requests are never blocked, regardless of spend.",
      icon: "○",
    },
    {
      value: "soft" as const,
      label: "Soft Cap",
      description: "Requests continue when cap exceeded, but logging stops and you're notified.",
      icon: "◐",
    },
    {
      value: "hard" as const,
      label: "Hard Block",
      description: "Requests return 429 when monthly cap is exceeded. Prevents overspend.",
      icon: "●",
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
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Budget & Limits</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Control how Preto responds when your workspace exceeds its monthly cost cap.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        {/* Enforcement Mode */}
        <div className="space-y-3">
          <label className="text-sm font-medium text-foreground">Enforcement Mode</label>
          <div className="grid grid-cols-1 gap-3">
            {modeOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleModeChange(opt.value)}
                className={`flex items-start gap-4 p-4 rounded-lg border text-left transition-colors ${
                  currentMode === opt.value
                    ? "border-blue-500 bg-blue-500/10"
                    : "border-border bg-muted/50 hover:border-border/70"
                }`}
              >
                <span className={`text-lg mt-0.5 ${
                  opt.value === "hard" ? "text-red-400" : opt.value === "soft" ? "text-yellow-400" : "text-muted-foreground"
                }`}>{opt.icon}</span>
                <div>
                  <div className="text-sm font-medium text-foreground">{opt.label}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{opt.description}</div>
                </div>
                {currentMode === opt.value && (
                  <span className="ml-auto text-blue-400 text-xs font-medium mt-0.5">Active</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Monthly Cap */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">Monthly Cost Cap (USD)</label>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-sm">$</span>
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00 (no limit)"
              {...register("monthly_spend_cap", { valueAsNumber: true })}
              className="flex-1 bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:border-blue-500"
            />
          </div>
          <p className="text-xs text-muted-foreground">Set to 0 or leave blank for no limit.</p>
        </div>

        {/* Current Spend Progress */}
        {status && status.monthly_spend_cap && status.monthly_spend_cap > 0 && (
          <div className="space-y-2 p-4 rounded-lg bg-muted/50 border border-border">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Current month spend</span>
              <span className={`font-medium ${spendPercent >= 90 ? "text-red-400" : spendPercent >= 70 ? "text-yellow-400" : "text-foreground"}`}>
                ${status.current_month_spend_usd.toFixed(2)} / ${status.monthly_spend_cap.toFixed(2)}
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  spendPercent >= 90 ? "bg-red-500" : spendPercent >= 70 ? "bg-yellow-500" : "bg-blue-500"
                }`}
                style={{ width: `${spendPercent}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">{spendPercent.toFixed(1)}% of monthly cap used</p>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-md transition-colors"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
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
