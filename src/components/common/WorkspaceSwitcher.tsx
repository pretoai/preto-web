import { useState, useEffect } from 'react';
import { usePostHog } from 'posthog-js/react';
import { useAuth } from '@/contexts/AuthContext';
import { Events } from '@/lib/analytics/events';
import { useNavigate } from 'react-router-dom';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Building2, Check, ChevronsUpDown, Plus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Workspace } from '@/types';
import { getWorkspaces } from '@/services/api';
import LoadingSpinner from './LoadingSpinner';

// Map plan tier to display name
const getPlanDisplayName = (workspace: Workspace): string => {
  switch (workspace.plan) {
    case 'pro': return 'Pro Plan';
    case 'business': return 'Business Plan';
    case 'scale': return 'Scale Plan';
    default: return 'Free Plan';
  }
};

export default function WorkspaceSwitcher() {
  const { workspace, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const ph = usePostHog();
  const [open, setOpen] = useState(false);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      fetchWorkspaces();
    }
  }, [open]);

  const fetchWorkspaces = async () => {
    try {
      setLoading(true);
      const data = await getWorkspaces();
      setWorkspaces(data);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load workspaces',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchWorkspace = async (newWorkspace: Workspace) => {
    if (newWorkspace.id === workspace?.id) {
      setOpen(false);
      return;
    }

    try {
      // Update workspace ID in localStorage
      localStorage.setItem('preto_current_workspace_id', newWorkspace.id);
      ph?.capture(Events.WORKSPACE_SWITCHED, { workspace_id: newWorkspace.id, workspace_name: newWorkspace.name });

      // Refresh the profile to update context
      await refreshProfile();

      // Close popover
      setOpen(false);

      toast({
        title: 'Workspace switched',
        description: `Switched to ${newWorkspace.name}`,
      });

      // Refresh current page to load new workspace data
      window.location.reload();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to switch workspace',
        variant: 'destructive',
      });
    }
  };

  const handleCreateWorkspace = () => {
    setOpen(false);
    navigate('/settings/workspaces/new');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="w-full flex items-center justify-between px-3 py-2 rounded-md hover:bg-gray-50 transition-colors border border-gray-200">
          <div className="flex items-center space-x-2 min-w-0">
            <div className="w-8 h-8 rounded bg-brand-primary flex items-center justify-center flex-shrink-0">
              <Building2 className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1 text-left min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {workspace?.name || 'My Workspace'}
              </p>
              <Badge variant="secondary" className="text-xs capitalize bg-gray-100 text-gray-600 hover:bg-gray-100">
                {workspace ? getPlanDisplayName(workspace) : 'Free Plan'}
              </Badge>
            </div>
          </div>
          <ChevronsUpDown className="w-4 h-4 text-gray-400 flex-shrink-0 ml-2" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start" side="top">
        <div className="p-2">
          <p className="text-xs font-medium text-gray-500 px-2 py-1.5">WORKSPACES</p>

          {loading ? (
            <div className="py-8">
              <LoadingSpinner />
            </div>
          ) : workspaces.length > 0 ? (
            <div className="space-y-1">
              {workspaces.map((ws) => {
                const isCurrentWorkspace = ws.id === workspace?.id;
                return (
                  <button
                    key={ws.id}
                    onClick={() => handleSwitchWorkspace(ws)}
                    className={`w-full flex items-center space-x-2 px-2 py-2 rounded-md transition-colors ${
                      isCurrentWorkspace
                        ? 'bg-brand-primary-light text-brand-primary'
                        : 'hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded flex items-center justify-center flex-shrink-0 ${
                      isCurrentWorkspace ? 'bg-brand-primary' : 'bg-gray-200'
                    }`}>
                      <Building2 className={`w-4 h-4 ${
                        isCurrentWorkspace ? 'text-white' : 'text-gray-600'
                      }`} />
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-sm font-medium truncate">{ws.name}</p>
                      <p className="text-xs text-gray-500">{getPlanDisplayName(ws)}</p>
                    </div>
                    {isCurrentWorkspace && (
                      <Check className="w-4 h-4 flex-shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-sm text-gray-500">
              No workspaces found
            </div>
          )}
        </div>

        <Separator />

        <div className="p-2">
          <Button
            variant="ghost"
            className="w-full justify-start text-sm"
            onClick={handleCreateWorkspace}
          >
            <Plus className="w-4 h-4 mr-2" />
            Create New Workspace
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
