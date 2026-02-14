import { useState, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Copy, X } from 'lucide-react';
import { getRequest } from '@/services/api';
import { useToast } from '@/hooks/use-toast';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorMessage from '@/components/common/ErrorMessage';
import type { Request } from '@/types';

interface RequestDetailSlideOverProps {
  requestId: string | null;
  open: boolean;
  onClose: () => void;
  onFilterByTag?: (tagType: string, value: string) => void;
}

export default function RequestDetailSlideOver({
  requestId,
  open,
  onClose,
  onFilterByTag,
}: RequestDetailSlideOverProps) {
  const [request, setRequest] = useState<Request | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [showHeaders, setShowHeaders] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open && requestId) {
      fetchRequest();
    }
  }, [requestId, open]);

  const fetchRequest = async () => {
    if (!requestId) return;

    try {
      setLoading(true);
      setError(null);
      const data = await getRequest(requestId);
      setRequest(data);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied',
      description: 'Request ID copied to clipboard',
    });
  };

  const handleTagClick = (tagType: string, value: string) => {
    if (onFilterByTag) {
      onFilterByTag(tagType, value);
      onClose();
    }
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const getStatusColor = (status: number) => {
    if (status >= 200 && status < 300) return 'bg-green-100 text-green-800';
    if (status >= 400 && status < 500) return 'bg-yellow-100 text-yellow-800';
    if (status >= 500) return 'bg-red-100 text-red-800';
    return 'bg-gray-100 text-gray-800';
  };

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
        {loading && (
          <div className="flex items-center justify-center h-full">
            <LoadingSpinner size="lg" />
          </div>
        )}

        {error && !loading && (
          <ErrorMessage
            message={error.message || 'Failed to load request details'}
            onRetry={fetchRequest}
          />
        )}

        {request && !loading && !error && (
          <>
            <SheetHeader className="border-b pb-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <SheetTitle>Request Details</SheetTitle>
                  <div className="flex items-center gap-2 mt-2">
                    <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                      {request.id}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(request.id)}
                      className="h-6 px-2"
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </div>
            </SheetHeader>

            <div className="space-y-6 py-6">
              {/* Metadata Grid */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Metadata</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-500">Timestamp</p>
                    <p className="text-sm text-gray-900 mt-1">
                      {formatTimestamp(request.timestamp)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Status</p>
                    <Badge className={`mt-1 ${getStatusColor(request.status)}`}>
                      {request.status}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Model</p>
                    <p className="text-sm text-gray-900 mt-1">{request.model}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Cost</p>
                    <p className="text-sm font-semibold text-gray-900 mt-1">
                      ${request.cost.toFixed(4)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Input Tokens</p>
                    <p className="text-sm text-gray-900 mt-1">
                      {request.input_tokens.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Output Tokens</p>
                    <p className="text-sm text-gray-900 mt-1">
                      {request.output_tokens.toLocaleString()}
                    </p>
                  </div>
                  {request.latency && (
                    <div>
                      <p className="text-xs text-gray-500">Latency</p>
                      <p className="text-sm text-gray-900 mt-1">{request.latency}ms</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Tags */}
              {(request.feature || request.user_id || request.environment) && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 mb-3">Tags</h3>
                  <div className="flex flex-wrap gap-2">
                    {request.feature && (
                      <Badge
                        variant="outline"
                        className="cursor-pointer hover:bg-gray-100"
                        onClick={() => handleTagClick('feature', request.feature!)}
                      >
                        Feature: {request.feature}
                      </Badge>
                    )}
                    {request.user_id && (
                      <Badge
                        variant="outline"
                        className="cursor-pointer hover:bg-gray-100"
                        onClick={() => handleTagClick('user_id', request.user_id!)}
                      >
                        User: {request.user_id}
                      </Badge>
                    )}
                    {request.environment && (
                      <Badge
                        variant="outline"
                        className="cursor-pointer hover:bg-gray-100"
                        onClick={() => handleTagClick('environment', request.environment!)}
                      >
                        Env: {request.environment}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Click a tag to filter the logs table
                  </p>
                </div>
              )}

              {/* Prompt (if available) */}
              {request.prompt && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 mb-3">Prompt</h3>
                  <div className="bg-gray-50 rounded-lg p-4 max-h-64 overflow-y-auto">
                    <pre className="text-xs text-gray-700 whitespace-pre-wrap font-mono">
                      {request.prompt}
                    </pre>
                  </div>
                </div>
              )}

              {/* Completion (if available) */}
              {request.completion && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 mb-3">Completion</h3>
                  <div className="bg-gray-50 rounded-lg p-4 max-h-64 overflow-y-auto">
                    <pre className="text-xs text-gray-700 whitespace-pre-wrap font-mono">
                      {request.completion}
                    </pre>
                  </div>
                </div>
              )}

              {/* Raw Headers Toggle */}
              <div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowHeaders(!showHeaders)}
                  className="w-full"
                >
                  {showHeaders ? 'Hide' : 'Show'} Raw Headers
                </Button>
                {showHeaders && (
                  <div className="mt-3 bg-gray-50 rounded-lg p-4 max-h-64 overflow-y-auto">
                    <pre className="text-xs text-gray-700 whitespace-pre-wrap font-mono">
                      {JSON.stringify(
                        {
                          request_headers: {},
                          response_headers: {},
                        },
                        null,
                        2
                      )}
                    </pre>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="border-t pt-4 flex justify-between">
              <Button
                variant="outline"
                onClick={() => copyToClipboard(request.id)}
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy Request ID
              </Button>
              <Button onClick={onClose}>Close</Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
