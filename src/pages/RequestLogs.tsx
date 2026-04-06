import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { usePostHog } from 'posthog-js/react';
import AppLayout from '@/components/layouts/AppLayout';
import { Events } from '@/lib/analytics/events';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Download, Search, Filter, AlertTriangle, ArrowRight, X, ChevronDown, CheckCircle2, XCircle, Clock, AlertCircle, Shield, ExternalLink } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Link } from 'react-router-dom';
import { useLogs } from '@/hooks/useLogs';
import { exportLogsCSV, getLogFilterOptions } from '@/services/api';
import { useToast } from '@/hooks/use-toast';
import { useDebounce } from '@/hooks/use-debounce';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorMessage from '@/components/common/ErrorMessage';
import EmptyState from '@/components/common/EmptyState';
import RequestDetailSlideOver from '@/components/RequestDetailSlideOver';
import { LongContextBadge } from '@/components/badges/LongContextBadge';

export default function RequestLogs() {
  const [searchParams] = useSearchParams();
  const isMobile = useMediaQuery('(max-width: 768px)');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 500);
  const [modelFilter, setModelFilter] = useState('all');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [page, setPage] = useState(0);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState({
    costMin: '',
    costMax: '',
    feature: searchParams.get('feature') || '',
    userId: '',
    environment: '',
    status: '',
    pricingTier: 'all',
  });
  const [selectedRequest, setSelectedRequest] = useState<import('@/types').Request | null>(null);
  const [showSlideOver, setShowSlideOver] = useState(false);
  const [showExportWarning, setShowExportWarning] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const { toast } = useToast();
  const ph = usePostHog();
  const pageSize = 50;

  // Fetch all distinct models seen in this workspace's logs (once, not date-scoped)
  useEffect(() => {
    getLogFilterOptions()
      .then(({ models }) => setAvailableModels(models))
      .catch(() => {
        // Fallback: derive models from currently loaded requests
      });
  }, []);

  // Calculate date range
  const getDateRange = () => {
    const endDate = new Date();
    const startDate = new Date();

    switch (dateRange) {
      case '7d':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(startDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(startDate.getDate() - 90);
        break;
    }

    return {
      start_date: startDate.toISOString().split('T')[0],
      end_date: endDate.toISOString().split('T')[0],
    };
  };

  // Build filter params
  const { start_date, end_date } = getDateRange();
  const filterParams = {
    offset: page * pageSize,
    limit: pageSize,
    model: modelFilter !== 'all' ? modelFilter : undefined,
    feature: advancedFilters.feature || undefined,
    user_id: advancedFilters.userId || undefined,
    environment: advancedFilters.environment && advancedFilters.environment !== 'all' ? advancedFilters.environment : undefined,
    status_code: advancedFilters.status && advancedFilters.status !== 'all' ? Number(advancedFilters.status) : undefined,
    cost_min: advancedFilters.costMin ? Number(advancedFilters.costMin) : undefined,
    cost_max: advancedFilters.costMax ? Number(advancedFilters.costMax) : undefined,
    long_context_pricing_applied: advancedFilters.pricingTier === 'long_context' ? true : advancedFilters.pricingTier === 'standard' ? false : undefined,
    start_date,
    end_date,
    search: debouncedSearch || undefined,
  };

  // Fetch logs with filters
  const { data, loading, error, refresh } = useLogs(filterParams);
  const requests = data.items;

  const handleRowClick = (req: import('@/types').Request) => {
    ph?.capture(Events.LOGS_DETAIL_OPENED, { request_id: req.id });
    setSelectedRequest(req);
    setShowSlideOver(true);
  };

  const handleExportCSV = async () => {
    // Check if total count exceeds 10K
    if (data.total > 10000) {
      setShowExportWarning(true);
      return;
    }

    await performExport();
  };

  const performExport = async () => {
    ph?.capture(Events.LOGS_CSV_EXPORTED, { date_range: dateRange, total: data.total });
    try {
      setIsExporting(true);
      setShowExportWarning(false);

      // Call export API with current filters
      const csvBlob = await exportLogsCSV(filterParams);

      // Trigger download
      const url = window.URL.createObjectURL(csvBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `preto-logs-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast({
        title: 'Export successful',
        description: `Exported ${Math.min(data.total, 10000).toLocaleString()} logs to CSV`,
      });
    } catch (err) {
      toast({
        title: 'Export failed',
        description: err instanceof Error ? err.message : 'Failed to export logs',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  // Handle tag filter from slide-over
  const handleFilterByTag = (tagType: string, value: string) => {
    setShowSlideOver(false);

    switch (tagType) {
      case 'feature':
        setAdvancedFilters({ ...advancedFilters, feature: value });
        setShowMoreFilters(false);
        break;
      case 'user':
        setAdvancedFilters({ ...advancedFilters, userId: value });
        setShowMoreFilters(false);
        break;
      case 'environment':
        setAdvancedFilters({ ...advancedFilters, environment: value });
        setShowMoreFilters(false);
        break;
    }
  };

  // Track search
  useEffect(() => {
    if (debouncedSearch) {
      ph?.capture(Events.LOGS_SEARCH_PERFORMED, { query: debouncedSearch });
    }
  }, [debouncedSearch, ph]);

  // Reset page when filters change
  useEffect(() => {
    setPage(0);
  }, [modelFilter, debouncedSearch, dateRange, advancedFilters]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 4,
      maximumFractionDigits: 6,
    }).format(amount);
  };

  const formatShortTimestamp = (timestamp: string) => {
    const d = new Date(timestamp);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) +
      ', ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const formatLatency = (ms: number | undefined) => {
    if (ms == null) return null;
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const getStatusIcon = (status: number) => {
    if (status >= 200 && status < 300) return <CheckCircle2 className="w-3 h-3" />;
    if (status >= 400 && status < 500) return <AlertCircle className="w-3 h-3" />;
    if (status >= 500) return <XCircle className="w-3 h-3" />;
    return null;
  };

  // Derive unique models from current results as fallback
  const modelsFromData = [...new Set(requests.map(r => r.model))].filter(Boolean);
  const modelOptions = availableModels.length > 0 ? availableModels : modelsFromData;

  // Detect which optional columns have data in current result set
  const hasRoutingData = requests.some(r => r.model_routed && r.model_routed !== r.model);
  const hasContextData = requests.some(r => r.context_utilization_pct != null);
  const hasLatencyData = requests.some(r => r.latency != null);
  const hasThinkingData = requests.some(r => r.thinking_tokens != null && r.thinking_tokens > 0);

  // Active filter count for badge
  const activeFilterCount = [
    advancedFilters.costMin,
    advancedFilters.costMax,
    advancedFilters.feature,
    advancedFilters.userId,
    advancedFilters.environment && advancedFilters.environment !== 'all' ? advancedFilters.environment : '',
    advancedFilters.status && advancedFilters.status !== 'all' ? advancedFilters.status : '',
    advancedFilters.pricingTier && advancedFilters.pricingTier !== 'all' ? advancedFilters.pricingTier : '',
  ].filter(Boolean).length;

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Request Logs</h1>
            <p className="text-muted-foreground mt-1">Detailed history of all API requests</p>
          </div>
          <div className="flex items-center space-x-2">
            <Select value={dateRange} onValueChange={(v) => setDateRange(v as typeof dateRange)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={handleExportCSV}
              disabled={isExporting || loading || requests.length === 0}
            >
              <Download className="w-4 h-4 mr-2" />
              {isExporting ? 'Exporting...' : 'Export CSV'}
            </Button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="space-y-3">
          <div className="flex flex-wrap gap-3">
            <div className="flex-1 min-w-[200px] relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by prompt content, request ID, user ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={modelFilter} onValueChange={setModelFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Model" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Models</SelectItem>
                {modelOptions.map((model) => (
                  <SelectItem key={model} value={model}>
                    {model}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => setShowMoreFilters(true)} className="relative">
              <Filter className="w-4 h-4 mr-2" />
              More Filters
              {activeFilterCount > 0 && (
                <Badge className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs bg-brand-primary text-white">
                  {activeFilterCount}
                </Badge>
              )}
            </Button>
          </div>

          {/* Active filter pills */}
          {activeFilterCount > 0 || modelFilter !== 'all' ? (
            <div className="flex flex-wrap gap-2">
              {modelFilter !== 'all' && (
                <Badge variant="secondary" className="bg-muted text-foreground gap-1 pr-1">
                  Model: {modelFilter}
                  <button onClick={() => setModelFilter('all')} className="ml-1 hover:bg-foreground/10 rounded p-0.5">
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {(advancedFilters.costMin || advancedFilters.costMax) && (
                <Badge variant="secondary" className="bg-muted text-foreground gap-1 pr-1">
                  Cost: {advancedFilters.costMin ? `$${advancedFilters.costMin}` : '$0'} – {advancedFilters.costMax ? `$${advancedFilters.costMax}` : '...'}
                  <button onClick={() => setAdvancedFilters({ ...advancedFilters, costMin: '', costMax: '' })} className="ml-1 hover:bg-foreground/10 rounded p-0.5">
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {advancedFilters.feature && (
                <Badge variant="secondary" className="bg-muted text-foreground gap-1 pr-1">
                  Feature: {advancedFilters.feature}
                  <button onClick={() => setAdvancedFilters({ ...advancedFilters, feature: '' })} className="ml-1 hover:bg-foreground/10 rounded p-0.5">
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {advancedFilters.userId && (
                <Badge variant="secondary" className="bg-muted text-foreground gap-1 pr-1">
                  User: {advancedFilters.userId}
                  <button onClick={() => setAdvancedFilters({ ...advancedFilters, userId: '' })} className="ml-1 hover:bg-foreground/10 rounded p-0.5">
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {advancedFilters.environment && advancedFilters.environment !== 'all' && (
                <Badge variant="secondary" className="bg-muted text-foreground gap-1 pr-1">
                  Env: {advancedFilters.environment}
                  <button onClick={() => setAdvancedFilters({ ...advancedFilters, environment: '' })} className="ml-1 hover:bg-foreground/10 rounded p-0.5">
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {advancedFilters.status && advancedFilters.status !== 'all' && (
                <Badge variant="secondary" className="bg-muted text-foreground gap-1 pr-1">
                  Status: {advancedFilters.status === '200' ? 'Success' : advancedFilters.status === '400' ? 'Client Error' : 'Server Error'}
                  <button onClick={() => setAdvancedFilters({ ...advancedFilters, status: '' })} className="ml-1 hover:bg-foreground/10 rounded p-0.5">
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {advancedFilters.pricingTier && advancedFilters.pricingTier !== 'all' && (
                <Badge variant="secondary" className="bg-purple-100 text-purple-700 gap-1 pr-1">
                  Pricing: {advancedFilters.pricingTier === 'long_context' ? 'Long-Context' : 'Standard'}
                  <button onClick={() => setAdvancedFilters({ ...advancedFilters, pricingTier: 'all' })} className="ml-1 hover:bg-purple-200 rounded p-0.5">
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
            </div>
          ) : null}

          {/* Results summary */}
          {!loading && !error && requests.length > 0 && (
            <p className="text-sm text-muted-foreground">
              <span className="text-foreground font-medium">{data.total.toLocaleString()}</span> requests
              {' · '}{dateRange === '7d' ? 'last 7 days' : dateRange === '30d' ? 'last 30 days' : 'last 90 days'}
              {modelFilter !== 'all' && <> · filtered by <span className="text-foreground">{modelFilter}</span></>}
            </p>
          )}
        </div>

        {/* Logs Table */}
        <Card className="border-border">
          <CardContent className="pt-6">
            {loading ? (
              <div className="py-12">
                <LoadingSpinner />
              </div>
            ) : error ? (
              // Detect network errors (ClickHouse down, no response, etc.)
              (!error.message || error.message === 'Network Error' || error.message.includes('ERR_CONNECTION') || !navigator.onLine) ? (
                <div className="py-12">
                  <div className="text-center max-w-md mx-auto space-y-4">
                    <div className="w-14 h-14 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center mx-auto">
                      <AlertTriangle className="w-7 h-7 text-amber-600 dark:text-amber-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground">Log data is temporarily unavailable</h3>
                    <p className="text-sm text-muted-foreground">
                      Your proxy is still forwarding requests normally. Log data will appear once the connection is restored.
                    </p>
                    <div className="flex flex-col items-center gap-2">
                      <Button variant="outline" onClick={refresh}>
                        <Search className="w-4 h-4 mr-2" />
                        Retry
                      </Button>
                      <p className="text-xs text-muted-foreground">
                        If this persists, check your ClickHouse connection
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <ErrorMessage
                  message={error.message}
                  onRetry={refresh}
                />
              )
            ) : requests.length > 0 ? (
              <>
                {/* Mobile Card View */}
                {isMobile ? (
                  <div className="space-y-4">
                    {requests.map((req) => (
                      <Card
                        key={req.id}
                        className="cursor-pointer hover:shadow-md transition-shadow"
                        onClick={() => handleRowClick(req)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <span className="text-sm text-foreground truncate" title={req.model}>
                                {req.model}
                              </span>
                              <Badge
                                variant={req.status >= 200 && req.status < 300 ? 'default' : 'destructive'}
                                className={`shrink-0 gap-1 ${req.status >= 200 && req.status < 300 ? 'bg-success text-white' : 'bg-danger text-white'}`}
                              >
                                {getStatusIcon(req.status)}
                                {req.status}
                              </Badge>
                            </div>
                            {req.cost > 0 && (
                              <div className="flex items-center gap-1 ml-2 shrink-0">
                                {req.long_context_pricing_applied && <LongContextBadge />}
                                <span className="text-sm font-mono text-foreground font-semibold tabular-nums">
                                  {formatCurrency(req.cost)}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="text-xs text-muted-foreground mb-3">
                            {formatShortTimestamp(req.timestamp)}
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div>
                              <span className="text-muted-foreground">Input:</span>
                              <span className="ml-1 text-foreground">
                                {req.input_characters && req.input_characters > 0
                                  ? `${req.input_characters.toLocaleString()} chars`
                                  : req.input_tokens.toLocaleString()}
                              </span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Output:</span>
                              <span className="ml-1 text-foreground">{req.output_tokens.toLocaleString()}</span>
                            </div>
                            {req.latency != null && (
                              <div>
                                <span className="text-muted-foreground">Latency:</span>
                                <span className={`ml-1 ${req.latency > 5000 ? 'text-yellow-500' : 'text-foreground'}`}>
                                  {formatLatency(req.latency)}
                                </span>
                              </div>
                            )}
                            {req.context_utilization_pct != null && (
                              <div>
                                <span className="text-muted-foreground">Context:</span>
                                <span className={`ml-1 font-medium ${
                                  req.context_utilization_pct > 80 ? 'text-red-500'
                                  : req.context_utilization_pct > 50 ? 'text-yellow-500'
                                  : 'text-green-500'
                                }`}>
                                  {Math.round(req.context_utilization_pct)}%
                                </span>
                              </div>
                            )}
                          </div>

                          {(req.feature || (req.model_routed && req.model_routed !== req.model)) && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {req.feature && (
                                <Badge variant="secondary" className="bg-muted text-foreground">
                                  {req.feature}
                                </Badge>
                              )}
                              {req.model_routed && req.model_routed !== req.model && (
                                <Badge variant="outline" className="border-blue-500/50 text-blue-500 text-xs">
                                  <ArrowRight className="w-3 h-3 mr-1" />
                                  {req.model_routed}
                                </Badge>
                              )}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  /* Desktop Table View */
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Timestamp</TableHead>
                        <TableHead>Provider</TableHead>
                        <TableHead>Requested Model</TableHead>
                        {hasRoutingData && <TableHead>Routed Model</TableHead>}
                        <TableHead className="text-right">Input</TableHead>
                        <TableHead className="text-right">Output</TableHead>
                        <TableHead className="text-right">Cost</TableHead>
                        {hasThinkingData && <TableHead className="text-right">Thinking</TableHead>}
                        {hasLatencyData && <TableHead className="text-right">Latency</TableHead>}
                        {hasContextData && <TableHead className="text-right">Context %</TableHead>}
                        <TableHead>Feature</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {requests.map((req) => (
                        <TableRow
                          key={req.id}
                          className="cursor-pointer hover:bg-accent/5 transition-colors"
                          onClick={() => handleRowClick(req)}
                        >
                          <TableCell className="text-sm text-foreground whitespace-nowrap">
                            {formatShortTimestamp(req.timestamp)}
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="bg-muted text-foreground text-xs capitalize">
                              {req.provider || '—'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className="text-sm text-foreground truncate block max-w-[200px]">
                                    {req.model}
                                  </span>
                                </TooltipTrigger>
                                {req.model.length > 25 && (
                                  <TooltipContent>
                                    <p>{req.model}</p>
                                  </TooltipContent>
                                )}
                              </Tooltip>
                            </TooltipProvider>
                          </TableCell>
                          {hasRoutingData && (
                            <TableCell>
                              {req.model_routed && req.model_routed !== req.model ? (
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Badge variant="outline" className="border-blue-500/50 text-blue-500 text-xs truncate max-w-[160px]">
                                        <ArrowRight className="w-3 h-3 mr-1 flex-shrink-0" />
                                        {req.model_routed}
                                      </Badge>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>Routed to: {req.model_routed}</p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              ) : (
                                <span className="text-muted-foreground text-sm">—</span>
                              )}
                            </TableCell>
                          )}
                          <TableCell className="text-right text-foreground tabular-nums">
                            {req.input_characters && req.input_characters > 0
                              ? `${req.input_characters.toLocaleString()} chars`
                              : req.input_tokens.toLocaleString()}
                          </TableCell>
                          <TableCell className="text-right text-foreground tabular-nums">{req.output_tokens.toLocaleString()}</TableCell>
                          <TableCell className="text-right font-mono text-foreground tabular-nums">
                            <div className="flex items-center justify-end gap-1">
                              {req.long_context_pricing_applied && <LongContextBadge />}
                              {req.cost > 0 ? formatCurrency(req.cost) : <span className="text-muted-foreground">—</span>}
                            </div>
                          </TableCell>
                          {hasThinkingData && (
                            <TableCell className="text-right text-foreground tabular-nums">
                              {req.thinking_tokens != null && req.thinking_tokens > 0 ? (
                                <span className="text-violet-500 font-medium">{req.thinking_tokens.toLocaleString()}</span>
                              ) : (
                                <span className="text-muted-foreground text-sm">—</span>
                              )}
                            </TableCell>
                          )}
                          {hasLatencyData && (
                            <TableCell className="text-right text-foreground tabular-nums">
                              {req.latency != null ? (
                                <span className={req.latency > 5000 ? 'text-yellow-500' : ''}>
                                  {formatLatency(req.latency)}
                                </span>
                              ) : (
                                <span className="text-muted-foreground text-sm">—</span>
                              )}
                            </TableCell>
                          )}
                          {hasContextData && (
                            <TableCell className="text-right">
                              {req.context_utilization_pct != null ? (
                                <span className={
                                  req.context_utilization_pct > 80
                                    ? 'text-red-500 font-medium'
                                    : req.context_utilization_pct > 50
                                    ? 'text-yellow-500 font-medium'
                                    : 'text-green-500'
                                }>
                                  {Math.round(req.context_utilization_pct)}%
                                </span>
                              ) : (
                                <span className="text-muted-foreground text-sm">—</span>
                              )}
                            </TableCell>
                          )}
                          <TableCell>
                            {req.feature ? (
                              <Badge variant="secondary" className="bg-muted text-foreground">{req.feature}</Badge>
                            ) : (
                              <span className="text-muted-foreground text-sm">—</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Badge
                                variant={req.status >= 200 && req.status < 300 ? 'default' : 'destructive'}
                                className={`gap-1 ${req.status >= 200 && req.status < 300 ? 'bg-success text-white' : 'bg-danger text-white'}`}
                              >
                                {getStatusIcon(req.status)}
                                {req.status}
                              </Badge>
                              {req.pii_entity_count != null && req.pii_entity_count > 0 && (
                                <div className="relative inline-flex shrink-0">
                                  <Shield size={14} className="text-amber-500" />
                                  <span className="absolute -top-1.5 -right-1.5 bg-primary text-primary-foreground text-[9px] rounded-full w-3.5 h-3.5 flex items-center justify-center leading-none">
                                    {req.pii_entity_count}
                                  </span>
                                </div>
                              )}
                              {req.has_trace_data && (
                                <Link
                                  to={`/logs/${req.id}/trace`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-primary hover:text-primary/80 shrink-0"
                                  title="View request trace"
                                >
                                  <ExternalLink size={12} />
                                </Link>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}

                {/* Pagination */}
                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-muted-foreground">
                    Showing {page * pageSize + 1} - {Math.min((page + 1) * pageSize, data.total)} of {data.total.toLocaleString()}
                  </p>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(Math.max(0, page - 1))}
                      disabled={page === 0}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(page + 1)}
                      disabled={(page + 1) * pageSize >= data.total}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <EmptyState
                title="No requests found"
                description="Try adjusting your filters or connect your API to start tracking requests"
                action={{
                  label: 'View Setup Guide',
                  onClick: () => (window.location.href = '/onboarding/connect'),
                }}
              />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Request Detail Slide-Over */}
      <RequestDetailSlideOver
        request={selectedRequest}
        open={showSlideOver}
        onClose={() => {
          setShowSlideOver(false);
          setSelectedRequest(null);
        }}
        onFilterByTag={handleFilterByTag}
      />

      {/* Export Warning Dialog (>10K rows) */}
      <Dialog open={showExportWarning} onOpenChange={setShowExportWarning}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              Large Export Warning
            </DialogTitle>
            <DialogDescription>
              Your filters match {data.total.toLocaleString()} requests. Only the first 10,000 will be exported.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground">
              To export specific data, try narrowing your filters by:
            </p>
            <ul className="list-disc list-inside mt-2 text-sm text-muted-foreground space-y-1">
              <li>Reducing the date range</li>
              <li>Filtering by specific model or feature</li>
              <li>Adding cost or user filters</li>
            </ul>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowExportWarning(false)}>
              Cancel
            </Button>
            <Button onClick={performExport} disabled={isExporting}>
              {isExporting ? 'Exporting...' : 'Export 10,000 rows'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* More Filters Dialog */}
      <Dialog open={showMoreFilters} onOpenChange={setShowMoreFilters}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Advanced Filters</DialogTitle>
            <DialogDescription>
              Apply additional filters to refine your request logs
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="costMin">Min Cost ($)</Label>
                <Input
                  id="costMin"
                  type="number"
                  placeholder="0.00"
                  value={advancedFilters.costMin}
                  onChange={(e) => setAdvancedFilters({ ...advancedFilters, costMin: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="costMax">Max Cost ($)</Label>
                <Input
                  id="costMax"
                  type="number"
                  placeholder="1.00"
                  value={advancedFilters.costMax}
                  onChange={(e) => setAdvancedFilters({ ...advancedFilters, costMax: e.target.value })}
                />
              </div>
            </div>
            {advancedFilters.costMin && advancedFilters.costMax && Number(advancedFilters.costMin) > Number(advancedFilters.costMax) && (
              <p className="text-xs text-destructive flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                Min cost must be less than max cost
              </p>
            )}
            <div className="space-y-2">
              <Label htmlFor="feature">Feature Tag</Label>
              <Input
                id="feature"
                placeholder="e.g., chat-completion"
                value={advancedFilters.feature}
                onChange={(e) => setAdvancedFilters({ ...advancedFilters, feature: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="userId">User ID</Label>
              <Input
                id="userId"
                placeholder="e.g., user_abc123"
                value={advancedFilters.userId}
                onChange={(e) => setAdvancedFilters({ ...advancedFilters, userId: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="environment">Environment</Label>
              <Select
                value={advancedFilters.environment}
                onValueChange={(v) => setAdvancedFilters({ ...advancedFilters, environment: v })}
              >
                <SelectTrigger id="environment">
                  <SelectValue placeholder="Select environment" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Environments</SelectItem>
                  <SelectItem value="production">Production</SelectItem>
                  <SelectItem value="staging">Staging</SelectItem>
                  <SelectItem value="development">Development</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status Code</Label>
              <Select
                value={advancedFilters.status}
                onValueChange={(v) => setAdvancedFilters({ ...advancedFilters, status: v })}
              >
                <SelectTrigger id="status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="200">Success (200)</SelectItem>
                  <SelectItem value="400">Client Error (4xx)</SelectItem>
                  <SelectItem value="500">Server Error (5xx)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pricingTier">Pricing Tier</Label>
              <Select
                value={advancedFilters.pricingTier}
                onValueChange={(v) => setAdvancedFilters({ ...advancedFilters, pricingTier: v })}
              >
                <SelectTrigger id="pricingTier">
                  <SelectValue placeholder="Select pricing tier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Requests</SelectItem>
                  <SelectItem value="standard">Standard</SelectItem>
                  <SelectItem value="long_context">Long-Context (2x rate)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setAdvancedFilters({ costMin: '', costMax: '', feature: '', userId: '', environment: '', status: '', pricingTier: 'all' });
            }}>
              Clear All
            </Button>
            <Button onClick={() => setShowMoreFilters(false)}>
              Apply Filters
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
