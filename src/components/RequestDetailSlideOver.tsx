import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Copy, ArrowRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Request } from '@/types';
import { LongContextBadge } from '@/components/badges/LongContextBadge';

interface RequestDetailSlideOverProps {
  request: Request | null;
  open: boolean;
  onClose: () => void;
  onFilterByTag?: (tagType: string, value: string) => void;
}

export default function RequestDetailSlideOver({
  request,
  open,
  onClose,
  onFilterByTag,
}: RequestDetailSlideOverProps) {
  const { toast } = useToast();

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied',
      description: 'Request ID copied to clipboard',
    });
  };

  const handleTagClick = (tagType: string, value: string) => {
    if (onFilterByTag) {
      onFilterByTag(tagType, value);
      onClose();
    }
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const getStatusColor = (status: number) => {
    if (status >= 200 && status < 300) return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300';
    if (status >= 300 && status < 400) return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300';
    if (status >= 400 && status < 500) return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300';
    if (status >= 500) return 'bg-red-200 dark:bg-red-900/40 text-red-900 dark:text-red-200';
    return 'bg-muted text-muted-foreground';
  };

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
        {request && (
          <>
            <SheetHeader className="border-b pb-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <SheetTitle>Request Details</SheetTitle>
                  <div className="flex items-center gap-2 mt-2">
                    <code className="text-xs bg-muted px-2 py-1 rounded">
                      {request.id}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(request.id)}
                      className="h-6 px-2"
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </div>
            </SheetHeader>

            <div className="space-y-6 py-6">
              {/* Metadata Grid */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3">Metadata</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Timestamp</p>
                    <p className="text-sm text-foreground mt-1">
                      {formatTimestamp(request.timestamp)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Status</p>
                    <Badge className={`mt-1 ${getStatusColor(request.status)}`}>
                      {request.status}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Model</p>
                    <p className="text-sm text-foreground mt-1">{request.model}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Cost</p>
                    {request.cost > 0 ? (
                      <p className="text-sm font-semibold text-foreground mt-1 tabular-nums">
                        ${request.cost.toFixed(4)}
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground mt-1">—</p>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {request.input_characters && request.input_characters > 0 ? 'Input Characters' : 'Input Tokens'}
                    </p>
                    <p className="text-sm text-foreground mt-1">
                      {request.input_characters && request.input_characters > 0
                        ? `${request.input_characters.toLocaleString()} chars`
                        : request.input_tokens.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Output Tokens</p>
                    <p className="text-sm text-foreground mt-1">
                      {request.output_tokens.toLocaleString()}
                    </p>
                  </div>
                  {request.thinking_tokens != null && request.thinking_tokens > 0 && (
                    <div>
                      <p className="text-xs text-muted-foreground">Thinking Tokens</p>
                      <p className="text-sm text-foreground mt-1">{request.thinking_tokens.toLocaleString()}</p>
                    </div>
                  )}
                  {request.latency != null && (
                    <div>
                      <p className="text-xs text-muted-foreground">Proxy Latency</p>
                      <p className={`text-sm mt-1 ${request.latency > 5000 ? 'text-yellow-500' : 'text-foreground'}`}>
                        {request.latency < 1000 ? `${request.latency}ms` : `${(request.latency / 1000).toFixed(1)}s`}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Long-Context Pricing Detail */}
              {request.long_context_pricing_applied && (
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <LongContextBadge />
                    <h3 className="text-sm font-semibold text-purple-800">Long-Context Pricing Applied</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-purple-600">Pricing Tier</p>
                      <p className="text-purple-800 font-medium mt-0.5">Long-Context (2×)</p>
                    </div>
                    <div>
                      <p className="text-xs text-purple-600">Threshold</p>
                      <p className="text-purple-800 font-medium mt-0.5">200,000 tokens</p>
                    </div>
                    <div>
                      <p className="text-xs text-purple-600">Input Tokens</p>
                      <p className="text-purple-800 font-medium mt-0.5">{request.input_tokens.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-purple-600">Actual Cost</p>
                      <p className="text-purple-800 font-semibold tabular-nums mt-0.5">${request.cost.toFixed(4)}</p>
                    </div>
                  </div>
                  <p className="text-xs text-purple-600 mt-3">
                    Input tokens exceeded the 200K threshold — Gemini billed at the 2× long-context rate.
                  </p>
                </div>
              )}

              {/* Agent Run ID */}
              {request.agent_run_id && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Agent Run</h3>
                  <div className="flex items-center gap-2">
                    <code className="text-xs bg-muted px-2 py-1 rounded">
                      {request.agent_run_id}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(request.agent_run_id!)}
                      className="h-6 px-2"
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Context Utilization */}
              {request.context_utilization_pct != null && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Context Utilization</h3>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className={
                        request.context_utilization_pct > 80
                          ? 'text-red-500 font-medium'
                          : request.context_utilization_pct > 50
                          ? 'text-yellow-500 font-medium'
                          : 'text-green-500 font-medium'
                      }>
                        {Math.round(request.context_utilization_pct)}%
                      </span>
                      <span className="text-xs text-muted-foreground">of context window used</span>
                    </div>
                    <Progress
                      value={Math.min(request.context_utilization_pct, 100)}
                      className={`h-2 ${
                        request.context_utilization_pct > 80
                          ? '[&>div]:bg-red-500'
                          : request.context_utilization_pct > 50
                          ? '[&>div]:bg-yellow-500'
                          : '[&>div]:bg-green-500'
                      }`}
                    />
                  </div>
                </div>
              )}

              {/* Routing */}
              {request.model_routed && request.model_routed !== request.model && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Routing</h3>
                  <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800">
                    <div className="flex items-center gap-2 mb-3">
                      <Badge variant="outline" className="border-border text-foreground">
                        {request.model_requested || request.model}
                      </Badge>
                      <ArrowRight className="w-4 h-4 text-blue-500" />
                      <Badge variant="outline" className="border-blue-500 text-blue-500">
                        {request.model_routed}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      {request.routing_reason && (
                        <div>
                          <p className="text-xs text-muted-foreground">Reason</p>
                          <p className="text-foreground mt-0.5">{request.routing_reason}</p>
                        </div>
                      )}
                      {request.routing_confidence != null && (
                        <div>
                          <p className="text-xs text-muted-foreground">Confidence</p>
                          <p className="text-foreground mt-0.5">{(request.routing_confidence * 100).toFixed(0)}%</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* PII Detection */}
              {(request.pii_entity_count != null && request.pii_entity_count > 0) && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">PII Detection</h3>
                  <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-muted-foreground">Entities Detected</p>
                        <p className="text-foreground mt-0.5 font-medium">{request.pii_entity_count}</p>
                      </div>
                      {request.document_type && (
                        <div>
                          <p className="text-xs text-muted-foreground">Document Type</p>
                          <p className="text-foreground mt-0.5">{request.document_type}</p>
                        </div>
                      )}
                      {request.document_ocr_performed && (
                        <div>
                          <p className="text-xs text-muted-foreground">OCR</p>
                          <p className="text-foreground mt-0.5">Performed</p>
                        </div>
                      )}
                    </div>
                    {request.pii_entities_detected && request.pii_entities_detected.length > 0 && (
                      <div className="mt-3">
                        <p className="text-xs text-muted-foreground mb-1.5">Detected</p>
                        <div className="flex flex-wrap gap-1.5">
                          {request.pii_entities_detected.map((e) => (
                            <Badge key={e} variant="outline" className="border-amber-400 text-amber-700 dark:text-amber-300 text-xs">
                              {e}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {request.pii_entities_masked && request.pii_entities_masked.length > 0 && (
                      <div className="mt-3">
                        <p className="text-xs text-muted-foreground mb-1.5">Masked</p>
                        <div className="flex flex-wrap gap-1.5">
                          {request.pii_entities_masked.map((e) => (
                            <Badge key={e} variant="outline" className="border-green-500 text-green-700 dark:text-green-300 text-xs">
                              {e}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tags */}
              {(request.feature || request.user_id || request.environment) && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Tags</h3>
                  <div className="flex flex-wrap gap-2">
                    {request.feature && (
                      <Badge
                        variant="outline"
                        className="cursor-pointer hover:bg-muted"
                        onClick={() => handleTagClick('feature', request.feature!)}
                      >
                        Feature: {request.feature}
                      </Badge>
                    )}
                    {request.user_id && (
                      <Badge
                        variant="outline"
                        className="cursor-pointer hover:bg-muted"
                        onClick={() => handleTagClick('user_id', request.user_id!)}
                      >
                        User: {request.user_id}
                      </Badge>
                    )}
                    {request.environment && (
                      <Badge
                        variant="outline"
                        className="cursor-pointer hover:bg-muted"
                        onClick={() => handleTagClick('environment', request.environment!)}
                      >
                        Env: {request.environment}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Click a tag to filter the logs table
                  </p>
                </div>
              )}

              {/* Prompt (if available) */}
              {request.prompt && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Prompt</h3>
                  <div className="bg-muted rounded-lg p-4 max-h-64 overflow-y-auto">
                    <pre className="text-xs text-foreground whitespace-pre-wrap font-mono">
                      {request.prompt}
                    </pre>
                  </div>
                </div>
              )}

              {/* Completion (if available) */}
              {request.completion && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Completion</h3>
                  <div className="bg-muted rounded-lg p-4 max-h-64 overflow-y-auto">
                    <pre className="text-xs text-foreground whitespace-pre-wrap font-mono">
                      {request.completion}
                    </pre>
                  </div>
                </div>
              )}

            </div>

            {/* Footer */}
            <div className="border-t pt-4 flex justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(request.id)}
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy Request ID
              </Button>
              <Button size="sm" onClick={onClose}>Close</Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
