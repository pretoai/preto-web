import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Copy, Check } from 'lucide-react';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorMessage from '@/components/common/ErrorMessage';
import TraceSummaryBar from '@/components/trace/TraceSummaryBar';
import TraceLatencyBar from '@/components/trace/TraceLatencyBar';
import TracePipeline from '@/components/trace/TracePipeline';
import TraceStageDetail from '@/components/trace/TraceStageDetail';
import { getRequestTrace } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import type { TraceResponse } from '@/types/trace';

export default function RequestTrace() {
  const { requestId } = useParams<{ requestId: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const isOwner = profile?.role === 'owner';

  const [trace, setTrace] = useState<TraceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStageName, setSelectedStageName] = useState<string>('');
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    if (!requestId) return;
    setLoading(true);
    setError(null);
    getRequestTrace(requestId)
      .then((data) => {
        setTrace(data);
        if (data.pipeline.stages.length > 0) {
          setSelectedStageName(data.pipeline.stages[0].name);
        }
      })
      .catch((err) => setError(err?.message ?? 'Failed to load trace'))
      .finally(() => setLoading(false));
  }, [requestId]);

  const handleCopyId = async () => {
    if (!requestId) return;
    await navigator.clipboard.writeText(requestId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1500);
  };

  const handleRequestOriginalPrompt = async (): Promise<string | null> => {
    if (!requestId) return null;
    try {
      const data = await getRequestTrace(requestId, true);
      const piiStage = data.pipeline.stages.find((s) => s.name === 'pii_masking');
      if (!piiStage) return null;
      return (piiStage.details as any).prompt_original ?? null;
    } catch {
      return null;
    }
  };

  const selectedStage = trace?.pipeline.stages.find((s) => s.name === selectedStageName) ?? null;

  return (
    <AppLayout>
      <div className="p-4 md:p-6 space-y-4 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate('/logs')}>
              <ArrowLeft size={16} className="mr-1" />
              Back to Request Logs
            </Button>
            <span className="text-muted-foreground">/</span>
            <h1 className="text-lg font-semibold">Request Trace</h1>
          </div>
          {requestId && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-mono truncate max-w-[200px] md:max-w-none">
                {requestId}
              </span>
              <Button variant="ghost" size="sm" className="h-7 px-2" onClick={handleCopyId}>
                {copiedId ? <Check size={12} /> : <Copy size={12} />}
              </Button>
            </div>
          )}
        </div>

        {loading && (
          <div className="flex justify-center py-16">
            <LoadingSpinner />
          </div>
        )}

        {error && <ErrorMessage message={error} />}

        {trace && (
          <div className="space-y-4">
            {/* Summary bar */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                  Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TraceSummaryBar summary={trace.summary} latency={trace.latency_breakdown} />
              </CardContent>
            </Card>

            {/* Latency breakdown */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                  Latency breakdown
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TraceLatencyBar latency={trace.latency_breakdown} />
              </CardContent>
            </Card>

            {/* Pipeline + stage detail */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                  Pipeline
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <TracePipeline
                  stages={trace.pipeline.stages}
                  selectedStage={selectedStageName}
                  onSelectStage={setSelectedStageName}
                />

                {selectedStage && (
                  <div className="border-t pt-4">
                    <TraceStageDetail
                      stage={selectedStage}
                      isOwner={isOwner}
                      onRequestOriginalPrompt={handleRequestOriginalPrompt}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
