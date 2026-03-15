import { Button } from '@/components/ui/button';
import { Wrench, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface FinishSetupBannerProps {
  onDismiss: () => void;
}

export default function FinishSetupBanner({ onDismiss }: FinishSetupBannerProps) {
  const navigate = useNavigate();

  return (
    <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <Wrench className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        <p className="text-sm text-foreground">
          Finish setting up Preto to start tracking costs.
        </p>
      </div>
      <div className="flex items-center space-x-2">
        <Button
          size="sm"
          onClick={() => navigate('/onboarding/connect')}
          className="bg-brand-primary hover:bg-brand-primary-hover"
        >
          Complete Setup →
        </Button>
        <Button size="sm" variant="ghost" onClick={onDismiss}>
          <X className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
