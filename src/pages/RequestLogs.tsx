import { useState } from 'react';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Download, Search, Filter } from 'lucide-react';

// Hardcoded mock data
const mockRequests = [
  { id: '1', timestamp: '2026-02-05T14:32:15Z', model: 'gpt-4', input_tokens: 450, output_tokens: 320, cost: 0.0385, feature: 'chat-completion', status: 200, user_id: 'user_abc123', environment: 'production', prompt: 'Explain quantum computing in simple terms', completion: 'Quantum computing is a type of computing that uses quantum mechanics...', latency: 1250 },
  { id: '2', timestamp: '2026-02-05T14:31:42Z', model: 'gpt-3.5-turbo', input_tokens: 280, output_tokens: 150, cost: 0.0086, feature: 'summarization', status: 200, user_id: 'user_def456', environment: 'production', prompt: 'Summarize this article about AI...', completion: 'The article discusses recent advances in AI technology...', latency: 890 },
  { id: '3', timestamp: '2026-02-05T14:30:18Z', model: 'gpt-4-turbo', input_tokens: 620, output_tokens: 480, cost: 0.0550, feature: 'code-generation', status: 200, user_id: 'user_abc123', environment: 'production', prompt: 'Write a Python function to sort a list', completion: 'def sort_list(items):\n    return sorted(items)', latency: 1450 },
  { id: '4', timestamp: '2026-02-05T14:29:05Z', model: 'gpt-4', input_tokens: 380, output_tokens: 290, cost: 0.0335, feature: 'translation', status: 200, user_id: 'user_ghi789', environment: 'staging', prompt: 'Translate to Spanish: Hello world', completion: 'Hola mundo', latency: 980 },
  { id: '5', timestamp: '2026-02-05T14:27:33Z', model: 'gpt-3.5-turbo', input_tokens: 195, output_tokens: 120, cost: 0.0063, feature: 'chat-completion', status: 200, user_id: 'user_def456', environment: 'production', prompt: 'What is the capital of France?', completion: 'The capital of France is Paris.', latency: 650 },
  { id: '6', timestamp: '2026-02-05T14:25:12Z', model: 'gpt-4', input_tokens: 520, output_tokens: 380, cost: 0.0450, feature: 'code-generation', status: 200, user_id: 'user_abc123', environment: 'production', prompt: 'Create a React component for a button', completion: 'import React from "react";\n\nconst Button = ({ children, onClick }) => {...}', latency: 1320 },
  { id: '7', timestamp: '2026-02-05T14:23:45Z', model: 'gpt-3.5-turbo', input_tokens: 310, output_tokens: 180, cost: 0.0098, feature: 'summarization', status: 200, user_id: 'user_jkl012', environment: 'production', prompt: 'Summarize the key points of this meeting...', completion: 'Key points: 1. Budget approval 2. Timeline review...', latency: 780 },
  { id: '8', timestamp: '2026-02-05T14:21:28Z', model: 'gpt-4-turbo', input_tokens: 580, output_tokens: 420, cost: 0.0500, feature: 'chat-completion', status: 200, user_id: 'user_def456', environment: 'production', prompt: 'Explain machine learning algorithms', completion: 'Machine learning algorithms are computational methods...', latency: 1380 },
  { id: '9', timestamp: '2026-02-05T14:19:15Z', model: 'gpt-4', input_tokens: 420, output_tokens: 310, cost: 0.0365, feature: 'translation', status: 200, user_id: 'user_ghi789', environment: 'production', prompt: 'Translate to German: Good morning', completion: 'Guten Morgen', latency: 1050 },
  { id: '10', timestamp: '2026-02-05T14:17:02Z', model: 'gpt-3.5-turbo', input_tokens: 240, output_tokens: 140, cost: 0.0076, feature: 'chat-completion', status: 200, user_id: 'user_abc123', environment: 'staging', prompt: 'What is TypeScript?', completion: 'TypeScript is a strongly typed programming language...', latency: 720 },
];

export default function RequestLogs() {
  const [requests] = useState(mockRequests);
  const [selectedRequest, setSelectedRequest] = useState<typeof mockRequests[0] | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [modelFilter, setModelFilter] = useState('all');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [page, setPage] = useState(0);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState({
    costMin: '',
    costMax: '',
    feature: '',
    userId: '',
    environment: '',
    status: '',
  });
  const pageSize = 50;

  const handleRowClick = (requestId: string) => {
    const request = requests.find(r => r.id === requestId);
    if (request) {
      setSelectedRequest(request);
    }
  };

  const exportToCSV = () => {
    const headers = ['Timestamp', 'Model', 'Input Tokens', 'Output Tokens', 'Cost', 'Feature', 'Status'];
    const rows = requests.map(r => [
      new Date(r.timestamp).toISOString(),
      r.model,
      r.input_tokens,
      r.output_tokens,
      r.cost,
      r.feature || '',
      r.status,
    ]);
    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `request-logs-${new Date().toISOString()}.csv`;
    a.click();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 4,
      maximumFractionDigits: 6,
    }).format(amount);
  };

  const filteredRequests = requests.filter(req => {
    const matchesSearch = searchTerm === '' || 
      req.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
      req.feature?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesModel = modelFilter === 'all' || req.model === modelFilter;
    return matchesSearch && matchesModel;
  });

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Request Logs</h1>
            <p className="text-gray-600 mt-1">Detailed history of all API requests</p>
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
            <Button variant="outline" onClick={exportToCSV}>
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Search and Filters */}
        <Card className="border-gray-200 bg-white">
          <CardContent className="pt-6">
            <div className="flex flex-wrap gap-4">
              <div className="flex-1 min-w-[200px] relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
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
                  <SelectItem value="gpt-4">GPT-4</SelectItem>
                  <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={() => setShowMoreFilters(true)}>
                <Filter className="w-4 h-4 mr-2" />
                More Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Logs Table */}
        <Card className="border-gray-200 bg-white">
          <CardContent className="pt-6">
            {filteredRequests.length > 0 ? (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>Model</TableHead>
                      <TableHead className="text-right">Input Tokens</TableHead>
                      <TableHead className="text-right">Output Tokens</TableHead>
                      <TableHead className="text-right">Cost</TableHead>
                      <TableHead>Feature</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRequests.map((req) => (
                      <TableRow
                        key={req.id}
                        className="cursor-pointer hover:bg-accent/5"
                        onClick={() => handleRowClick(req.id)}
                      >
                        <TableCell className="font-mono text-sm text-gray-700">
                          {new Date(req.timestamp).toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="border-gray-300 text-gray-700">{req.model}</Badge>
                        </TableCell>
                        <TableCell className="text-right text-gray-700">{req.input_tokens.toLocaleString()}</TableCell>
                        <TableCell className="text-right text-gray-700">{req.output_tokens.toLocaleString()}</TableCell>
                        <TableCell className="text-right font-mono text-gray-700">{formatCurrency(req.cost)}</TableCell>
                        <TableCell>
                          {req.feature ? (
                            <Badge variant="secondary" className="bg-gray-100 text-gray-700">{req.feature}</Badge>
                          ) : (
                            <span className="text-gray-400 text-sm">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant={req.status === 200 ? 'default' : 'destructive'}
                            className={req.status === 200 ? 'bg-success text-white' : 'bg-danger text-white'}
                          >
                            {req.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {/* Pagination */}
                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-gray-500">
                    Showing {page * pageSize + 1} - {Math.min((page + 1) * pageSize, filteredRequests.length)} of {filteredRequests.length}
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
                      disabled={filteredRequests.length < pageSize}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-12 text-center">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No requests logged yet</h3>
                <p className="text-gray-600 mb-4">Connect your API to start tracking requests</p>
                <Button onClick={() => window.open('/settings/api-keys', '_self')}>
                  View Setup Guide
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Request Detail Modal */}
      <Dialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Request Details</DialogTitle>
            <DialogDescription>Full information about this API request</DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-6">
              {/* Overview */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Request ID</p>
                  <p className="font-mono text-sm">{selectedRequest.id}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Timestamp</p>
                  <p className="text-sm">{new Date(selectedRequest.timestamp).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Model</p>
                  <Badge variant="outline">{selectedRequest.model}</Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Status</p>
                  <Badge variant={selectedRequest.status === 200 ? 'default' : 'destructive'}>
                    {selectedRequest.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Input Tokens</p>
                  <p className="text-sm font-semibold">{selectedRequest.input_tokens.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Output Tokens</p>
                  <p className="text-sm font-semibold">{selectedRequest.output_tokens.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Cost</p>
                  <p className="text-sm font-semibold">{formatCurrency(selectedRequest.cost)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Latency</p>
                  <p className="text-sm font-semibold">{selectedRequest.latency || 0}ms</p>
                </div>
              </div>

              {/* Tags */}
              {(selectedRequest.feature || selectedRequest.user_id || selectedRequest.environment) && (
                <div>
                  <p className="text-sm font-semibold mb-2">Tags</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedRequest.feature && (
                      <Badge variant="secondary">Feature: {selectedRequest.feature}</Badge>
                    )}
                    {selectedRequest.user_id && (
                      <Badge variant="secondary">User: {selectedRequest.user_id}</Badge>
                    )}
                    {selectedRequest.environment && (
                      <Badge variant="secondary">Env: {selectedRequest.environment}</Badge>
                    )}
                  </div>
                </div>
              )}

              {/* Prompt */}
              {selectedRequest.prompt && (
                <div>
                  <p className="text-sm font-semibold mb-2">Prompt</p>
                  <div className="bg-muted p-4 rounded-lg max-h-[200px] overflow-y-auto">
                    <pre className="text-sm whitespace-pre-wrap">{selectedRequest.prompt}</pre>
                  </div>
                </div>
              )}

              {/* Completion */}
              {selectedRequest.completion && (
                <div>
                  <p className="text-sm font-semibold mb-2">Completion</p>
                  <div className="bg-muted p-4 rounded-lg max-h-[200px] overflow-y-auto">
                    <pre className="text-sm whitespace-pre-wrap">{selectedRequest.completion}</pre>
                  </div>
                </div>
              )}

              {/* Optimization Hint */}
              <div className="bg-accent/10 border border-accent p-4 rounded-lg">
                <p className="text-sm font-semibold mb-1">💡 Optimization Hint</p>
                <p className="text-sm text-muted-foreground">
                  This request could save $0.002 by using gpt-3.5-turbo instead of gpt-4 for simple prompts.
                </p>
              </div>
            </div>
          )}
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
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setAdvancedFilters({ costMin: '', costMax: '', feature: '', userId: '', environment: '', status: '' });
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
