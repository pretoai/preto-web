import { useState, useEffect, useCallback } from 'react';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Download, Trash2, DollarSign, PieChart, Layers, ArrowRight, Tag, Users, Monitor, Cpu } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorMessage from '@/components/common/ErrorMessage';
import { http } from '@/lib/http/client';

interface CostCenterMapping {
  match_type: string;
  match_value: string;
}

interface CostCenter {
  id: number;
  name: string;
  description: string | null;
  owner_email: string | null;
  mappings: CostCenterMapping[];
  created_at: string | null;
}

interface Allocation {
  cost_center_id: number | null;
  cost_center_name: string;
  owner_email: string | null;
  total_cost_cents: number;
  request_count: number;
  percentage: number;
}

interface AllocationReport {
  period: string;
  total_cost_cents: number;
  allocations: Allocation[];
}

const MATCH_TYPES = [
  { value: 'feature', label: 'Feature' },
  { value: 'user', label: 'User' },
  { value: 'environment', label: 'Environment' },
  { value: 'model', label: 'Model' },
];

function generatePeriodOptions(): { value: string; label: string }[] {
  const options = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
    options.push({ value, label });
  }
  return options;
}

function useCostAllocation() {
  const { toast } = useToast();
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [report, setReport] = useState<AllocationReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [reportLoading, setReportLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const periodOptions = generatePeriodOptions();
  const [selectedPeriod, setSelectedPeriod] = useState(periodOptions[0].value);

  // Create dialog
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  const [newMappings, setNewMappings] = useState<CostCenterMapping[]>([
    { match_type: 'feature', match_value: '' },
  ]);
  const [creating, setCreating] = useState(false);

  // Delete dialog
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CostCenter | null>(null);

  const fetchCostCenters = useCallback(async () => {
    try {
      setLoading(true);
      const data = await http.get<{ cost_centers: CostCenter[] }>('/cost-centers');
      setCostCenters(data.cost_centers);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchReport = useCallback(async () => {
    try {
      setReportLoading(true);
      const data = await http.get<AllocationReport>(`/cost-centers/report?period=${selectedPeriod}`);
      setReport(data);
    } catch (err) {
      console.error('Failed to fetch report:', err);
    } finally {
      setReportLoading(false);
    }
  }, [selectedPeriod]);

  useEffect(() => {
    fetchCostCenters();
  }, [fetchCostCenters]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const validMappings = newMappings.filter((m) => m.match_value.trim());
      await http.post('/cost-centers', {
        name: newName,
        description: newDescription || null,
        owner_email: newOwnerEmail || null,
        mappings: validMappings.length > 0 ? validMappings : null,
      });
      toast({ title: 'Cost center created', description: `"${newName}" has been created.` });
      setShowCreateDialog(false);
      setNewName('');
      setNewDescription('');
      setNewOwnerEmail('');
      setNewMappings([{ match_type: 'feature', match_value: '' }]);
      fetchCostCenters();
      fetchReport();
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to create cost center.', variant: 'destructive' });
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await http.delete(`/cost-centers/${deleteTarget.id}`);
      toast({ title: 'Deleted', description: `"${deleteTarget.name}" has been deleted.` });
      setShowDeleteDialog(false);
      setDeleteTarget(null);
      fetchCostCenters();
      fetchReport();
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to delete cost center.', variant: 'destructive' });
    }
  };

  const handleExportCSV = () => {
    window.open(
      `${import.meta.env.VITE_API_URL || '/api/v1'}/cost-centers/chargeback/export?period=${selectedPeriod}&format=csv`,
      '_blank'
    );
  };

  const handleExportPDF = () => {
    window.open(
      `${import.meta.env.VITE_API_URL || '/api/v1'}/cost-centers/chargeback/export?period=${selectedPeriod}&format=pdf`,
      '_blank'
    );
  };

  const addMapping = () => {
    setNewMappings([...newMappings, { match_type: 'feature', match_value: '' }]);
  };

  const removeMapping = (index: number) => {
    setNewMappings(newMappings.filter((_, i) => i !== index));
  };

  const updateMapping = (index: number, field: keyof CostCenterMapping, value: string) => {
    const updated = [...newMappings];
    updated[index] = { ...updated[index], [field]: value };
    setNewMappings(updated);
  };

  const formatCost = (cents: number) => `$${(cents / 100).toFixed(2)}`;

  return {
    costCenters,
    report,
    loading,
    reportLoading,
    error,
    periodOptions,
    selectedPeriod,
    setSelectedPeriod,
    showCreateDialog,
    setShowCreateDialog,
    newName,
    setNewName,
    newDescription,
    setNewDescription,
    newOwnerEmail,
    setNewOwnerEmail,
    newMappings,
    creating,
    showDeleteDialog,
    setShowDeleteDialog,
    deleteTarget,
    setDeleteTarget,
    fetchCostCenters,
    handleCreate,
    handleDelete,
    handleExportCSV,
    handleExportPDF,
    addMapping,
    removeMapping,
    updateMapping,
    formatCost,
  };
}

function CostAllocationUI({
  costCenters,
  report,
  reportLoading,
  selectedPeriod,
  setSelectedPeriod,
  periodOptions,
  handleExportCSV,
  handleExportPDF,
  setShowCreateDialog,
  setDeleteTarget,
  setShowDeleteDialog,
  formatCost,
  showCreateDialog,
  newName,
  setNewName,
  newDescription,
  setNewDescription,
  newOwnerEmail,
  setNewOwnerEmail,
  newMappings,
  creating,
  handleCreate,
  addMapping,
  removeMapping,
  updateMapping,
  showDeleteDialog,
  deleteTarget,
  handleDelete,
}: {
  costCenters: CostCenter[];
  report: AllocationReport | null;
  reportLoading: boolean;
  selectedPeriod: string;
  setSelectedPeriod: (v: string) => void;
  periodOptions: { value: string; label: string }[];
  handleExportCSV: () => void;
  handleExportPDF: () => void;
  setShowCreateDialog: (v: boolean) => void;
  setDeleteTarget: (v: CostCenter | null) => void;
  setShowDeleteDialog: (v: boolean) => void;
  formatCost: (cents: number) => string;
  showCreateDialog: boolean;
  newName: string;
  setNewName: (v: string) => void;
  newDescription: string;
  setNewDescription: (v: string) => void;
  newOwnerEmail: string;
  setNewOwnerEmail: (v: string) => void;
  newMappings: CostCenterMapping[];
  creating: boolean;
  handleCreate: () => void;
  addMapping: () => void;
  removeMapping: (index: number) => void;
  updateMapping: (index: number, field: keyof CostCenterMapping, value: string) => void;
  showDeleteDialog: boolean;
  deleteTarget: CostCenter | null;
  handleDelete: () => void;
}) {
  const noCostCenters = costCenters.length === 0;
  const totalRequests = report?.allocations.reduce((sum, a) => sum + a.request_count, 0) ?? 0;
  const hasCostData = report && report.total_cost_cents > 0;
  const hasExportableData = hasCostData && costCenters.length > 0;

  // First-use onboarding: no cost centers configured
  if (noCostCenters) {
    return (
      <>
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Cost Allocation</h1>
            <p className="text-muted-foreground">
              Allocate LLM costs to cost centers and generate chargeback reports.
            </p>
          </div>
        </div>

        {/* Onboarding Card */}
        <Card className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/20">
          <CardContent className="pt-6 pb-6">
            <div className="max-w-lg mx-auto text-center space-y-6">
              <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center mx-auto">
                <Layers className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-1">Set Up Cost Allocation</h3>
                <p className="text-sm text-muted-foreground">
                  Create cost centers to track and allocate your LLM spending across teams, features, or environments.
                  {totalRequests > 0 && (
                    <span className="block mt-2 font-medium text-blue-600 dark:text-blue-400">
                      You have {totalRequests.toLocaleString()} requests waiting to be allocated.
                    </span>
                  )}
                </p>
              </div>

              <Button onClick={() => setShowCreateDialog(true)} size="lg">
                <Plus className="mr-2 h-4 w-4" />
                Create Your First Cost Center
              </Button>

              <div className="text-left bg-background rounded-lg p-4 border border-border">
                <p className="text-sm font-medium text-foreground mb-3">How it works:</p>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-blue-500 flex-shrink-0" />
                    Create cost centers (e.g., Engineering, Marketing, Support)
                  </li>
                  <li className="flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-blue-500 flex-shrink-0" />
                    Map requests by feature, user, environment, or model
                  </li>
                  <li className="flex items-center gap-2">
                    <PieChart className="w-4 h-4 text-blue-500 flex-shrink-0" />
                    View cost breakdowns and generate chargeback reports
                  </li>
                  <li className="flex items-center gap-2">
                    <Download className="w-4 h-4 text-blue-500 flex-shrink-0" />
                    Export CSV or PDF reports for finance teams
                  </li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Dialogs still needed */}
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogContent className="sm:max-w-[525px]">
            <DialogHeader>
              <DialogTitle>Create Cost Center</DialogTitle>
              <DialogDescription>
                Define a cost center and mapping rules for cost allocation.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g., Engineering" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input id="description" value={newDescription} onChange={(e) => setNewDescription(e.target.value)} placeholder="Optional description" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ownerEmail">Owner Email</Label>
                <Input id="ownerEmail" type="email" value={newOwnerEmail} onChange={(e) => setNewOwnerEmail(e.target.value)} placeholder="owner@example.com" />
              </div>
              <div className="space-y-2">
                <Label>Mapping Rules</Label>
                {newMappings.map((mapping, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Select value={mapping.match_type} onValueChange={(val) => updateMapping(index, 'match_type', val)}>
                      <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                      <SelectContent>{MATCH_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                    </Select>
                    <Input value={mapping.match_value} onChange={(e) => updateMapping(index, 'match_value', e.target.value)} placeholder="Match value" className="flex-1" />
                    {newMappings.length > 1 && <Button variant="ghost" size="sm" onClick={() => removeMapping(index)}><Trash2 className="h-4 w-4" /></Button>}
                  </div>
                ))}
                <Button variant="outline" size="sm" onClick={addMapping}><Plus className="mr-1 h-3 w-3" />Add Rule</Button>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={creating || !newName.trim()}>{creating ? 'Creating...' : 'Create'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  // Normal state: cost centers exist
  return (
    <>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Cost Allocation</h1>
          <p className="text-muted-foreground">
            Allocate LLM costs to cost centers and generate chargeback reports.
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Cost Center
        </Button>
      </div>

      {/* Period Selector and Export */}
      <div className="flex items-center gap-4">
        <div className="w-64">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger>
              <SelectValue placeholder="Select period" />
            </SelectTrigger>
            <SelectContent>
              {periodOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" onClick={handleExportCSV} disabled={!hasExportableData}>
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
        <Button variant="outline" onClick={handleExportPDF} disabled={!hasExportableData}>
          <Download className="mr-2 h-4 w-4" />
          Export PDF
        </Button>
      </div>

      {/* Allocation Report */}
      {report && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Cost</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {hasCostData ? (
                <>
                  <div className="text-2xl font-bold tabular-nums">{formatCost(report.total_cost_cents)}</div>
                  <p className="text-xs text-muted-foreground">{report.period}</p>
                </>
              ) : (
                <>
                  <div className="text-2xl font-bold text-muted-foreground">Pending</div>
                  <p className="text-xs text-muted-foreground">pricing data not yet available</p>
                </>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Cost Centers</CardTitle>
              <PieChart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums">{costCenters.length}</div>
              <p className="text-xs text-muted-foreground">Configured</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Unassigned</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {(() => {
                const unassigned = report.allocations.find((a) => a.cost_center_name === 'Unassigned');
                const unassignedRequests = unassigned?.request_count ?? 0;
                return hasCostData ? (
                  <>
                    <div className="text-2xl font-bold tabular-nums">
                      {formatCost(unassigned?.total_cost_cents ?? 0)}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {unassigned?.percentage ?? 0}% of total
                    </p>
                  </>
                ) : (
                  <>
                    <div className="text-2xl font-bold tabular-nums">{unassignedRequests.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground">
                      request{unassignedRequests !== 1 ? 's' : ''} not yet allocated
                    </p>
                  </>
                );
              })()}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Allocation Table */}
      {report && (
        <Card>
          <CardHeader>
            <CardTitle>Allocation Breakdown</CardTitle>
            <CardDescription>Cost allocation for {report.period}</CardDescription>
          </CardHeader>
          <CardContent>
            {reportLoading ? (
              <LoadingSpinner />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cost Center</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead className="text-right">Requests</TableHead>
                    <TableHead className="text-right">Percentage</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.allocations.map((alloc, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">
                        {alloc.cost_center_name}
                        {alloc.cost_center_name === 'Unassigned' && (
                          <Badge variant="secondary" className="ml-2">
                            Unassigned
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>{alloc.owner_email || '\u2014'}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {hasCostData ? formatCost(alloc.total_cost_cents) : <span className="text-muted-foreground">Pending</span>}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{alloc.request_count.toLocaleString()}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {hasCostData ? `${alloc.percentage}%` : <span className="text-muted-foreground">\u2014</span>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {/* Cost Centers List */}
      <Card>
        <CardHeader>
          <CardTitle>Cost Centers</CardTitle>
          <CardDescription>Manage your cost centers and mapping rules.</CardDescription>
        </CardHeader>
        <CardContent>
          {costCenters.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No cost centers configured yet. Create one to start allocating costs.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Mappings</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {costCenters.map((center) => (
                  <TableRow key={center.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{center.name}</div>
                        {center.description && (
                          <div className="text-xs text-muted-foreground">{center.description}</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{center.owner_email || '\u2014'}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {center.mappings.map((m, i) => (
                          <Badge key={i} variant="outline" className="text-xs">
                            {m.match_type}: {m.match_value}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      {center.created_at
                        ? new Date(center.created_at).toLocaleDateString()
                        : '\u2014'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setDeleteTarget(center);
                          setShowDeleteDialog(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-[525px]">
          <DialogHeader>
            <DialogTitle>Create Cost Center</DialogTitle>
            <DialogDescription>
              Define a cost center and mapping rules for cost allocation.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Engineering"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Optional description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ownerEmail">Owner Email</Label>
              <Input
                id="ownerEmail"
                type="email"
                value={newOwnerEmail}
                onChange={(e) => setNewOwnerEmail(e.target.value)}
                placeholder="owner@example.com"
              />
            </div>
            <div className="space-y-2">
              <Label>Mapping Rules</Label>
              {newMappings.map((mapping, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Select
                    value={mapping.match_type}
                    onValueChange={(val) => updateMapping(index, 'match_type', val)}
                  >
                    <SelectTrigger className="w-[140px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MATCH_TYPES.map((t) => (
                        <SelectItem key={t.value} value={t.value}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    value={mapping.match_value}
                    onChange={(e) => updateMapping(index, 'match_value', e.target.value)}
                    placeholder="Match value"
                    className="flex-1"
                  />
                  {newMappings.length > 1 && (
                    <Button variant="ghost" size="sm" onClick={() => removeMapping(index)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={addMapping}>
                <Plus className="mr-1 h-3 w-3" />
                Add Rule
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={creating || !newName.trim()}>
              {creating ? 'Creating...' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Cost Center</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{deleteTarget?.name}&quot;? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default function CostAllocation() {
  const state = useCostAllocation();

  if (state.loading) {
    return (
      <AppLayout>
        <LoadingSpinner />
      </AppLayout>
    );
  }

  if (state.error) {
    return (
      <AppLayout>
        <ErrorMessage error={state.error} onRetry={state.fetchCostCenters} />
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6 p-6">
        <CostAllocationUI {...state} />
      </div>
    </AppLayout>
  );
}

// Self-contained component for embedding in CostInsights tabbed page (no AppLayout wrapper)
export function CostAllocationContent() {
  const state = useCostAllocation();

  if (state.loading) return <LoadingSpinner />;
  if (state.error) return <ErrorMessage error={state.error} onRetry={state.fetchCostCenters} />;

  return (
    <div className="space-y-6">
      <CostAllocationUI {...state} />
    </div>
  );
}
