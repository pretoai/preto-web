import { useState, useEffect, useCallback } from 'react';
import AppLayout from '@/components/layouts/AppLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getPIIAuditLog } from '@/services/api';
import type { PIIAuditRow } from '@/services/realApi';
import { Shield, RefreshCw, ChevronLeft, ChevronRight, Download } from 'lucide-react';

const PAGE_SIZE = 50;

const ACTION_COLORS: Record<string, string> = {
  redact: 'border-red-400 text-red-700 dark:text-red-300',
  hash: 'border-purple-400 text-purple-700 dark:text-purple-300',
  partial_mask: 'border-amber-400 text-amber-700 dark:text-amber-300',
  detect_only: 'border-blue-400 text-blue-700 dark:text-blue-300',
};

function exportCsv(rows: PIIAuditRow[]) {
  const headers = ['timestamp', 'request_id', 'entity_type', 'masking_action', 'document_type', 'feature_tag'];
  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      [
        r.timestamp,
        r.request_id,
        r.entity_type,
        r.masking_action,
        r.document_type ?? '',
        r.feature_tag ?? '',
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pii-audit-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function PIIAuditLog() {
  const [rows, setRows] = useState<PIIAuditRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [entityFilter, setEntityFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const load = useCallback(async (pageNum: number) => {
    setLoading(true);
    try {
      const res = await getPIIAuditLog({
        limit: PAGE_SIZE,
        offset: pageNum * PAGE_SIZE,
        entity_type: entityFilter || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      });
      setRows(res.rows);
      setTotal(res.total);
    } catch {
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [entityFilter, startDate, endDate]);

  useEffect(() => {
    setPage(0);
    load(0);
  }, [load]);

  function handlePageChange(newPage: number) {
    setPage(newPage);
    load(newPage);
  }

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-6 h-6 text-amber-500" />
            <div>
              <h1 className="text-2xl font-bold text-foreground">PII Audit Log</h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                All PII detection events from the proxy, retained 730 days per DPDP Act.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportCsv(rows)}
              disabled={rows.length === 0}
              className="gap-2"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => load(page)}
              disabled={loading}
              className="gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-3 flex-wrap items-end">
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Entity Type</label>
            <input
              type="text"
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
              placeholder="e.g. EMAIL_ADDRESS"
              className="bg-background border border-border rounded-md px-3 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-blue-500 w-48"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-background border border-border rounded-md px-3 py-1.5 text-sm text-foreground focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-background border border-border rounded-md px-3 py-1.5 text-sm text-foreground focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Timestamp</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Request ID</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Entity Type</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Action</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Document Type</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Feature</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground text-sm">
                    Loading…
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground text-sm">
                    No PII audit events found for the selected filters.
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => (
                  <tr
                    key={`${row.request_id}-${row.entity_type}-${idx}`}
                    className={`border-b border-border last:border-0 ${idx % 2 === 0 ? '' : 'bg-muted/20'}`}
                  >
                    <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">
                      {new Date(row.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-foreground">
                      {row.request_id.slice(0, 8)}…
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant="outline" className="font-mono text-xs border-border text-foreground">
                        {row.entity_type}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge
                        variant="outline"
                        className={`text-xs ${ACTION_COLORS[row.masking_action] ?? 'border-border text-foreground'}`}
                      >
                        {row.masking_action}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground text-xs">
                      {row.document_type ?? '—'}
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground text-xs">
                      {row.feature_tag ?? '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {total > 0 && (
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total} events
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(page - 1)}
                disabled={page === 0 || loading}
                className="gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(page + 1)}
                disabled={page >= totalPages - 1 || loading}
                className="gap-1"
              >
                Next <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
