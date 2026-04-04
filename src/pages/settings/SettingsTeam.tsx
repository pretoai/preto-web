import { useState, useEffect } from 'react';
import { usePostHog } from 'posthog-js/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Events } from '@/lib/analytics/events';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, Trash2, Copy, Link2, AlertTriangle, ShieldAlert, ChevronDown, ChevronUp } from 'lucide-react';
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
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ErrorMessage from '@/components/common/ErrorMessage';
import type { Profile, UserRole } from '@/types';
import {
  getTeamMembers,
  removeTeamMember,
  updateTeamMemberRole,
  getInviteLink,
  createInviteLink,
  revokeInviteLink,
  transferOwnership,
} from '@/services/api';

interface InviteLinkData {
  token: string;
  url: string;
  expires_at: string;
  max_uses: number;
  role: UserRole;
}

export default function SettingsTeam() {
  const { toast } = useToast();
  const { profile } = useAuth();
  const ph = usePostHog();
  const [members, setMembers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Invite link state
  const [inviteLink, setInviteLink] = useState<InviteLinkData | null>(null);
  const [loadingInviteLink, setLoadingInviteLink] = useState(false);
  const [showGenerateLinkDialog, setShowGenerateLinkDialog] = useState(false);
  const [linkFormData, setLinkFormData] = useState({
    expires_in_days: 7,
    max_uses: 100,
    role: 'viewer' as UserRole,
  });

  // Remove member state
  const [memberToRemove, setMemberToRemove] = useState<Profile | null>(null);
  const [removing, setRemoving] = useState(false);

  // Role permissions collapse state
  const [showRolePermissions, setShowRolePermissions] = useState(false);

  // Transfer ownership state
  const [showTransferDialog, setShowTransferDialog] = useState(false);
  const [transferTargetId, setTransferTargetId] = useState<string>('');
  const [transferring, setTransferring] = useState(false);

  const isOwner = profile?.role === 'owner';
  const isAdminOrOwner = profile?.role === 'admin' || profile?.role === 'owner';

  useEffect(() => {
    fetchTeamMembers();
    if (isAdminOrOwner) {
      fetchInviteLink();
    }
  }, [isAdminOrOwner]);

  const fetchTeamMembers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getTeamMembers();
      setMembers(data);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };

  const fetchInviteLink = async () => {
    try {
      setLoadingInviteLink(true);
      const data = await getInviteLink();
      setInviteLink(data);
    } catch (err) {
      // Link might not exist yet, that's ok
      setInviteLink(null);
    } finally {
      setLoadingInviteLink(false);
    }
  };

  const handleGenerateLink = async () => {
    try {
      const result = await createInviteLink(linkFormData);
      ph?.capture(Events.TEAM_MEMBER_INVITED, { role: linkFormData.role });
      setInviteLink({
        token: result.token,
        url: result.url,
        expires_at: result.expires_at,
        max_uses: linkFormData.max_uses,
        role: linkFormData.role,
      });
      setShowGenerateLinkDialog(false);
      toast({
        title: 'Invite link generated',
        description: 'Share this link with people you want to invite.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to generate invite link',
        variant: 'destructive',
      });
    }
  };

  const handleRevokeLink = async () => {
    try {
      await revokeInviteLink();
      setInviteLink(null);
      toast({
        title: 'Invite link revoked',
        description: 'The invite link has been disabled.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to revoke invite link',
        variant: 'destructive',
      });
    }
  };

  const handleRoleChange = async (memberId: string, newRole: UserRole) => {
    // Can't change owner role here - must use transfer ownership
    const member = members.find(m => m.id === memberId);
    if (member?.role === 'owner') {
      toast({
        title: 'Cannot change owner role',
        description: 'Use the "Transfer Ownership" section to transfer ownership.',
        variant: 'destructive',
      });
      return;
    }

    try {
      await updateTeamMemberRole(memberId, newRole);
      ph?.capture(Events.TEAM_MEMBER_ROLE_UPDATED, { member_id: memberId, role: newRole });
      setMembers(prevMembers =>
        prevMembers.map(m => (m.id === memberId ? { ...m, role: newRole } : m))
      );
      toast({
        title: 'Role updated',
        description: 'Team member role has been changed.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update member role',
        variant: 'destructive',
      });
    }
  };

  const handleRemoveMember = async () => {
    if (!memberToRemove) return;

    setRemoving(true);
    try {
      await removeTeamMember(memberToRemove.id);
      ph?.capture(Events.TEAM_MEMBER_REMOVED, { member_id: memberToRemove.id });
      setMembers(prevMembers => prevMembers.filter(m => m.id !== memberToRemove.id));
      setMemberToRemove(null);
      toast({
        title: 'Member removed',
        description: `${memberToRemove.email} has been removed from the workspace.`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to remove member',
        variant: 'destructive',
      });
    } finally {
      setRemoving(false);
    }
  };

  const handleTransferOwnership = async () => {
    if (!transferTargetId) return;

    setTransferring(true);
    try {
      await transferOwnership(transferTargetId);
      ph?.capture(Events.OWNERSHIP_TRANSFERRED, { new_owner_id: transferTargetId });
      toast({
        title: 'Ownership transferred',
        description: 'You have successfully transferred ownership. Your role is now Admin.',
      });
      setShowTransferDialog(false);
      setTransferTargetId('');
      // Refresh to see updated roles
      await fetchTeamMembers();
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to transfer ownership',
        variant: 'destructive',
      });
    } finally {
      setTransferring(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied!',
      description: 'Invite link copied to clipboard',
    });
  };

  const formatDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '—';
    return date.toLocaleDateString();
  };

  const getExpiryDisplay = (expiresAt: string) => {
    const date = new Date(expiresAt);
    const now = new Date();
    const daysRemaining = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (daysRemaining < 0) return 'Expired';
    if (daysRemaining === 0) return 'Expires today';
    if (daysRemaining === 1) return 'Expires tomorrow';
    return `Expires in ${daysRemaining} days`;
  };

  if (loading) {
    return (
      <div className="py-12">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return <ErrorMessage message={error.message} onRetry={fetchTeamMembers} />;
  }

  return (
    <div className="space-y-6">
      {/* Shareable Invite Link */}
      {isAdminOrOwner && (
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Link2 className="w-5 h-5" />
              Shareable Invite Link
            </CardTitle>
            <CardDescription>
              Generate a link to invite multiple people at once
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingInviteLink ? (
              <div className="py-8">
                <LoadingSpinner />
              </div>
            ) : inviteLink ? (
              <div className="space-y-4">
                <div className="flex items-start space-x-4">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <code className="flex-1 bg-muted px-3 py-2 rounded border border-border text-sm break-all">
                        {inviteLink.url}
                      </code>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => copyToClipboard(inviteLink.url)}
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>{getExpiryDisplay(inviteLink.expires_at)}</span>
                      <span>•</span>
                      <span>{inviteLink.max_uses} max uses</span>
                      <span>•</span>
                      <Badge variant="secondary" className="capitalize">
                        {inviteLink.role} role
                      </Badge>
                    </div>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleRevokeLink}
                  >
                    Revoke Link
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <Link2 className="w-8 h-8 text-muted-foreground opacity-40" />
                <div>
                  <p className="text-sm font-medium text-foreground">No active invite link</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Generate a link to invite multiple people to your workspace at once.
                  </p>
                </div>
                <Dialog open={showGenerateLinkDialog} onOpenChange={setShowGenerateLinkDialog}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="mt-1">
                      <Plus className="w-4 h-4 mr-2" />
                      Generate Invite Link
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Generate Invite Link</DialogTitle>
                      <DialogDescription>
                        Create a shareable link for inviting multiple people
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="expires">Expires In</Label>
                        <Select
                          value={String(linkFormData.expires_in_days)}
                          onValueChange={(v) =>
                            setLinkFormData({ ...linkFormData, expires_in_days: Number(v) })
                          }
                        >
                          <SelectTrigger id="expires">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1">1 day</SelectItem>
                            <SelectItem value="7">7 days</SelectItem>
                            <SelectItem value="30">30 days</SelectItem>
                            <SelectItem value="90">90 days</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="max-uses">Maximum Uses</Label>
                        <Select
                          value={String(linkFormData.max_uses)}
                          onValueChange={(v) =>
                            setLinkFormData({ ...linkFormData, max_uses: Number(v) })
                          }
                        >
                          <SelectTrigger id="max-uses">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="10">10 uses</SelectItem>
                            <SelectItem value="25">25 uses</SelectItem>
                            <SelectItem value="50">50 uses</SelectItem>
                            <SelectItem value="100">100 uses</SelectItem>
                            <SelectItem value="999">Unlimited</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="link-role">Default Role</Label>
                        <Select
                          value={linkFormData.role}
                          onValueChange={(v) =>
                            setLinkFormData({ ...linkFormData, role: v as UserRole })
                          }
                        >
                          <SelectTrigger id="link-role">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="viewer">Viewer - Read-only access</SelectItem>
                            <SelectItem value="admin">Admin - Manage team and alerts</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setShowGenerateLinkDialog(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleGenerateLink}>Generate Link</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Team Members */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Team Members</CardTitle>
          <CardDescription>Manage who has access to your workspace</CardDescription>
        </CardHeader>
        <CardContent>
          {members.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((member) => {
                  const isCurrentUser = member.id === profile?.id;
                  const isMemberOwner = member.role === 'owner';

                  return (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">
                        {member.email}
                        {isCurrentUser && (
                          <Badge variant="secondary" className="ml-2 text-xs">
                            You
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {isAdminOrOwner && !isMemberOwner && !isCurrentUser ? (
                          <Select
                            value={member.role}
                            onValueChange={(v) => handleRoleChange(member.id, v as UserRole)}
                          >
                            <SelectTrigger className="w-[140px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="viewer">Viewer</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <Badge variant="outline" className="capitalize">
                            {member.role}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {isMemberOwner
                          ? <span className="text-xs italic">Workspace owner</span>
                          : formatDate(member.created_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        {isAdminOrOwner && !isMemberOwner && !isCurrentUser ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setMemberToRemove(member)}
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Remove
                          </Button>
                        ) : isCurrentUser ? (
                          <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">You</span>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <p>No team members found</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Transfer Ownership (Owner only) */}
      {isOwner && members.length > 1 && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="w-5 h-5" />
              Transfer Ownership
            </CardTitle>
            <CardDescription>
              Transfer ownership of this workspace to another member
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Alert className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                This action cannot be undone. You will become an admin and lose access to billing and ownership controls.
              </AlertDescription>
            </Alert>
            <Dialog open={showTransferDialog} onOpenChange={setShowTransferDialog}>
              <DialogTrigger asChild>
                <Button variant="destructive">Transfer Ownership</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Transfer Ownership</DialogTitle>
                  <DialogDescription>
                    Select a team member to become the new owner of this workspace.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="new-owner">New Owner</Label>
                    <Select value={transferTargetId} onValueChange={setTransferTargetId}>
                      <SelectTrigger id="new-owner">
                        <SelectValue placeholder="Select a team member" />
                      </SelectTrigger>
                      <SelectContent>
                        {members
                          .filter(m => m.id !== profile?.id && m.role !== 'owner')
                          .map(member => (
                            <SelectItem key={member.id} value={member.id}>
                              {member.email} ({member.role})
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      After transfer, you will become an admin. The new owner will have full control including billing.
                    </AlertDescription>
                  </Alert>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowTransferDialog(false)}>
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={handleTransferOwnership}
                    disabled={!transferTargetId || transferring}
                  >
                    {transferring ? 'Transferring...' : 'Transfer Ownership'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      )}

      {/* Remove Member Confirmation Dialog */}
      <Dialog open={!!memberToRemove} onOpenChange={(open) => !open && setMemberToRemove(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Team Member</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove {memberToRemove?.email} from this workspace?
            </DialogDescription>
          </DialogHeader>
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              This member will immediately lose access to all workspace resources.
            </AlertDescription>
          </Alert>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMemberToRemove(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleRemoveMember}
              disabled={removing}
            >
              {removing ? 'Removing...' : 'Remove Member'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Role Descriptions — collapsible */}
      <div className="border border-border rounded-lg">
        <button
          onClick={() => setShowRolePermissions(!showRolePermissions)}
          className="flex items-center justify-between w-full px-6 py-4 text-left hover:bg-muted/50 transition-colors"
        >
          <div>
            <p className="text-sm font-medium">Role Permissions</p>
            <p className="text-xs text-muted-foreground">What each role can do</p>
          </div>
          {showRolePermissions ? (
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          )}
        </button>
        {showRolePermissions && (
          <div className="px-6 pb-4 pt-0 space-y-3 border-t border-border">
            <div className="flex items-start space-x-3 pt-3">
              <Badge variant="outline" className="mt-0.5">Viewer</Badge>
              <div>
                <p className="text-sm font-medium">Read-only access</p>
                <p className="text-xs text-muted-foreground">
                  View dashboards, usage data, and recommendations
                </p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <Badge variant="outline" className="mt-0.5">Admin</Badge>
              <div>
                <p className="text-sm font-medium">Full access except billing</p>
                <p className="text-xs text-muted-foreground">
                  Manage alerts, team members, API keys, and workspace settings
                </p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <Badge variant="outline" className="mt-0.5">Owner</Badge>
              <div>
                <p className="text-sm font-medium">Complete access</p>
                <p className="text-xs text-muted-foreground">
                  Full control including billing, subscription, and workspace deletion
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
