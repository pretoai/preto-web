// TypeScript interfaces for the Request Trace View API response.

export interface TraceStage {
  name: string;
  display_name: string;
  status: 'completed' | 'skipped' | 'error';
  started_at_ms: number;
  completed_at_ms: number;
  duration_ms: number;
  details: Record<string, unknown>;
}

export interface TracePipeline {
  stages: TraceStage[];
}

export interface TraceSummary {
  provider: string | null;
  model: string | null;
  status: 'success' | 'error';
  cost_usd: number;
  input_tokens: number;
  output_tokens: number;
  pii_detected: boolean;
  pii_entities_count: number;
  pii_entities_masked: number;
  feature_tag: string | null;
  document_type: string | null;
  environment: string | null;
}

export interface TraceLatencyBreakdown {
  auth_ms: number;
  pii_masking_ms: number;
  provider_ms: number;
  response_forwarding_ms: number;
  total_ms: number;
  preto_overhead_ms: number;
  preto_overhead_pct: number;
}

export interface TraceResponse {
  request_id: string;
  timestamp: string;
  total_latency_ms: number;
  pipeline: TracePipeline;
  summary: TraceSummary;
  latency_breakdown: TraceLatencyBreakdown;
}

// Per-stage detail types (typed subsets of TraceStage.details)

export interface PIIEntity {
  type: string;
  action: 'mask' | 'detect_only' | 'ignore';
  strategy: string | null;
  confidence: number;
  masked_value: string | null;
  rule_level: 'workspace' | 'document_type' | 'feature_tag';
}

export interface PIIMaskingDetails {
  mode: 'observe' | 'enforce';
  document_type: string | null;
  entities_detected: number;
  entities_masked: number;
  entities: PIIEntity[];
  prompt_masked: string | null;
  prompt_original: string | null;
  ocr_performed: boolean;
}
