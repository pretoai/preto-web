import { useState } from 'react';
import { Lock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import TraceCodeBlock from './TraceCodeBlock';
import TraceHeadersView from './TraceHeadersView';
import TracePIIEntitiesTable from './TracePIIEntitiesTable';
import type { TraceStage, PIIEntity, PIIMaskingDetails } from '@/types/trace';

interface Props {
  stage: TraceStage;
  isOwner: boolean;
  onRequestOriginalPrompt: () => Promise<string | null>;
}

function SectionHeader({ title }: { title: string }) {
  return <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{title}</h4>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function KVRow({ label, value }: { label: string; value: any }) {
  return (
    <div className="flex items-start gap-2 text-sm">
      <span className="text-muted-foreground shrink-0 min-w-[140px]">{label}</span>
      <span className="font-medium break-all">{value}</span>
    </div>
  );
}

// ── Stage 1: Request Received ─────────────────────────────────────────────────
function RequestReceivedDetail({ details }: { details: Record<string, unknown> }) {
  const d = details as Record<string, string | boolean | undefined>;
  const headers = (details.headers as Record<string, string>) ?? {};
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <KVRow label="Is Streaming" value={d.is_streaming ? 'Yes' : 'No'} />
        {d.feature && <KVRow label="Feature tag" value={<Badge variant="secondary">{d.feature}</Badge>} />}
        {d.environment && <KVRow label="Environment" value={<Badge variant="outline">{d.environment}</Badge>} />}
        {d.end_user_id && <KVRow label="User ID" value={<span className="font-mono text-xs">{d.end_user_id}</span>} />}
        {d.document_type && <KVRow label="Document type" value={<Badge variant="outline" className="border-orange-400 text-orange-700">{d.document_type}</Badge>} />}
      </div>
      {Object.keys(headers).length > 0 && (
        <div>
          <SectionHeader title="Client headers" />
          <div className="bg-gray-900 rounded-lg p-3">
            <TraceHeadersView headers={headers} />
          </div>
        </div>
      )}
    </div>
  );
}

// ── Stage 2: Auth & Guardrails ────────────────────────────────────────────────
function AuthDetail({ details, durationMs }: { details: Record<string, unknown>; durationMs: number }) {
  const guardrails = (details.guardrails as Record<string, boolean>) ?? {};
  return (
    <div className="space-y-3">
      <KVRow label="Auth duration" value={`${durationMs.toFixed(1)}ms`} />
      <div>
        <SectionHeader title="Guardrails" />
        <div className="flex gap-2 flex-wrap">
          {Object.entries(guardrails).map(([name, active]) => (
            <Badge
              key={name}
              variant="outline"
              className={active ? 'border-green-400 text-green-700 dark:text-green-300' : 'border-gray-300 text-gray-500'}
            >
              {name}: {active ? 'on' : 'off'}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Stage 3: PII Masking ──────────────────────────────────────────────────────
function PIIMaskingDetail({
  details,
  isOwner,
  onRequestOriginalPrompt,
}: {
  details: PIIMaskingDetails;
  isOwner: boolean;
  onRequestOriginalPrompt: () => Promise<string | null>;
}) {
  const [originalPrompt, setOriginalPrompt] = useState<string | null>(details.prompt_original ?? null);
  const [loading, setLoading] = useState(false);

  const handleShowOriginal = async () => {
    setLoading(true);
    const result = await onRequestOriginalPrompt();
    setOriginalPrompt(result);
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline" className={details.mode === 'enforce' ? 'border-red-400 text-red-700' : 'border-blue-400 text-blue-700'}>
          Mode: {details.mode}
        </Badge>
        {details.document_type && (
          <Badge variant="outline" className="border-orange-400 text-orange-700">{details.document_type}</Badge>
        )}
        {details.ocr_performed && (
          <Badge variant="outline" className="border-purple-400 text-purple-700">OCR performed</Badge>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 text-sm">
        <KVRow label="Entities detected" value={String(details.entities_detected)} />
        <KVRow label="Entities masked" value={String(details.entities_masked)} />
      </div>

      {details.entities.length > 0 && (
        <div>
          <SectionHeader title="Detected entities" />
          <TracePIIEntitiesTable entities={details.entities as PIIEntity[]} />
        </div>
      )}

      {details.prompt_masked && (
        <div>
          <SectionHeader title="Prompt sent to LLM (after masking)" />
          <TraceCodeBlock content={details.prompt_masked} language="text" />
        </div>
      )}

      {/* Show Original — owner only */}
      {isOwner && details.entities_masked > 0 && (
        <div>
          {originalPrompt ? (
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <SectionHeader title="Original (before masking)" />
                <TraceCodeBlock content={originalPrompt} language="text" />
              </div>
              <div>
                <SectionHeader title="Masked (sent to LLM)" />
                <TraceCodeBlock content={details.prompt_masked ?? ''} language="text" />
              </div>
            </div>
          ) : (
            <Button size="sm" variant="outline" className="gap-2" onClick={handleShowOriginal} disabled={loading}>
              <Lock size={12} />
              {loading ? 'Decrypting…' : 'Show original (before masking)'}
            </Button>
          )}
        </div>
      )}

      {!isOwner && details.entities_masked > 0 && (
        <p className="text-xs text-muted-foreground flex items-center gap-1">
          <Lock size={12} />
          Original prompt available to workspace Owners only.
        </p>
      )}
    </div>
  );
}

// ── Stage 4: Provider Request ─────────────────────────────────────────────────
function ProviderDetail({ details }: { details: Record<string, unknown> }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d = details as Record<string, any>;
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <KVRow label="Provider" value={<Badge variant="secondary">{String(d.provider ?? '—')}</Badge>} />
        {String(d.model_requested) !== String(d.model_returned) ? (
          <KVRow label="Model" value={<><span className="font-mono text-xs">{String(d.model_requested)}</span> → <span className="font-mono text-xs">{String(d.model_returned)}</span></>} />
        ) : (
          <KVRow label="Model" value={<span className="font-mono text-xs">{String(d.model_requested)}</span>} />
        )}
        <KVRow label="Streaming" value={d.streaming ? 'Yes' : 'No'} />
        <KVRow label="HTTP status" value={<Badge variant={Number(d.http_status) < 400 ? 'default' : 'destructive'} className={Number(d.http_status) < 400 ? 'bg-success text-white' : ''}>{String(d.http_status)}</Badge>} />
        <KVRow label="Input tokens" value={String(d.input_tokens)} />
        <KVRow label="Output tokens" value={String(d.output_tokens)} />
      </div>
      {d.error_message && (
        <div className="text-sm text-destructive bg-destructive/10 rounded p-2">{String(d.error_message)}</div>
      )}
    </div>
  );
}

// ── Stage 5: Response Returned ────────────────────────────────────────────────
function ResponseDetail({ details }: { details: Record<string, unknown> }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d = details as Record<string, any>;
  const responseHeaders = (d.response_headers as Record<string, string>) ?? {};
  const completionContent = d.completion_content as string | null;

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <KVRow label="HTTP status" value={<Badge variant={Number(d.http_status_returned) < 400 ? 'default' : 'destructive'} className={Number(d.http_status_returned) < 400 ? 'bg-success text-white' : ''}>{String(d.http_status_returned)}</Badge>} />
        <KVRow label="Cost" value={`$${Number(d.cost_usd).toFixed(5)}`} />
      </div>

      {Object.keys(responseHeaders).length > 0 && (
        <div>
          <SectionHeader title="Response headers" />
          <div className="bg-gray-900 rounded-lg p-3">
            <TraceHeadersView headers={responseHeaders} />
          </div>
        </div>
      )}

      {completionContent && (
        <div>
          <SectionHeader title="Completion" />
          <TraceCodeBlock content={completionContent} language="text" />
        </div>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function TraceStageDetail({ stage, isOwner, onRequestOriginalPrompt }: Props) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h3 className="font-semibold">{stage.display_name}</h3>
        {stage.duration_ms > 0 && (
          <span className="text-sm text-muted-foreground">{stage.duration_ms.toFixed(1)}ms</span>
        )}
        <Badge
          variant="outline"
          className={
            stage.status === 'completed' ? 'border-green-400 text-green-700 dark:text-green-300' :
            stage.status === 'error' ? 'border-red-400 text-red-700' :
            'border-gray-400 text-gray-500'
          }
        >
          {stage.status}
        </Badge>
      </div>

      {stage.name === 'request_received' && (
        <RequestReceivedDetail details={stage.details} />
      )}
      {stage.name === 'auth_and_guardrails' && (
        <AuthDetail details={stage.details} durationMs={stage.duration_ms} />
      )}
      {stage.name === 'pii_masking' && (
        <PIIMaskingDetail
          details={stage.details as unknown as PIIMaskingDetails}
          isOwner={isOwner}
          onRequestOriginalPrompt={onRequestOriginalPrompt}
        />
      )}
      {stage.name === 'provider_request' && (
        <ProviderDetail details={stage.details} />
      )}
      {stage.name === 'response_returned' && (
        <ResponseDetail details={stage.details} />
      )}
    </div>
  );
}
