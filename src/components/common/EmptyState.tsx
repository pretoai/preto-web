import { Button } from '@/components/ui/button';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={className}>
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center px-4">
        {Icon && (
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
            <Icon className="w-8 h-8 text-gray-400" />
          </div>
        )}
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
        <p className="text-sm text-gray-600 max-w-md mb-6">{description}</p>
        {action && (
          <Button onClick={action.onClick} className="bg-brand-primary hover:bg-brand-primary-hover">
            {action.label}
          </Button>
        )}
      </div>
    </div>
  );
}
