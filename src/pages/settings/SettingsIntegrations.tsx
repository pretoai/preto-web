import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { http } from "@/lib/http/client";
import { useToast } from "@/components/ui/use-toast";

const integrationsSchema = z.object({
  langfuse_public_key: z.string().max(255).optional().or(z.literal("")),
  langfuse_secret_key: z.string().max(255).optional().or(z.literal("")),
  langfuse_host: z.string().url("Must be a valid URL").max(512).optional().or(z.literal("")),
  otel_endpoint: z.string().max(512).optional().or(z.literal("")),
  slack_webhook_url: z.string().url("Must be a valid URL").max(512).optional().or(z.literal("")),
  pagerduty_integration_key: z.string().max(255).optional().or(z.literal("")),
});

type IntegrationsFormValues = z.infer<typeof integrationsSchema>;

export default function SettingsIntegrations() {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testingSlack, setTestingSlack] = useState(false);
  const [testingPD, setTestingPD] = useState(false);
  const { toast } = useToast();

  const { register, handleSubmit, getValues, reset, formState: { errors } } = useForm<IntegrationsFormValues>({
    resolver: zodResolver(integrationsSchema),
    defaultValues: {
      langfuse_public_key: "",
      langfuse_secret_key: "",
      langfuse_host: "https://cloud.langfuse.com",
      otel_endpoint: "",
      slack_webhook_url: "",
      pagerduty_integration_key: "",
    },
  });

  useEffect(() => {
    http.get<IntegrationsFormValues>("/settings/integrations")
      .then((data) => reset(data))
      .catch(() => {});
  }, [reset]);

  async function testSlack() {
    setTestingSlack(true);
    try {
      await http.post("/settings/integrations/test-slack", { slack_webhook_url: getValues("slack_webhook_url") });
      toast({ title: "Test message sent to Slack" });
    } catch {
      toast({ title: "Slack test failed", variant: "destructive" });
    } finally {
      setTestingSlack(false);
    }
  }

  async function testPagerDuty() {
    setTestingPD(true);
    try {
      await http.post("/settings/integrations/test-pagerduty", { pagerduty_integration_key: getValues("pagerduty_integration_key") });
      toast({ title: "Test incident sent to PagerDuty" });
    } catch {
      toast({ title: "PagerDuty test failed", variant: "destructive" });
    } finally {
      setTestingPD(false);
    }
  }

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

        {/* Slack */}
        <div className="space-y-4 p-5 rounded-lg border border-border bg-muted/50">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Slack</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Receive budget alerts and daily digests in a Slack channel via an Incoming Webhook.
            </p>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Incoming Webhook URL</label>
            <input
              {...register("slack_webhook_url")}
              placeholder="https://hooks.slack.com/services/..."
              className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground font-mono focus:outline-none focus:border-blue-500"
            />
            {errors.slack_webhook_url && (
              <p className="text-xs text-red-400">{errors.slack_webhook_url.message}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Create a webhook at <span className="font-mono">api.slack.com/apps</span> → Incoming Webhooks.
            </p>
          </div>
          <button
            type="button"
            onClick={testSlack}
            disabled={testingSlack}
            className="px-3 py-1.5 text-xs border border-border rounded-md hover:bg-accent disabled:opacity-50 transition-colors"
          >
            {testingSlack ? "Sending..." : "Send Test Message"}
          </button>
        </div>

        {/* PagerDuty */}
        <div className="space-y-4 p-5 rounded-lg border border-border bg-muted/50">
          <div>
            <h3 className="text-sm font-semibold text-foreground">PagerDuty</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Create PagerDuty incidents for critical budget and error rate alerts.
            </p>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Integration Key</label>
            <input
              {...register("pagerduty_integration_key")}
              type="password"
              placeholder="PagerDuty Events API v2 integration key"
              className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground font-mono focus:outline-none focus:border-blue-500"
            />
            {errors.pagerduty_integration_key && (
              <p className="text-xs text-red-400">{errors.pagerduty_integration_key.message}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Found in PagerDuty → Services → Integrations → Events API v2.
            </p>
          </div>
          <button
            type="button"
            onClick={testPagerDuty}
            disabled={testingPD}
            className="px-3 py-1.5 text-xs border border-border rounded-md hover:bg-accent disabled:opacity-50 transition-colors"
          >
            {testingPD ? "Sending..." : "Send Test Incident"}
          </button>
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
