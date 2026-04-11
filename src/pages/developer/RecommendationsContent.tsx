import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDevRecommendations } from '@/hooks/useDeveloper';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { X, DollarSign, ArrowRight, Copy, Check, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import type { DevRecommendationResponse } from '@/types/developer';

const SEVERITY_COLORS: Record<string, string> = {
  critical: 'bg-red-100 text-red-700 border-red-200',
  high: 'bg-orange-100 text-orange-700 border-orange-200',
  medium: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  low: 'bg-blue-100 text-blue-700 border-blue-200',
};

function extractShellCommand(description: string): string | null {
  const match = description.match(/`([^`]+)`/);
  return match ? match[1] : null;
}

function CopyBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success('Copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy. Please try again.');
    }
  }

  return (
    <pre
      className="mt-2 flex items-center justify-between rounded bg-muted px-3 py-2 text-xs font-mono cursor-pointer hover:bg-muted/80 transition-colors duration-150"
      onClick={handleCopy}
    >
      <span>{code}</span>
      {copied ? (
        <Check className="h-3.5 w-3.5 shrink-0 ml-2 text-green-600" />
      ) : (
        <Copy className="h-3.5 w-3.5 shrink-0 ml-2 opacity-60" />
      )}
    </pre>
  );
}

export default function RecommendationsContent() {
  const { data, loading, error, dismiss, refetch } = useDevRecommendations();

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-28 w-full" />)}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 text-sm text-red-500">
        <AlertCircle className="h-4 w-4 shrink-0" />
        Failed to load recommendations.
        <button onClick={refetch} className="underline cursor-pointer hover:text-red-600">Retry</button>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p className="text-sm">No active recommendations. You're on track!</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {data.map((rec) => (
        <RecommendationCard key={rec.id} rec={rec} onDismiss={() => dismiss(rec.id)} />
      ))}
    </div>
  );
}

function RecommendationCard({
  rec,
  onDismiss,
}: {
  rec: DevRecommendationResponse;
  onDismiss: () => void;
}) {
  const navigate = useNavigate();
  const severityClass = SEVERITY_COLORS[rec.severity] || SEVERITY_COLORS.low;

  const shellCommand =
    rec.rule_category === 'billing_account' ? extractShellCommand(rec.description) : null;

  const evidenceCount = (() => {
    for (const key of ['sessions_affected', 'bust_count', 'occurrences', 'session_count']) {
      const val = rec.evidence[key];
      if (typeof val === 'number' && val > 0) return val;
    }
    return null;
  })();

  return (
    <Card className="relative">
      <CardHeader className="pb-2 pr-10">
        <div className="flex items-start gap-2 flex-wrap">
          <Badge className={`text-xs border ${severityClass}`} variant="outline">
            {rec.severity}
          </Badge>
          <Badge variant="outline" className="text-xs">
            {rec.rule_code}
          </Badge>
          <Badge variant="secondary" className="text-xs capitalize">
            {rec.tool_name.replace('_', ' ')}
          </Badge>
        </div>
        <CardTitle className="text-sm mt-1">{rec.title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-sm text-muted-foreground">{rec.description}</p>

        {shellCommand && <CopyBlock code={shellCommand} />}

        <div className="flex flex-wrap items-center gap-3">
          {rec.estimated_savings_label && (
            <p className="text-xs text-green-600 flex items-center gap-1">
              <DollarSign className="h-3 w-3" />
              Potential savings: {rec.estimated_savings_label}
            </p>
          )}
          {evidenceCount !== null && (
            <span className="text-xs text-muted-foreground">
              Detected in {evidenceCount} sessions this week
            </span>
          )}
        </div>

        {rec.session_id && (
          <Button
            variant="ghost"
            size="sm"
            className="px-0 h-auto text-xs"
            onClick={() => navigate(`/developer/sessions?id=${rec.session_id}`)}
          >
            <ArrowRight className="h-3.5 w-3.5 mr-1" />
            View session
          </Button>
        )}
      </CardContent>
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-3 right-3 h-6 w-6 text-muted-foreground hover:text-foreground"
        onClick={onDismiss}
        title="Dismiss"
      >
        <X className="h-3.5 w-3.5" />
      </Button>
    </Card>
  );
}
