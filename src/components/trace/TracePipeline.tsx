import { CheckCircle2, XCircle, Minus, Shield, Lock, Zap, ArrowRight } from 'lucide-react';
import type { TraceStage } from '@/types/trace';

interface Props {
  stages: TraceStage[];
  selectedStage: string;
  onSelectStage: (name: string) => void;
}

const STAGE_ICONS: Record<string, React.ReactNode> = {
  request_received: <Zap size={16} />,
  auth_and_guardrails: <Lock size={16} />,
  pii_masking: <Shield size={16} />,
  provider_request: <ArrowRight size={16} />,
  response_returned: <CheckCircle2 size={16} />,
};

function StatusIcon({ status }: { status: TraceStage['status'] }) {
  if (status === 'completed') return <CheckCircle2 size={10} className="text-success" />;
  if (status === 'error') return <XCircle size={10} className="text-destructive" />;
  return <Minus size={10} className="text-muted-foreground" />;
}

export default function TracePipeline({ stages, selectedStage, onSelectStage }: Props) {
  return (
    <div className="flex items-start gap-0 overflow-x-auto pb-2">
      {stages.map((stage, idx) => {
        const isSelected = stage.name === selectedStage;
        const isSkipped = stage.status === 'skipped';

        return (
          <div key={stage.name} className="flex items-start">
            {/* Node */}
            <button
              onClick={() => onSelectStage(stage.name)}
              className={`flex flex-col items-center gap-1.5 min-w-[80px] px-2 py-2 rounded-lg transition-colors text-center
                ${isSelected
                  ? 'bg-primary/10 border border-primary'
                  : 'hover:bg-muted border border-transparent'
                }
                ${isSkipped ? 'opacity-40' : ''}
              `}
            >
              {/* Circle icon */}
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 relative
                  ${isSelected
                    ? 'border-primary bg-primary text-primary-foreground'
                    : stage.status === 'error'
                    ? 'border-destructive bg-destructive/10 text-destructive'
                    : isSkipped
                    ? 'border-dashed border-muted-foreground bg-muted text-muted-foreground'
                    : 'border-border bg-muted text-foreground'
                  }
                `}
              >
                {STAGE_ICONS[stage.name] ?? <Zap size={16} />}
                {/* Status badge */}
                <span className="absolute -top-0.5 -right-0.5 bg-background rounded-full">
                  <StatusIcon status={stage.status} />
                </span>
              </div>

              <span className="text-[11px] leading-tight font-medium text-center">
                {stage.display_name}
              </span>
              {stage.duration_ms > 0 && (
                <span className="text-[10px] text-muted-foreground">
                  {stage.duration_ms < 1 ? '<1ms' : `${stage.duration_ms.toFixed(0)}ms`}
                </span>
              )}
            </button>

            {/* Connector line */}
            {idx < stages.length - 1 && (
              <div className="flex items-center mt-5 shrink-0">
                <div className="w-6 h-px bg-border" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
