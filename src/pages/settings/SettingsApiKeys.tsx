import { useState, useEffect } from 'react';
import { usePostHog } from 'posthog-js/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Events } from '@/lib/analytics/events';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Copy, Plus, Trash2, CheckCircle, XCircle, Lock, AlertTriangle, DollarSign, Gauge, Zap, Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorMessage from '@/components/common/ErrorMessage';
import type { ApiKey, ProviderKey } from '@/types';
import { getApiKeys, createApiKey, revokeApiKey, getProviderKeys, createProviderKey, testProviderKey, deleteProviderKey } from '@/services/api';
import { API_CONFIG } from '@/config/api';

export default function SettingsApiKeys() {
  const { toast } = useToast();
  const { profile } = useAuth();
  const ph = usePostHog();
  const proxyUrl = API_CONFIG.proxyURL;
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [loadingApiKeys, setLoadingApiKeys] = useState(true);
  const [apiKeysError, setApiKeysError] = useState<Error | null>(null);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyValue, setNewKeyValue] = useState('');
  const [showNewKeyDialog, setShowNewKeyDialog] = useState(false);
  const [creatingKey, setCreatingKey] = useState(false);

  // Enhanced key fields (WS9)
  const [newKeyBudget, setNewKeyBudget] = useState('');
  const [newKeyTPM, setNewKeyTPM] = useState('');
  const [newKeyRPM, setNewKeyRPM] = useState('');
  const [newKeyModels, setNewKeyModels] = useState('');

  // Provider Keys state
  const [providerKeys, setProviderKeys] = useState<ProviderKey[]>([]);
  const [loadingProviderKeys, setLoadingProviderKeys] = useState(false);
  const [providerKeysError, setProviderKeysError] = useState<Error | null>(null);
  const [showNewProviderKeyDialog, setShowNewProviderKeyDialog] = useState(false);
  const [newProviderKeyData, setNewProviderKeyData] = useState({
    provider: 'openai' as 'openai' | 'anthropic' | 'nvidia' | 'google' | 'cohere' | 'elevenlabs' | 'deepgram',
    name: '',
    api_key: '',
  });
  const [newProviderKeyValue, setNewProviderKeyValue] = useState('');
  const [creatingProviderKey, setCreatingProviderKey] = useState(false);
  const [testingKeyId, setTestingKeyId] = useState<string | null>(null);

  // Role check - ADMIN or OWNER can view provider keys
  const isAdminOrOwner = profile?.role === 'admin' || profile?.role === 'owner';

  useEffect(() => {
    fetchApiKeys();
    if (isAdminOrOwner) {
      fetchProviderKeys();
    }
  }, [isAdminOrOwner]);

  const fetchApiKeys = async () => {
    try {
      setLoadingApiKeys(true);
      setApiKeysError(null);
      const keys = await getApiKeys();
      setApiKeys(keys);
    } catch (err) {
      setApiKeysError(err as Error);
    } finally {
      setLoadingApiKeys(false);
    }
  };

  const fetchProviderKeys = async () => {
    try {
      setLoadingProviderKeys(true);
      setProviderKeysError(null);
      const keys = await getProviderKeys();
      setProviderKeys(keys);
    } catch (err) {
      setProviderKeysError(err as Error);
    } finally {
      setLoadingProviderKeys(false);
    }
  };

  const handleCreateKey = async () => {
    if (!newKeyName) return;
    setCreatingKey(true);
    try {
      const options: {
        monthly_budget_usd?: number;
        tpm_limit?: number;
        rpm_limit?: number;
        allowed_models?: string[];
      } = {};
      if (newKeyBudget) options.monthly_budget_usd = parseFloat(newKeyBudget);
      if (newKeyTPM) options.tpm_limit = parseInt(newKeyTPM, 10);
      if (newKeyRPM) options.rpm_limit = parseInt(newKeyRPM, 10);
      if (newKeyModels.trim()) {
        options.allowed_models = newKeyModels.split(',').map(m => m.trim()).filter(Boolean);
      }

      const result = await createApiKey(newKeyName, Object.keys(options).length > 0 ? options : undefined);
      ph?.capture(Events.API_KEY_CREATED, { key_name: newKeyName });
      setNewKeyValue(result.api_key);
      setNewKeyName('');
      setNewKeyBudget('');
      setNewKeyTPM('');
      setNewKeyRPM('');
      setNewKeyModels('');
      await fetchApiKeys();
      toast({
        title: 'API key created',
        description: "Make sure to copy your key now. You won't be able to see it again.",
      });
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to create API key', variant: 'destructive' });
    } finally {
      setCreatingKey(false);
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    try {
      await revokeApiKey(keyId);
      ph?.capture(Events.API_KEY_REVOKED, { key_id: keyId });
      await fetchApiKeys();
      toast({ title: 'API key revoked', description: 'This key can no longer be used.' });
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to revoke API key', variant: 'destructive' });
    }
  };

  const handleCreateProviderKey = async () => {
    if (!newProviderKeyData.name || !newProviderKeyData.api_key) return;

    setCreatingProviderKey(true);
    try {
      const result = await createProviderKey(newProviderKeyData);

      // Show the full key once
      setNewProviderKeyValue(newProviderKeyData.api_key);

      // Refresh the list
      await fetchProviderKeys();

      // Reset form
      setNewProviderKeyData({
        provider: 'openai',
        name: '',
        api_key: '',
      });

      toast({
        title: 'Provider key added',
        description: `${getProviderDisplayName(newProviderKeyData.provider)} key has been securely stored (AES-256 encrypted).`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to create provider key',
        variant: 'destructive',
      });
    } finally {
      setCreatingProviderKey(false);
    }
  };

  const handleTestProviderKey = async (keyId: string) => {
    setTestingKeyId(keyId);
    try {
      const result = await testProviderKey(keyId);

      if (result.valid) {
        toast({
          title: 'Key is valid',
          description: 'Successfully validated with the provider API.',
        });

        // Update key status in the list
        setProviderKeys(prevKeys =>
          prevKeys.map(key =>
            key.id === keyId
              ? { ...key, status: 'active' as const, last_tested_at: new Date().toISOString() }
              : key
          )
        );
      } else {
        toast({
          title: 'Key is invalid',
          description: 'Failed to validate with the provider API.',
          variant: 'destructive',
        });

        // Update key status to invalid
        setProviderKeys(prevKeys =>
          prevKeys.map(key =>
            key.id === keyId
              ? { ...key, status: 'invalid' as const, last_tested_at: new Date().toISOString() }
              : key
          )
        );
      }
    } catch (error) {
      toast({
        title: 'Test failed',
        description: error instanceof Error ? error.message : 'Failed to test provider key',
        variant: 'destructive',
      });
    } finally {
      setTestingKeyId(null);
    }
  };

  const handleDeleteProviderKey = async (keyId: string) => {
    try {
      await deleteProviderKey(keyId);
      setProviderKeys(prevKeys => prevKeys.filter(k => k.id !== keyId));
      toast({
        title: 'Provider key deleted',
        description: 'The key has been removed.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete provider key',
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

  const getProviderDisplayName = (provider: string) => {
    switch (provider) {
      case 'openai': return 'OpenAI';
      case 'anthropic': return 'Anthropic';
      case 'nvidia': return 'NVIDIA NIM';
      case 'google': return 'Google Gemini';
      case 'cohere': return 'Cohere';
      case 'elevenlabs': return 'ElevenLabs';
      case 'deepgram': return 'Deepgram';
      default: return provider;
    }
  };

  return (
    <div className="space-y-6">
      {/* Preto API Keys Management */}
      <Card className="border-border">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Preto API Keys</CardTitle>
              <CardDescription>Manage your Preto.ai API keys for accessing the proxy</CardDescription>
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

                    {/* Enhanced Key Settings (WS9) */}
                    <div className="border-t pt-4 space-y-3">
                      <p className="text-sm font-medium text-muted-foreground">Optional Limits</p>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label htmlFor="key-budget" className="text-xs flex items-center gap-1">
                            <DollarSign className="w-3 h-3" /> Monthly Budget (USD)
                          </Label>
                          <Input
                            id="key-budget"
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="e.g., 100.00"
                            value={newKeyBudget}
                            onChange={(e) => setNewKeyBudget(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="key-tpm" className="text-xs flex items-center gap-1">
                            <Zap className="w-3 h-3" /> TPM Limit
                          </Label>
                          <Input
                            id="key-tpm"
                            type="number"
                            min="0"
                            placeholder="e.g., 100000"
                            value={newKeyTPM}
                            onChange={(e) => setNewKeyTPM(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="key-rpm" className="text-xs flex items-center gap-1">
                            <Gauge className="w-3 h-3" /> RPM Limit
                          </Label>
                          <Input
                            id="key-rpm"
                            type="number"
                            min="0"
                            placeholder="e.g., 60"
                            value={newKeyRPM}
                            onChange={(e) => setNewKeyRPM(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="key-models" className="text-xs">Allowed Models (comma-separated)</Label>
                        <Input
                          id="key-models"
                          placeholder="e.g., gpt-4o, gpt-4o-mini, claude-3-5-sonnet-20241022"
                          value={newKeyModels}
                          onChange={(e) => setNewKeyModels(e.target.value)}
                        />
                      </div>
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
          {loadingApiKeys ? (
            <div className="py-12"><LoadingSpinner /></div>
          ) : apiKeysError ? (
            <ErrorMessage message={apiKeysError.message} onRetry={fetchApiKeys} />
          ) : apiKeys.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Key</TableHead>
                  <TableHead>Limits</TableHead>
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
                      <code className="text-sm">{key.key_prefix}...{key.hint}</code>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {key.monthly_budget_usd != null && (
                          <Badge variant="outline" className="text-xs">
                            <DollarSign className="w-3 h-3 mr-0.5" />${key.monthly_budget_usd}/mo
                          </Badge>
                        )}
                        {key.tpm_limit != null && (
                          <Badge variant="outline" className="text-xs">
                            <Zap className="w-3 h-3 mr-0.5" />{(key.tpm_limit / 1000).toFixed(0)}k TPM
                          </Badge>
                        )}
                        {key.rpm_limit != null && (
                          <Badge variant="outline" className="text-xs">
                            <Gauge className="w-3 h-3 mr-0.5" />{key.rpm_limit} RPM
                          </Badge>
                        )}
                        {key.allowed_models && key.allowed_models.length > 0 && (
                          <Badge variant="outline" className="text-xs">
                            {key.allowed_models.length} model{key.allowed_models.length > 1 ? 's' : ''}
                          </Badge>
                        )}
                        {!key.monthly_budget_usd && !key.tpm_limit && !key.rpm_limit && (!key.allowed_models || key.allowed_models.length === 0) && (
                          <span className="text-xs text-muted-foreground">No limits</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(key.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Badge variant={key.is_active ? 'default' : 'secondary'}>
                        {key.is_active ? 'active' : 'inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {key.is_active && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Revoke API key?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently revoke <strong>{key.name}</strong>. Any applications using this key will immediately lose access.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleRevokeKey(key.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Revoke Key
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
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

      {/* Stored Provider Keys */}
      <Card className="border-border">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                Stored Provider Keys
                <Lock className="w-4 h-4 text-muted-foreground" />
              </CardTitle>
              <CardDescription>
                Store your LLM provider API keys securely (AES-256 encrypted)
              </CardDescription>
            </div>
            {isAdminOrOwner && (
              <Dialog open={showNewProviderKeyDialog} onOpenChange={setShowNewProviderKeyDialog}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Provider Key
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Provider API Key</DialogTitle>
                    <DialogDescription>
                      Securely store your LLM provider API key. It will be encrypted with AES-256 encryption.
                    </DialogDescription>
                  </DialogHeader>
                  {newProviderKeyValue ? (
                    <div className="space-y-4">
                      <div className="bg-success/10 border border-success p-4 rounded-lg">
                        <p className="text-sm font-semibold mb-2">Your API key has been stored</p>
                        <div className="flex items-center space-x-2">
                          <code className="flex-1 bg-background px-3 py-2 rounded border border-border text-sm break-all">
                            {newProviderKeyValue}
                          </code>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => copyToClipboard(newProviderKeyValue)}
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                          This is the last time you'll see the full key. It's now encrypted in our database.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="provider">Provider</Label>
                        <Select
                          value={newProviderKeyData.provider}
                          onValueChange={(value) =>
                            setNewProviderKeyData({ ...newProviderKeyData, provider: value as 'openai' | 'anthropic' | 'nvidia' | 'google' | 'cohere' | 'elevenlabs' | 'deepgram' })
                          }
                        >
                          <SelectTrigger id="provider">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="openai">OpenAI</SelectItem>
                            <SelectItem value="anthropic">Anthropic</SelectItem>
                            <SelectItem value="nvidia">NVIDIA NIM</SelectItem>
                            <SelectItem value="google">Google Gemini</SelectItem>
                            <SelectItem value="cohere">Cohere</SelectItem>
                            <SelectItem value="elevenlabs">ElevenLabs</SelectItem>
                            <SelectItem value="deepgram">Deepgram</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="provider-key-name">Key Name</Label>
                        <Input
                          id="provider-key-name"
                          placeholder="e.g., Production OpenAI Key"
                          value={newProviderKeyData.name}
                          onChange={(e) =>
                            setNewProviderKeyData({ ...newProviderKeyData, name: e.target.value })
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="provider-api-key">API Key</Label>
                        <Input
                          id="provider-api-key"
                          type="password"
                          placeholder={
                            newProviderKeyData.provider === 'openai' ? 'sk-...' :
                            newProviderKeyData.provider === 'anthropic' ? 'sk-ant-...' :
                            newProviderKeyData.provider === 'nvidia' ? 'nvapi-...' :
                            newProviderKeyData.provider === 'elevenlabs' ? 'xi-...' :
                            'Enter API key'
                          }
                          value={newProviderKeyData.api_key}
                          onChange={(e) =>
                            setNewProviderKeyData({ ...newProviderKeyData, api_key: e.target.value })
                          }
                        />
                        <p className="text-xs text-muted-foreground">
                          Your key will be encrypted with AES-256 before storage
                        </p>
                      </div>
                    </div>
                  )}
                  <DialogFooter>
                    {newProviderKeyValue ? (
                      <Button onClick={() => {
                        setNewProviderKeyValue('');
                        setShowNewProviderKeyDialog(false);
                      }}>
                        Done
                      </Button>
                    ) : (
                      <>
                        <Button variant="outline" onClick={() => setShowNewProviderKeyDialog(false)}>
                          Cancel
                        </Button>
                        <Button
                          onClick={handleCreateProviderKey}
                          disabled={!newProviderKeyData.name || !newProviderKeyData.api_key || creatingProviderKey}
                        >
                          {creatingProviderKey ? 'Adding...' : 'Add Key'}
                        </Button>
                      </>
                    )}
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {!isAdminOrOwner ? (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Only workspace admins and owners can view and manage provider API keys.
              </AlertDescription>
            </Alert>
          ) : loadingProviderKeys ? (
            <div className="py-12">
              <LoadingSpinner />
            </div>
          ) : providerKeysError ? (
            <ErrorMessage message={providerKeysError.message} onRetry={fetchProviderKeys} />
          ) : providerKeys.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Provider</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Key Preview</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Tested</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {providerKeys.map((key) => (
                  <TableRow key={key.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-1.5">
                        {getProviderDisplayName(key.provider)}
                        {key.provider === 'google' && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Info size={14} className="text-gray-400 cursor-help shrink-0" />
                              </TooltipTrigger>
                              <TooltipContent className="max-w-[240px]">
                                <p>Gemini charges 2× for inputs exceeding 200K tokens (Pro and Flash models). Preto tracks this automatically.</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{key.name}</TableCell>
                    <TableCell>
                      <code className="text-sm">{key.key_preview}</code>
                    </TableCell>
                    <TableCell>
                      <Badge variant={key.status === 'active' ? 'default' : 'destructive'}>
                        {key.status === 'active' ? (
                          <>
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Valid
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3 h-3 mr-1" />
                            Invalid
                          </>
                        )}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {key.last_tested_at
                        ? new Date(key.last_tested_at).toLocaleDateString()
                        : 'Never'}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleTestProviderKey(key.id)}
                          disabled={testingKeyId === key.id}
                        >
                          {testingKeyId === key.id ? 'Testing...' : 'Test Key'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteProviderKey(key.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Lock className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
              <p>No provider keys stored yet</p>
              <p className="text-sm mt-1">
                Add your provider keys to store them securely
              </p>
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
          {[
            { label: 'OpenAI', path: '/openai' },
            { label: 'Anthropic', path: '/anthropic' },
            { label: 'NVIDIA NIM', path: '/nvidia' },
            { label: 'Google Gemini (native)', path: '/gemini' },
            { label: 'Google Gemini (OpenAI-compat)', path: '/gemini-openai' },
          ].map(({ label, path }) => {
            const endpoint = proxyUrl.replace('/openai', path);
            return (
              <div key={path} className="space-y-1">
                <Label>{label}</Label>
                <div className="flex items-center space-x-2">
                  <code className="flex-1 px-3 py-2 rounded border text-sm bg-muted border-border">
                    {endpoint}
                  </code>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => copyToClipboard(endpoint)}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Integration Guide */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Integration Guide</CardTitle>
          <CardDescription>Code examples for routing requests through Preto.ai</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="openai-python">
            <TabsList className="flex flex-wrap gap-1 h-auto">
              <TabsTrigger value="openai-python">OpenAI (Python)</TabsTrigger>
              <TabsTrigger value="openai-node">OpenAI (Node)</TabsTrigger>
              <TabsTrigger value="anthropic-python">Anthropic (Python)</TabsTrigger>
              <TabsTrigger value="nvidia-curl">NVIDIA (cURL)</TabsTrigger>
              <TabsTrigger value="gemini-openai-python">Gemini (Python)</TabsTrigger>
              <TabsTrigger value="gemini-native-curl">Gemini (cURL)</TabsTrigger>
            </TabsList>
            {[
              {
                value: 'openai-python',
                code: `from openai import OpenAI

client = OpenAI(
    base_url="${proxyUrl}",
    api_key="YOUR_OPENAI_KEY",
    default_headers={
        "X-Preto-Key": "YOUR_PRETO_KEY"
    }
)`,
              },
              {
                value: 'openai-node',
                code: `import OpenAI from 'openai';

const client = new OpenAI({
  baseURL: '${proxyUrl}',
  apiKey: 'YOUR_OPENAI_KEY',
  defaultHeaders: {
    'X-Preto-Key': 'YOUR_PRETO_KEY'
  }
});`,
              },
              {
                value: 'anthropic-python',
                code: `import anthropic

client = anthropic.Anthropic(
    base_url="${proxyUrl.replace('/openai', '/anthropic')}",
    api_key="YOUR_ANTHROPIC_KEY",
    default_headers={
        "X-Preto-Key": "YOUR_PRETO_KEY"
    }
)`,
              },
              {
                value: 'nvidia-curl',
                code: `curl ${proxyUrl.replace('/openai', '/nvidia')}/chat/completions \\
  -H "Authorization: Bearer YOUR_NVIDIA_KEY" \\
  -H "X-Preto-Key: YOUR_PRETO_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "meta/llama-3.1-8b-instruct", "messages": [...]}'`,
              },
              {
                value: 'gemini-openai-python',
                code: `from openai import OpenAI

# OpenAI-compatible endpoint — no code changes needed beyond base_url
client = OpenAI(
    api_key="YOUR_GEMINI_KEY",
    base_url="${proxyUrl.replace('/openai', '/gemini-openai')}",
    default_headers={"X-Preto-Key": "YOUR_PRETO_KEY"}
)

response = client.chat.completions.create(
    model="gemini-2.5-flash",
    messages=[{"role": "user", "content": "Parse this resume..."}]
)`,
              },
              {
                value: 'gemini-native-curl',
                code: `curl -X POST "${proxyUrl.replace('/openai', '/gemini')}/models/gemini-2.5-flash:generateContent" \\
  -H "x-goog-api-key: YOUR_GEMINI_KEY" \\
  -H "X-Preto-Key: YOUR_PRETO_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"contents":[{"parts":[{"text":"Parse this resume..."}]}]}'`,
              },
            ].map(({ value, code }) => (
              <TabsContent key={value} value={value} className="mt-4">
                <div className="relative">
                  <pre className="bg-muted p-4 pr-12 rounded-lg text-sm overflow-x-auto">
                    <code>{code}</code>
                  </pre>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-2 right-2 h-8 w-8"
                    onClick={() => copyToClipboard(code)}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
