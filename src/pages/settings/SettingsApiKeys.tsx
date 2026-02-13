import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Copy, Plus, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

// Hardcoded mock data
const mockApiKeys = [
  {
    id: '1',
    name: 'Production Key',
    key_preview: 'preto_sk_abc...xyz1',
    created_at: '2026-01-15T10:00:00Z',
    last_used_at: '2026-02-05T14:30:00Z',
    status: 'active' as const,
  },
  {
    id: '2',
    name: 'Development Key',
    key_preview: 'preto_sk_def...xyz2',
    created_at: '2026-01-20T11:00:00Z',
    last_used_at: '2026-02-04T09:15:00Z',
    status: 'active' as const,
  },
  {
    id: '3',
    name: 'Staging Key',
    key_preview: 'preto_sk_ghi...xyz3',
    created_at: '2026-02-01T08:00:00Z',
    last_used_at: null,
    status: 'active' as const,
  },
];

export default function SettingsApiKeys() {
  const { toast } = useToast();
  const [apiKeys, setApiKeys] = useState(mockApiKeys);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyValue, setNewKeyValue] = useState('');
  const [showNewKeyDialog, setShowNewKeyDialog] = useState(false);
  const [creatingKey, setCreatingKey] = useState(false);

  const handleCreateKey = async () => {
    if (!newKeyName) return;

    setCreatingKey(true);
    try {
      const keyValue = 'preto_sk_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      const keyPreview = keyValue.substring(0, 12) + '...' + keyValue.substring(keyValue.length - 4);

      const newKey = {
        id: String(apiKeys.length + 1),
        name: newKeyName,
        key_preview: keyPreview,
        created_at: new Date().toISOString(),
        last_used_at: null,
        status: 'active' as const,
      };
      setApiKeys([newKey, ...apiKeys]);
      setNewKeyValue(keyValue);
      setNewKeyName('');
      
      toast({
        title: 'API key created',
        description: 'Make sure to copy your key now. You won\'t be able to see it again.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create API key',
        variant: 'destructive',
      });
    } finally {
      setCreatingKey(false);
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    try {
      setApiKeys(apiKeys.filter(k => k.id !== keyId));
      toast({
        title: 'API key revoked',
        description: 'This key can no longer be used.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to revoke API key',
        variant: 'destructive',
      });
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied!',
      description: 'Text copied to clipboard',
    });
  };

  return (
    <div className="space-y-6">
      {/* API Keys Management */}
      <Card className="border-border">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>API Keys</CardTitle>
              <CardDescription>Manage your Preto.ai API keys</CardDescription>
            </div>
            <Dialog open={showNewKeyDialog} onOpenChange={setShowNewKeyDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Create New Key
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New API Key</DialogTitle>
                  <DialogDescription>
                    Give your API key a descriptive name to help you identify it later.
                  </DialogDescription>
                </DialogHeader>
                {newKeyValue ? (
                  <div className="space-y-4">
                    <div className="bg-success/10 border border-success p-4 rounded-lg">
                      <p className="text-sm font-semibold mb-2">Your new API key</p>
                      <div className="flex items-center space-x-2">
                        <code className="flex-1 bg-background px-3 py-2 rounded border border-border text-sm break-all">
                          {newKeyValue}
                        </code>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => copyToClipboard(newKeyValue)}
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        Make sure to copy your key now. You won't be able to see it again!
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="key-name">Key Name</Label>
                      <Input
                        id="key-name"
                        placeholder="e.g., Production API Key"
                        value={newKeyName}
                        onChange={(e) => setNewKeyName(e.target.value)}
                      />
                    </div>
                  </div>
                )}
                <DialogFooter>
                  {newKeyValue ? (
                    <Button onClick={() => {
                      setNewKeyValue('');
                      setShowNewKeyDialog(false);
                    }}>
                      Done
                    </Button>
                  ) : (
                    <>
                      <Button variant="outline" onClick={() => setShowNewKeyDialog(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleCreateKey} disabled={!newKeyName || creatingKey}>
                        {creatingKey ? 'Creating...' : 'Create Key'}
                      </Button>
                    </>
                  )}
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {apiKeys.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Key</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {apiKeys.map((key) => (
                  <TableRow key={key.id}>
                    <TableCell className="font-medium">{key.name}</TableCell>
                    <TableCell>
                      <code className="text-sm">{key.key_preview}</code>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(key.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Badge variant={key.status === 'active' ? 'default' : 'secondary'}>
                        {key.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {key.status === 'active' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRevokeKey(key.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <p>No API keys yet</p>
              <p className="text-sm mt-1">Create your first key to get started</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Proxy Endpoints */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Proxy Endpoints</CardTitle>
          <CardDescription>Use these endpoints to route your API calls through Preto.ai</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>OpenAI</Label>
            <div className="flex items-center space-x-2">
              <code className="flex-1 bg-muted px-3 py-2 rounded border border-border text-sm">
                https://proxy.preto.ai/v1/openai
              </code>
              <Button
                variant="outline"
                size="icon"
                onClick={() => copyToClipboard('https://proxy.preto.ai/v1/openai')}
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Anthropic</Label>
            <div className="flex items-center space-x-2">
              <code className="flex-1 bg-muted px-3 py-2 rounded border border-border text-sm">
                https://proxy.preto.ai/v1/anthropic
              </code>
              <Button
                variant="outline"
                size="icon"
                onClick={() => copyToClipboard('https://proxy.preto.ai/v1/anthropic')}
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Coming soon</p>
          </div>
        </CardContent>
      </Card>

      {/* Integration Guide */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Integration Guide</CardTitle>
          <CardDescription>Code examples for different languages</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="python">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="python">Python</TabsTrigger>
              <TabsTrigger value="nodejs">Node.js</TabsTrigger>
              <TabsTrigger value="curl">cURL</TabsTrigger>
              <TabsTrigger value="go">Go</TabsTrigger>
            </TabsList>
            <TabsContent value="python" className="mt-4">
              <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                <code>{`from openai import OpenAI

client = OpenAI(
    base_url="https://proxy.preto.ai/v1/openai",
    api_key="YOUR_OPENAI_KEY",
    default_headers={
        "X-Preto-Key": "YOUR_PRETO_KEY"
    }
)`}</code>
              </pre>
            </TabsContent>
            <TabsContent value="nodejs" className="mt-4">
              <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                <code>{`import OpenAI from 'openai';

const client = new OpenAI({
  baseURL: 'https://proxy.preto.ai/v1/openai',
  apiKey: 'YOUR_OPENAI_KEY',
  defaultHeaders: {
    'X-Preto-Key': 'YOUR_PRETO_KEY'
  }
});`}</code>
              </pre>
            </TabsContent>
            <TabsContent value="curl" className="mt-4">
              <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                <code>{`curl https://proxy.preto.ai/v1/openai/chat/completions \\
  -H "Authorization: Bearer YOUR_OPENAI_KEY" \\
  -H "X-Preto-Key: YOUR_PRETO_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "gpt-4", "messages": [...]}'`}</code>
              </pre>
            </TabsContent>
            <TabsContent value="go" className="mt-4">
              <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                <code>{`config := openai.DefaultConfig("YOUR_OPENAI_KEY")
config.BaseURL = "https://proxy.preto.ai/v1/openai"
config.HTTPClient.Transport = &headerTransport{
    Transport: http.DefaultTransport,
    Headers: map[string]string{
        "X-Preto-Key": "YOUR_PRETO_KEY",
    },
}
client := openai.NewClientWithConfig(config)`}</code>
              </pre>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
