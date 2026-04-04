import { useState, useEffect } from 'react';
import { Check, Clock, X, Loader2, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface StickyActionBarProps {
  status: string;
  canAct: boolean;
  actionLoading: boolean;
  onImplemented: () => void;
  onSnooze: (days: number) => void;
  onDismiss: () => void;
}

const SNOOZE_OPTIONS = [
  { label: '7 days', days: 7 },
  { label: '14 days', days: 14 },
  { label: '30 days', days: 30 },
];

export default function StickyActionBar({
  status,
  canAct,
  actionLoading,
  onImplemented,
  onSnooze,
  onDismiss,
}: StickyActionBarProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem('preto_sidebar_collapsed') === 'true'
  );

  useEffect(() => {
    const onStorage = () =>
      setSidebarCollapsed(localStorage.getItem('preto_sidebar_collapsed') === 'true');
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  if (status !== 'active') return null;

  const leftOffset = sidebarCollapsed ? 'lg:left-16' : 'lg:left-64';

  return (
    <div className={`fixed bottom-0 left-0 right-0 ${leftOffset} z-50 bg-background border-t border-border shadow-lg`}>
      <div className="max-w-screen-xl mx-auto px-6 h-16 flex items-center justify-end gap-3">
        <TooltipProvider>
          {/* Mark as Implemented */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={onImplemented}
                disabled={!canAct || actionLoading}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                {actionLoading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Check className="w-4 h-4 mr-2" />
                )}
                Mark as Implemented
              </Button>
            </TooltipTrigger>
            {!canAct && (
              <TooltipContent>Only workspace admins can perform this action.</TooltipContent>
            )}
          </Tooltip>

          {/* Snooze dropdown */}
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" disabled={!canAct || actionLoading}>
                      <Clock className="w-4 h-4 mr-2" />
                      Snooze
                      <ChevronDown className="w-3.5 h-3.5 ml-1" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {SNOOZE_OPTIONS.map(({ label, days }) => (
                      <DropdownMenuItem key={days} onClick={() => onSnooze(days)}>
                        Snooze for {label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </span>
            </TooltipTrigger>
            {!canAct && (
              <TooltipContent>Only workspace admins can perform this action.</TooltipContent>
            )}
          </Tooltip>

          {/* Dismiss */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                onClick={onDismiss}
                disabled={!canAct || actionLoading}
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="w-4 h-4 mr-2" />
                Dismiss
              </Button>
            </TooltipTrigger>
            {!canAct && (
              <TooltipContent>Only workspace admins can perform this action.</TooltipContent>
            )}
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
}
