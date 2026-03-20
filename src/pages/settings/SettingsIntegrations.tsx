import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { http } from "@/lib/http/client";

const integrationsSchema = z.object({
  langfuse_public_key: z.string().max(255).optional().or(z.literal("")),
  langfuse_secret_key: z.string().max(255).optional().or(z.literal("")),
  langfuse_host: z.string().url("Must be a valid URL").max(512).optional().or(z.literal("")),
  otel_endpoint: z.string().max(512).optional().or(z.literal("")),
});

type IntegrationsFormValues = z.infer<typeof integrationsSchema>;

export default function SettingsIntegrations() {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<IntegrationsFormValues>({
    resolver: zodResolver(integrationsSchema),
    defaultValues: {
      langfuse_public_key: "",
      langfuse_secret_key: "",
      langfuse_host: "https://cloud.langfuse.com",
      otel_endpoint: "",
    },
  });

  async function onSubmit(data: IntegrationsFormValues) {
    setSaving(true);
    setSaved(false);
    try {
      await http.put("/settings/integrations", data);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      // Error handled by http client interceptors
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="text-lg font-semibold text-foreground">External Integrations</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Connect Preto to external observability and monitoring platforms.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        {/* Langfuse */}
        <div className="space-y-4 p-5 rounded-lg border border-border bg-muted/50">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Langfuse</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Forward LLM request traces to Langfuse for prompt analytics and debugging.
            </p>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Public Key</label>
              <input
                {...register("langfuse_public_key")}
                placeholder="pk-lf-..."
                className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground font-mono focus:outline-none focus:border-blue-500"
              />
              {errors.langfuse_public_key && (
                <p className="text-xs text-red-400">{errors.langfuse_public_key.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Secret Key</label>
              <input
                {...register("langfuse_secret_key")}
                type="password"
                placeholder="sk-lf-..."
                className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground font-mono focus:outline-none focus:border-blue-500"
              />
              {errors.langfuse_secret_key && (
                <p className="text-xs text-red-400">{errors.langfuse_secret_key.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Host URL</label>
              <input
                {...register("langfuse_host")}
                placeholder="https://cloud.langfuse.com"
                className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground font-mono focus:outline-none focus:border-blue-500"
              />
              {errors.langfuse_host && (
                <p className="text-xs text-red-400">{errors.langfuse_host.message}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Use the default for Langfuse Cloud, or enter your self-hosted URL.
              </p>
            </div>
          </div>
        </div>

        {/* OpenTelemetry */}
        <div className="space-y-4 p-5 rounded-lg border border-border bg-muted/50">
          <div>
            <h3 className="text-sm font-semibold text-foreground">OpenTelemetry</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Export distributed traces to any OTLP-compatible backend (Jaeger, Datadog, Honeycomb, etc.).
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">OTLP Endpoint</label>
            <input
              {...register("otel_endpoint")}
              placeholder="http://localhost:4317"
              className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground font-mono focus:outline-none focus:border-blue-500"
            />
            {errors.otel_endpoint && (
              <p className="text-xs text-red-400">{errors.otel_endpoint.message}</p>
            )}
            <p className="text-xs text-muted-foreground">
              gRPC endpoint for the OpenTelemetry Collector or compatible backend.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-md transition-colors"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
          {saved && (
            <span className="text-sm text-green-400">Settings saved</span>
          )}
        </div>
      </form>
    </div>
  );
}
