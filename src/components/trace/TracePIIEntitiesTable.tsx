import { Badge } from '@/components/ui/badge';
import type { PIIEntity } from '@/types/trace';

interface Props {
  entities: PIIEntity[];
}

const ACTION_COLORS: Record<string, string> = {
  mask: 'border-red-400 text-red-700 dark:text-red-300',
  detect_only: 'border-blue-400 text-blue-700 dark:text-blue-300',
  ignore: 'border-gray-400 text-gray-600 dark:text-gray-400',
};

const RULE_LEVEL_COLORS: Record<string, string> = {
  workspace: 'border-purple-400 text-purple-700 dark:text-purple-300',
  document_type: 'border-orange-400 text-orange-700 dark:text-orange-300',
  feature_tag: 'border-blue-400 text-blue-700 dark:text-blue-300',
};

export default function TracePIIEntitiesTable({ entities }: Props) {
  if (entities.length === 0) {
    return <p className="text-sm text-muted-foreground">No entity details available.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b text-muted-foreground">
            <th className="text-left py-1.5 pr-3 font-medium">Entity</th>
            <th className="text-left py-1.5 pr-3 font-medium">Action</th>
            <th className="text-left py-1.5 pr-3 font-medium">Strategy</th>
            <th className="text-left py-1.5 pr-3 font-medium">Confidence</th>
            <th className="text-left py-1.5 pr-3 font-medium">Rule level</th>
            <th className="text-left py-1.5 font-medium">Masked as</th>
          </tr>
        </thead>
        <tbody>
          {entities.map((entity, idx) => (
            <tr key={idx} className="border-b border-border/50 last:border-0">
              <td className="py-1.5 pr-3 font-mono font-medium">{entity.type}</td>
              <td className="py-1.5 pr-3">
                <Badge variant="outline" className={`text-[10px] ${ACTION_COLORS[entity.action] ?? ''}`}>
                  {entity.action}
                </Badge>
              </td>
              <td className="py-1.5 pr-3 text-muted-foreground">{entity.strategy ?? '—'}</td>
              <td className="py-1.5 pr-3">{Math.round(entity.confidence * 100)}%</td>
              <td className="py-1.5 pr-3">
                <Badge variant="outline" className={`text-[10px] ${RULE_LEVEL_COLORS[entity.rule_level] ?? ''}`}>
                  {entity.rule_level}
                </Badge>
              </td>
              <td className="py-1.5 font-mono text-muted-foreground">{entity.masked_value ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
