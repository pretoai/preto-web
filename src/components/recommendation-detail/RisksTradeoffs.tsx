import { useState } from 'react';
import { AlertCircle, Check, Clock, FlaskConical, ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { RecommendationType } from '@/types/types';

interface RiskContent {
  quality_impact: string;
  ux_impact: string;
  rollback_plan: string;
  ab_test_recommended: boolean;
}

const RISK_CONTENT: Partial<Record<RecommendationType, RiskContent>> = {
  model_downgrade: {
    quality_impact: 'Response quality may decrease for complex reasoning tasks. GPT-3.5 / smaller models handle simple tasks well but can struggle with nuanced instructions.',
    ux_impact: 'End users may notice slightly shorter or less detailed responses. Latency may decrease slightly with a smaller model.',
    rollback_plan: 'Revert the model parameter in your SDK config or routing logic. No data migration needed — instant rollback.',
    ab_test_recommended: true,
  },
  duplicate_caching: {
    quality_impact: 'Cached responses may become stale if your prompts are time-sensitive. Add time-based TTL and a cache invalidation strategy.',
    ux_impact: 'Response latency improves significantly for cache hits. First-request latency is unchanged.',
    rollback_plan: 'Set cache TTL to 0 or disable the caching middleware. Instant rollback with no data loss.',
    ab_test_recommended: false,
  },
  semantic_caching: {
    quality_impact: 'Semantically similar but not identical prompts may receive slightly mismatched cached responses. Monitor user feedback closely.',
    ux_impact: 'Users asking similar questions will see faster responses. Quality depends on similarity threshold.',
    rollback_plan: 'Disable the semantic cache layer. Return to direct LLM calls with no data changes required.',
    ab_test_recommended: true,
  },
  rate_limit_waste: {
    quality_impact: 'No quality impact — request queuing and backoff only affect timing, not response content.',
    ux_impact: 'Users may experience slightly increased latency during high-traffic periods as requests queue. Overall reliability improves.',
    rollback_plan: 'Remove the request queuing / semaphore logic. Rate limit errors will return as before.',
    ab_test_recommended: false,
  },
  retry_storm: {
    quality_impact: 'No quality impact. Reducing concurrent requests improves overall reliability.',
    ux_impact: 'Users may see slightly higher latency if concurrency is reduced. 429 error rates will drop significantly.',
    rollback_plan: 'Remove concurrency limits and backoff logic. System returns to previous retry behavior.',
    ab_test_recommended: false,
  },
  prompt_optimization: {
    quality_impact: 'Aggressively trimmed prompts may lose context that affects output quality. Review outputs carefully after reducing prompt length.',
    ux_impact: 'No direct user-facing impact if output quality is maintained. Faster responses due to fewer input tokens.',
    rollback_plan: 'Restore original prompt templates. No infrastructure changes needed.',
    ab_test_recommended: true,
  },
  context_window_waste: {
    quality_impact: 'Switching to a smaller-context model works well when your average utilization is low. Ensure the new model\'s context window is at least 2× your typical request size.',
    ux_impact: 'No user-facing change if the new model handles your use case. Monitor for context overflow errors.',
    rollback_plan: 'Switch back to the original model. No data migration needed.',
    ab_test_recommended: true,
  },
  token_waste: {
    quality_impact: 'Compressing verbose prompts reduces cost but may affect nuance in outputs. Test with representative samples before full rollout.',
    ux_impact: 'Response quality depends on how aggressively prompts are trimmed. Monitor output quality metrics.',
    rollback_plan: 'Restore original prompt templates. No infrastructure changes needed.',
    ab_test_recommended: true,
  },
  cheaper_embeddings: {
    quality_impact: 'text-embedding-3-small performs well for most RAG, search, and classification tasks. Clustering and anomaly detection may see reduced precision.',
    ux_impact: 'Search relevance and similarity matching may change slightly. Monitor retrieval quality metrics.',
    rollback_plan: 'Switch the model parameter back to text-embedding-3-large. Re-embed any stored vectors.',
    ab_test_recommended: true,
  },
  off_peak_batch: {
    quality_impact: 'Batch API responses are identical to real-time responses — no quality difference.',
    ux_impact: 'Responses are asynchronous with up to 24-hour latency. Only suitable for non-interactive, automated workloads.',
    rollback_plan: 'Switch back to synchronous API calls. No data changes needed.',
    ab_test_recommended: false,
  },
  model_version_lag: {
    quality_impact: 'Newer model versions typically improve quality. Deprecated models may lose support entirely.',
    ux_impact: 'Response format and quality may change slightly between versions. Test critical prompts before full migration.',
    rollback_plan: 'Pin to the deprecated model version (if still available) while you complete testing.',
    ab_test_recommended: true,
  },
  streaming_waste: {
    quality_impact: 'No quality impact — disabling streaming only affects delivery mode, not model output.',
    ux_impact: 'Users will see the full response appear at once instead of token-by-token. For short outputs, this is often preferred.',
    rollback_plan: 'Re-enable streaming with stream: true. No other changes needed.',
    ab_test_recommended: false,
  },
  cross_provider_savings: {
    quality_impact: 'Model capabilities vary between providers even for equivalent model names. Test your specific use case thoroughly.',
    ux_impact: 'Latency and availability characteristics may differ by provider. Monitor p95 latency after switch.',
    rollback_plan: 'Switch the provider endpoint back to the original. Update API keys and base URLs.',
    ab_test_recommended: true,
  },
  prompt_template_dedup: {
    quality_impact: 'Consolidating similar templates may reduce subtle variations in prompts. Review output consistency across your use cases.',
    ux_impact: 'No direct user impact if template unification maintains semantic correctness.',
    rollback_plan: 'Restore individual template variants. No infrastructure changes needed.',
    ab_test_recommended: false,
  },
  embedding_dimension_reduction: {
    quality_impact: 'Lower-dimensional embeddings reduce cost but may decrease precision for high-fidelity similarity tasks.',
    ux_impact: 'Search and retrieval quality may change. Monitor recall metrics after switching.',
    rollback_plan: 'Switch back to the full-dimension model and re-embed affected vectors.',
    ab_test_recommended: true,
  },
  context_stuffing: {
    quality_impact: 'Reducing RAG top-k or summarizing context may remove relevant information. Monitor answer quality carefully.',
    ux_impact: 'Responses may become less comprehensive if context is aggressively trimmed.',
    rollback_plan: 'Restore original RAG top-k settings or context assembly logic.',
    ab_test_recommended: true,
  },
  tts_model_downgrade: {
    quality_impact: 'Lower-tier TTS models may have less natural prosody. Audio quality difference is most noticeable on complex sentences.',
    ux_impact: 'Users may notice a subtle change in voice naturalness. Test with your target content type.',
    rollback_plan: 'Switch the TTS model parameter back to the original. No data changes needed.',
    ab_test_recommended: true,
  },
  tts_duplicate: {
    quality_impact: 'No quality impact — cached audio is identical to re-generated audio for the same text.',
    ux_impact: 'Audio playback latency improves significantly for cached texts.',
    rollback_plan: 'Disable audio caching. Each request will generate fresh audio as before.',
    ab_test_recommended: false,
  },
  agent_run_anomaly: {
    quality_impact: 'Adding stop conditions or cost caps may terminate agent runs early. Review task completion rates after implementation.',
    ux_impact: 'Users may receive incomplete results if agents hit cost caps. Balance limits with task requirements.',
    rollback_plan: 'Remove cost caps and stop conditions. Monitor agent run costs closely.',
    ab_test_recommended: true,
  },
};

const DEFAULT_RISK: RiskContent = {
  quality_impact: 'Review your implementation to ensure output quality meets expectations before full rollout.',
  ux_impact: 'Monitor user feedback after rollout for any unexpected changes.',
  rollback_plan: 'Revert the configuration or code change. Contact support if you need assistance.',
  ab_test_recommended: false,
};

const RISK_LEVEL_COLORS: Record<string, string> = {
  low: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-400',
  medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-400',
  high: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-400',
};

interface RisksTradeoffsProps {
  rec_type: RecommendationType;
  risk_level: string;
}

export default function RisksTradeoffs({ rec_type, risk_level }: RisksTradeoffsProps) {
  const content = RISK_CONTENT[rec_type] || DEFAULT_RISK;
  const [open, setOpen] = useState(false);

  return (
    <Card className="border-border">
      <CardHeader className="pb-3">
        <button
          className="flex items-center justify-between w-full text-left"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          <div className="flex items-center gap-3">
            <CardTitle className="text-base">Risks & Tradeoffs</CardTitle>
            <Badge className={RISK_LEVEL_COLORS[risk_level] || RISK_LEVEL_COLORS.low}>
              {risk_level} risk
            </Badge>
          </div>
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 flex-shrink-0" tabIndex={-1} asChild>
            <span>{open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}</span>
          </Button>
        </button>
      </CardHeader>
      {open && (
        <CardContent className="space-y-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-foreground mb-0.5">Quality Impact</p>
              <p className="text-sm text-muted-foreground">{content.quality_impact}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Check className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-foreground mb-0.5">User Experience</p>
              <p className="text-sm text-muted-foreground">{content.ux_impact}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-foreground mb-0.5">Rollback Plan</p>
              <p className="text-sm text-muted-foreground">{content.rollback_plan}</p>
            </div>
          </div>

          {content.ab_test_recommended && (
            <div className="mt-2 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 flex items-start gap-3">
              <FlaskConical className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-blue-800 dark:text-blue-300">
                <strong>A/B test recommended.</strong> Route 10% of traffic through the new implementation for 3–7 days before full rollout.
              </p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}
