import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { http } from "@/lib/http/client";

const webhookSchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  url: z.string().url("Must be a valid URL").max(1024),
  secret: z.string().min(1, "Secret is required").max(512),
  events: z.array(z.string()).min(1, "Select at least one event"),
  is_active: z.boolean(),
});

type WebhookFormValues = z.infer<typeof webhookSchema>;

interface Webhook {
  id: number;
  name: string;
  url: string;
  events: string[];
  is_active: boolean;
  created_at: string;
}

interface DeliveryLog {
  event_type: string;
  status_code: number | null;
  attempts: number;
  success: boolean;
  error: string | null;
  delivered_at: string;
}

const EVENT_TYPES = [
  { value: "budget_alert", label: "Budget Alerts" },
  { value: "spend_spike", label: "Spend Spikes" },
  { value: "daily_summary", label: "Daily Summaries" },
  { value: "error_rate", label: "Error Rate Alerts" },
  { value: "model_budget", label: "Model Budget Alerts" },
];

export default function SettingsWebhooks() {
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [testing, setTesting] = useState<number | null>(null);
  const [testResult, setTestResult] = useState<{ id: number; success: boolean; message: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [expandedDeliveries, setExpandedDeliveries] = useState<number | null>(null);
  const [deliveries, setDeliveries] = useState<DeliveryLog[]>([]);
  const [deliveriesLoading, setDeliveriesLoading] = useState(false);

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<WebhookFormValues>({
    resolver: zodResolver(webhookSchema),
    defaultValues: {
      name: "",
      url: "",
      secret: "",
      events: [],
      is_active: true,
    },
  });

  const selectedEvents = watch("events");

  useEffect(() => {
    fetchWebhooks();
  }, []);

  async function fetchWebhooks() {
    try {
      const data = await http.get<Webhook[]>("/webhooks");
      setWebhooks(data);
    } catch {
      setWebhooks([]);
    } finally {
      setLoading(false);
    }
  }

  function openCreateDialog() {
    setEditingId(null);
    reset({ name: "", url: "", secret: "", events: [], is_active: true });
    setShowDialog(true);
  }

  function openEditDialog(webhook: Webhook) {
    setEditingId(webhook.id);
    reset({
      name: webhook.name,
      url: webhook.url,
      secret: "",
      events: webhook.events,
      is_active: webhook.is_active,
    });
    setShowDialog(true);
  }

  async function onSubmit(data: WebhookFormValues) {
    setSaving(true);
    try {
      if (editingId) {
        await http.put(`/webhooks/${editingId}`, data);
      } else {
        await http.post("/webhooks", data);
      }
      setShowDialog(false);
      await fetchWebhooks();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Delete this webhook?")) return;
    await http.delete(`/webhooks/${id}`);
    await fetchWebhooks();
  }

  async function handleTest(id: number) {
    setTesting(id);
    setTestResult(null);
    try {
      const result = await http.post<{ success: boolean; attempts?: number; status_code?: number; error?: string }>(`/webhooks/${id}/test`);
      setTestResult({
        id,
        success: result.success,
        message: result.success
          ? `Delivered in ${result.attempts} attempt(s), status ${result.status_code}`
          : `Failed: ${result.error || `status ${result.status_code}`}`,
      });
    } catch {
      setTestResult({ id, success: false, message: "Request failed" });
    } finally {
      setTesting(null);
    }
  }

  async function toggleDeliveries(id: number) {
    if (expandedDeliveries === id) {
      setExpandedDeliveries(null);
      return;
    }
    setExpandedDeliveries(id);
    setDeliveries([]);
    setDeliveriesLoading(true);
    try {
      const data = await http.get<{ deliveries: DeliveryLog[] }>(`/webhooks/${id}/deliveries`);
      setDeliveries(data.deliveries);
    } catch {
      setDeliveries([]);
    } finally {
      setDeliveriesLoading(false);
    }
  }

  function toggleEvent(event: string) {
    const current = selectedEvents || [];
    if (current.includes(event)) {
      setValue("events", current.filter((e) => e !== event));
    } else {
      setValue("events", [...current, event]);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-muted-foreground text-sm">Loading webhooks...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Webhooks</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Deliver alert events to external services via HTTP webhooks with HMAC signing.
          </p>
        </div>
        <button
          onClick={openCreateDialog}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors"
        >
          Add Webhook
        </button>
      </div>

      {/* Webhook List */}
      {webhooks.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground text-sm border border-dashed border-border rounded-lg">
          No webhooks configured. Click "Add Webhook" to get started.
        </div>
      ) : (
        <div className="space-y-3">
          {webhooks.map((webhook) => (
            <div
              key={webhook.id}
              className="p-4 rounded-lg border border-border bg-muted/50 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`w-2 h-2 rounded-full ${webhook.is_active ? "bg-green-400" : "bg-gray-400"}`} />
                  <span className="text-sm font-medium text-foreground">{webhook.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleDeliveries(webhook.id)}
                    className="px-3 py-1 text-xs border border-border rounded-md text-muted-foreground hover:text-foreground hover:border-border/70 transition-colors"
                  >
                    {expandedDeliveries === webhook.id ? "Hide Log" : "Delivery Log"}
                  </button>
                  <button
                    onClick={() => handleTest(webhook.id)}
                    disabled={testing === webhook.id}
                    className="px-3 py-1 text-xs border border-border rounded-md text-muted-foreground hover:text-foreground hover:border-border/70 disabled:opacity-50 transition-colors"
                  >
                    {testing === webhook.id ? "Testing..." : "Test"}
                  </button>
                  <button
                    onClick={() => openEditDialog(webhook)}
                    className="px-3 py-1 text-xs border border-border rounded-md text-muted-foreground hover:text-foreground hover:border-border/70 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(webhook.id)}
                    className="px-3 py-1 text-xs border border-red-500/30 rounded-md text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
              <div className="text-xs text-muted-foreground font-mono truncate">{webhook.url}</div>
              <div className="flex flex-wrap gap-1.5">
                {webhook.events.map((event) => (
                  <span key={event} className="px-2 py-0.5 text-xs bg-blue-500/10 text-blue-400 rounded-full">
                    {event}
                  </span>
                ))}
              </div>
              {testResult && testResult.id === webhook.id && (
                <div className={`text-xs px-3 py-2 rounded-md ${testResult.success ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
                  {testResult.message}
                </div>
              )}

              {/* Delivery Log */}
              {expandedDeliveries === webhook.id && (
                <div className="border-t border-border pt-3 space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Recent Deliveries</p>
                  {deliveriesLoading ? (
                    <p className="text-xs text-muted-foreground">Loading...</p>
                  ) : deliveries.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic">No deliveries yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-muted-foreground">
                            <th className="text-left py-1 pr-3 font-medium">Event</th>
                            <th className="text-left py-1 pr-3 font-medium">Status</th>
                            <th className="text-left py-1 pr-3 font-medium">Attempts</th>
                            <th className="text-left py-1 font-medium">Time</th>
                          </tr>
                        </thead>
                        <tbody>
                          {deliveries.map((d, i) => (
                            <tr key={i} className="border-t border-border/50">
                              <td className="py-1.5 pr-3 font-mono text-foreground">{d.event_type}</td>
                              <td className="py-1.5 pr-3">
                                <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${d.success ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
                                  {d.status_code ?? (d.success ? "200" : "ERR")}
                                </span>
                              </td>
                              <td className="py-1.5 pr-3 text-muted-foreground">{d.attempts}</td>
                              <td className="py-1.5 text-muted-foreground">
                                {new Date(d.delivered_at).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Dialog */}
      {showDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-card border border-border rounded-xl p-6 max-w-md mx-4 w-full space-y-4">
            <h3 className="text-foreground font-semibold">
              {editingId ? "Edit Webhook" : "Create Webhook"}
            </h3>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Name</label>
                <input
                  {...register("name")}
                  placeholder="e.g. Slack Budget Alerts"
                  className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:border-blue-500"
                />
                {errors.name && <p className="text-xs text-red-400">{errors.name.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">URL</label>
                <input
                  {...register("url")}
                  placeholder="https://hooks.example.com/webhook"
                  className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground font-mono focus:outline-none focus:border-blue-500"
                />
                {errors.url && <p className="text-xs text-red-400">{errors.url.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Signing Secret {editingId && <span className="text-muted-foreground font-normal">(leave blank to keep current)</span>}
                </label>
                <input
                  {...register("secret")}
                  type="password"
                  placeholder={editingId ? "********" : "your-signing-secret"}
                  className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground font-mono focus:outline-none focus:border-blue-500"
                />
                {errors.secret && <p className="text-xs text-red-400">{errors.secret.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Events</label>
                <div className="grid grid-cols-2 gap-2">
                  {EVENT_TYPES.map((evt) => (
                    <button
                      key={evt.value}
                      type="button"
                      onClick={() => toggleEvent(evt.value)}
                      className={`px-3 py-2 text-xs rounded-md border text-left transition-colors ${
                        (selectedEvents || []).includes(evt.value)
                          ? "border-blue-500 bg-blue-500/10 text-blue-400"
                          : "border-border text-muted-foreground hover:border-border/70"
                      }`}
                    >
                      {evt.label}
                    </button>
                  ))}
                </div>
                {errors.events && <p className="text-xs text-red-400">{errors.events.message}</p>}
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" {...register("is_active")} className="rounded" />
                <span className="text-sm text-foreground">Active</span>
              </label>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDialog(false)}
                  className="flex-1 px-4 py-2 border border-border text-muted-foreground text-sm rounded-md hover:border-border/70"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-md transition-colors"
                >
                  {saving ? "Saving..." : editingId ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
