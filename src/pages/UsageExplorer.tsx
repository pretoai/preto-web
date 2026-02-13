import { useState } from 'react';
import AppLayout from '@/components/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, Filter, Tag, User as UserIcon } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

// Hardcoded mock data
const mockModelData = [
  { name: 'gpt-4', requests: 12500, tokens: 2500000, cost: 625.00, percentage: 50.1 },
  { name: 'gpt-4-turbo', requests: 8200, tokens: 1640000, cost: 328.00, percentage: 26.3 },
  { name: 'gpt-3.5-turbo', requests: 24978, tokens: 1498680, cost: 294.83, percentage: 23.6 },
];

const mockFeatureData = [
  { name: 'chat-completion', requests: 18500, tokens: 3700000, cost: 555.00, percentage: 44.5 },
  { name: 'code-generation', requests: 12300, tokens: 2460000, cost: 369.00, percentage: 29.6 },
  { name: 'summarization', requests: 8900, tokens: 1780000, cost: 213.60, percentage: 17.1 },
  { name: 'translation', requests: 5978, tokens: 898680, cost: 110.23, percentage: 8.8 },
];

const mockUserData = [
  { name: 'user_abc123', requests: 8500, tokens: 1700000, cost: 340.00, percentage: 27.3 },
  { name: 'user_def456', requests: 12300, tokens: 2460000, cost: 492.00, percentage: 39.5 },
  { name: 'user_ghi789', requests: 6200, tokens: 1240000, cost: 248.00, percentage: 19.9 },
  { name: 'user_jkl012', requests: 4100, tokens: 820000, cost: 164.00, percentage: 13.3 },
];

const mockDailyData = [
  { date: '2026-01-29', total: 38.50 },
  { date: '2026-01-30', total: 42.30 },
  { date: '2026-01-31', total: 45.80 },
  { date: '2026-02-01', total: 51.20 },
  { date: '2026-02-02', total: 48.90 },
  { date: '2026-02-03', total: 53.40 },
  { date: '2026-02-04', total: 49.70 },
  { date: '2026-02-05', total: 55.30 },
];

const mockHourlyData = [
  { hour: '00:00', requests: 245 },
  { hour: '01:00', requests: 189 },
  { hour: '02:00', requests: 156 },
  { hour: '03:00', requests: 134 },
  { hour: '04:00', requests: 178 },
  { hour: '05:00', requests: 223 },
  { hour: '06:00', requests: 312 },
  { hour: '07:00', requests: 456 },
  { hour: '08:00', requests: 589 },
  { hour: '09:00', requests: 678 },
  { hour: '10:00', requests: 734 },
  { hour: '11:00', requests: 812 },
  { hour: '12:00', requests: 756 },
  { hour: '13:00', requests: 823 },
  { hour: '14:00', requests: 891 },
  { hour: '15:00', requests: 845 },
  { hour: '16:00', requests: 723 },
  { hour: '17:00', requests: 634 },
  { hour: '18:00', requests: 512 },
  { hour: '19:00', requests: 445 },
  { hour: '20:00', requests: 389 },
  { hour: '21:00', requests: 334 },
  { hour: '22:00', requests: 289 },
  { hour: '23:00', requests: 267 },
];

export default function UsageExplorer() {
  const [dateRange, setDateRange] = useState<'7d' | '30d'>('30d');
  const [activeTab, setActiveTab] = useState('model');
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [filters, setFilters] = useState({
    costMin: '',
    costMax: '',
    feature: '',
    userId: '',
  });
  
  const modelData = mockModelData;
  const featureData = mockFeatureData;
  const userData = mockUserData;
  const dailyData = mockDailyData;
  const hourlyData = mockHourlyData;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-US').format(num);
  };

  const exportToCSV = (data: Array<{ name: string; requests: number; tokens: number; cost: number; percentage: number }>) => {
    const headers = ['Name', 'Requests', 'Tokens', 'Cost', 'Percentage'];
    const rows = data.map(d => [d.name, d.requests, d.tokens, d.cost, d.percentage.toFixed(2)]);
    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `usage-${activeTab}-${dateRange}.csv`;
    a.click();
  };

  const currentData = 
    activeTab === 'model' ? modelData :
    activeTab === 'feature' ? featureData :
    activeTab === 'user' ? userData :
    activeTab === 'day' ? dailyData.map(d => ({ name: d.date, requests: 0, tokens: 0, cost: d.total, percentage: 0 })) :
    hourlyData.map(h => ({ name: h.hour, requests: h.requests, tokens: 0, cost: 0, percentage: 0 }));

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Usage Explorer</h1>
            <p className="text-gray-600 mt-1">Analyze your AI API usage across dimensions</p>
          </div>
          <div className="flex items-center space-x-2">
            <Select value={dateRange} onValueChange={(v) => setDateRange(v as typeof dateRange)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => exportToCSV(currentData)}>
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Filter Bar */}
        <Card className="border-gray-200 bg-white">
          <CardContent className="pt-6">
            <div className="flex flex-wrap gap-3">
              <div className="w-full md:w-auto md:flex-1 md:max-w-xs">
                <Input placeholder="Search by prompt, request ID, user ID..." className="w-full" />
              </div>
              <Select>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Model" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Models</SelectItem>
                  <SelectItem value="gpt-4">GPT-4</SelectItem>
                  <SelectItem value="gpt-3.5">GPT-3.5</SelectItem>
                </SelectContent>
              </Select>
              <Select>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Environment" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Environments</SelectItem>
                  <SelectItem value="production">Production</SelectItem>
                  <SelectItem value="staging">Staging</SelectItem>
                </SelectContent>
              </Select>
              <Select>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="200">Success (200)</SelectItem>
                  <SelectItem value="400">Error (4xx)</SelectItem>
                  <SelectItem value="500">Error (5xx)</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={() => setShowMoreFilters(true)}>
                <Filter className="w-4 h-4 mr-2" />
                More Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Analysis Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="inline-flex w-auto bg-gray-100">
            <TabsTrigger value="model" className="data-[state=active]:bg-white data-[state=active]:border-b-2 data-[state=active]:border-brand-primary">By Model</TabsTrigger>
            <TabsTrigger value="feature" className="data-[state=active]:bg-white data-[state=active]:border-b-2 data-[state=active]:border-brand-primary">By Feature</TabsTrigger>
            <TabsTrigger value="user" className="data-[state=active]:bg-white data-[state=active]:border-b-2 data-[state=active]:border-brand-primary">By User</TabsTrigger>
            <TabsTrigger value="day" className="data-[state=active]:bg-white data-[state=active]:border-b-2 data-[state=active]:border-brand-primary">By Day</TabsTrigger>
            <TabsTrigger value="hour" className="data-[state=active]:bg-white data-[state=active]:border-b-2 data-[state=active]:border-brand-primary">By Hour</TabsTrigger>
          </TabsList>

          <TabsContent value="model" className="space-y-6">
            {/* Trend Chart */}
            <Card className="border-gray-200 bg-white">
              <CardHeader>
                <CardTitle>Daily Breakdown by Model</CardTitle>
                <CardDescription>Cost distribution over time</CardDescription>
              </CardHeader>
              <CardContent>
                {dailyData.length > 0 ? (
                  <ChartContainer
                    config={{
                      cost: {
                        label: 'Cost',
                        color: 'hsl(var(--chart-1))',
                      },
                    }}
                    className="h-[300px]"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dailyData}>
                        <XAxis
                          dataKey="date"
                          tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          stroke="hsl(var(--gray-400))"
                          fontSize={12}
                        />
                        <YAxis
                          tickFormatter={(value) => `$${value.toFixed(2)}`}
                          stroke="hsl(var(--gray-400))"
                          fontSize={12}
                        />
                        <Tooltip content={<ChartTooltipContent />} />
                        <Bar dataKey="gpt-4" stackId="a" fill="hsl(var(--chart-1))" />
                        <Bar dataKey="gpt-3.5-turbo" stackId="a" fill="hsl(var(--chart-2))" />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                ) : (
                  <div className="h-[300px] flex items-center justify-center text-gray-500">
                    No data available
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Breakdown Table */}
            <Card className="border-gray-200 bg-white">
              <CardHeader>
                <CardTitle>Model Breakdown</CardTitle>
                <CardDescription>Detailed metrics by AI model</CardDescription>
              </CardHeader>
              <CardContent>
                {modelData.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Model</TableHead>
                        <TableHead className="text-right">Requests</TableHead>
                        <TableHead className="text-right">Tokens</TableHead>
                        <TableHead className="text-right">Cost</TableHead>
                        <TableHead className="text-right">% of Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {modelData.map((item) => (
                        <TableRow key={item.name}>
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell className="text-right">{formatNumber(item.requests)}</TableCell>
                          <TableCell className="text-right">{formatNumber(item.tokens)}</TableCell>
                          <TableCell className="text-right">{formatCurrency(item.cost)}</TableCell>
                          <TableCell className="text-right">
                            <Badge variant="secondary" className="bg-gray-100 text-gray-700">{item.percentage.toFixed(1)}%</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="py-12 text-center text-gray-500">
                    No data available
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="feature" className="space-y-6">
            {featureData.length > 0 ? (
              <>
                <Card className="border-gray-200 bg-white">
                  <CardHeader>
                    <CardTitle>Feature Breakdown</CardTitle>
                    <CardDescription>Cost allocation by feature tag</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Feature</TableHead>
                          <TableHead className="text-right">Requests</TableHead>
                          <TableHead className="text-right">Tokens</TableHead>
                          <TableHead className="text-right">Cost</TableHead>
                          <TableHead className="text-right">% of Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {featureData.map((item) => (
                          <TableRow key={item.name}>
                            <TableCell className="font-medium">{item.name}</TableCell>
                            <TableCell className="text-right">{formatNumber(item.requests)}</TableCell>
                            <TableCell className="text-right">{formatNumber(item.tokens)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(item.cost)}</TableCell>
                            <TableCell className="text-right">
                              <Badge variant="secondary" className="bg-gray-100 text-gray-700">{item.percentage.toFixed(1)}%</Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card className="border-gray-200 bg-white">
                <CardContent className="py-12">
                  <div className="text-center max-w-2xl mx-auto">
                    <Tag className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Tag your requests to see cost by feature</h3>
                    <p className="text-gray-600 mb-6">
                      Add the X-Preto-Feature header to your API requests to track costs by feature
                    </p>
                    <div className="bg-gray-900 p-4 rounded-lg text-left mb-6">
                      <code className="text-sm text-gray-100 font-mono">"X-Preto-Feature": "your-feature-name"</code>
                    </div>
                    <Button variant="ghost" asChild>
                      <a href="/settings/api-keys" className="text-brand-primary hover:text-brand-primary-hover">
                        View Integration Guide →
                      </a>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="user" className="space-y-6">
            <Card className="border-gray-200 bg-white">
              <CardHeader>
                <CardTitle>Cost by User</CardTitle>
                <CardDescription>Per-user cost analysis</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{
                    cost: {
                      label: 'Cost',
                      color: 'hsl(var(--chart-1))',
                    },
                  }}
                  className="h-[300px]"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={userData}>
                      <XAxis dataKey="name" stroke="hsl(var(--gray-400))" fontSize={12} />
                      <YAxis stroke="hsl(var(--gray-400))" fontSize={12} />
                      <Tooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="cost" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card className="border-gray-200 bg-white">
              <CardHeader>
                <CardTitle>User Breakdown</CardTitle>
                <CardDescription>Detailed metrics by user</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User ID</TableHead>
                      <TableHead className="text-right">Requests</TableHead>
                      <TableHead className="text-right">Tokens</TableHead>
                      <TableHead className="text-right">Cost</TableHead>
                      <TableHead className="text-right">% of Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {userData.map((user) => (
                      <TableRow key={user.name}>
                        <TableCell className="font-medium">{user.name}</TableCell>
                        <TableCell className="text-right">{formatNumber(user.requests)}</TableCell>
                        <TableCell className="text-right">{formatNumber(user.tokens)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(user.cost)}</TableCell>
                        <TableCell className="text-right">{user.percentage.toFixed(1)}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="day">
            <Card className="border-gray-200 bg-white">
              <CardHeader>
                <CardTitle>Daily Usage</CardTitle>
                <CardDescription>Calendar view of daily spend</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-7 gap-2">
                  {dailyData.map((day) => (
                    <div
                      key={day.date}
                      className="aspect-square p-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 transition-colors"
                    >
                      <p className="text-xs text-gray-500 mb-1">
                        {new Date(day.date).getDate()}
                      </p>
                      <p className="text-sm font-semibold text-gray-900">{formatCurrency(day.total)}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="hour">
            <Card className="border-gray-200 bg-white">
              <CardHeader>
                <CardTitle>Hourly Distribution</CardTitle>
                <CardDescription>Peak usage identification</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{
                    requests: {
                      label: 'Requests',
                      color: 'hsl(var(--chart-1))',
                    },
                  }}
                  className="h-[400px]"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={hourlyData}>
                      <XAxis 
                        dataKey="hour" 
                        stroke="hsl(var(--gray-400))" 
                        fontSize={12}
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis 
                        stroke="hsl(var(--gray-400))" 
                        fontSize={12}
                      />
                      <Tooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="requests" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* More Filters Dialog */}
        <Dialog open={showMoreFilters} onOpenChange={setShowMoreFilters}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Advanced Filters</DialogTitle>
              <DialogDescription>
                Apply additional filters to refine your usage analysis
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
                    value={filters.costMin}
                    onChange={(e) => setFilters({ ...filters, costMin: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="costMax">Max Cost ($)</Label>
                  <Input
                    id="costMax"
                    type="number"
                    placeholder="100.00"
                    value={filters.costMax}
                    onChange={(e) => setFilters({ ...filters, costMax: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="feature">Feature Tag</Label>
                <Input
                  id="feature"
                  placeholder="e.g., chat-completion"
                  value={filters.feature}
                  onChange={(e) => setFilters({ ...filters, feature: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="userId">User ID</Label>
                <Input
                  id="userId"
                  placeholder="e.g., user_abc123"
                  value={filters.userId}
                  onChange={(e) => setFilters({ ...filters, userId: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setFilters({ costMin: '', costMax: '', feature: '', userId: '' });
              }}>
                Clear All
              </Button>
              <Button onClick={() => setShowMoreFilters(false)}>
                Apply Filters
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
