interface Props {
  headers: Record<string, string>;
}

const REDACTED_VALUES = ['[REDACTED]'];

export default function TraceHeadersView({ headers }: Props) {
  const entries = Object.entries(headers);
  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">No headers captured.</p>;
  }

  return (
    <div className="text-xs font-mono space-y-1">
      {entries.map(([key, value]) => {
        const isRedacted = REDACTED_VALUES.includes(value);
        return (
          <div key={key} className="flex gap-2 min-w-0">
            <span className="text-blue-400 shrink-0">{key}:</span>
            <span className={isRedacted ? 'text-muted-foreground italic' : 'text-green-300 break-all'}>
              {value}
            </span>
          </div>
        );
      })}
    </div>
  );
}
