import { ReactNode, useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  LayoutDashboard,
  Lightbulb,
  FileText,
  Bell,
  Settings,
  ExternalLink,
  Menu,
  LogOut,
  User,
  ChevronUp,
  ChevronDown,
  Building2,
  Check,
  Telescope,
  PanelLeftClose,
  PanelLeft,
  ArrowUpRight,
  Zap,
  Shield,
  Terminal,
} from 'lucide-react';
import { getRecommendationsSummary, getBillingInfo } from '@/services/api';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import WorkspaceSwitcher from '@/components/common/WorkspaceSwitcher';
import { NotificationBell } from '@/components/NotificationBell';
import { useNotifications } from '@/hooks/useNotifications';
import { useDeveloperProfile } from '@/hooks/useDeveloper';

interface AppLayoutProps {
  children: ReactNode;
}

interface NavItem {
  name: string;
  href: string;
  icon: typeof LayoutDashboard;
  badge?: string;
  external?: boolean;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const baseNavGroups: NavGroup[] = [
  {
    label: 'CORE',
    items: [
      { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { name: 'Request Logs', href: '/logs', icon: FileText },
    ],
  },
  {
    label: 'INTELLIGENCE',
    items: [
      { name: 'Recommendations', href: '/recommendations', icon: Lightbulb },
      { name: 'Cost Insights', href: '/cost-insights', icon: Telescope, badge: 'Beta' },
      { name: 'Alerts', href: '/alerts', icon: Bell },
      { name: 'PII Audit', href: '/pii-audit', icon: Shield },
    ],
  },
];

const developerNavGroup: NavGroup = {
  label: 'DEVELOPER',
  items: [
    { name: 'Dev Dashboard', href: '/developer', icon: Terminal },
  ],
};

const bottomNavGroups: NavGroup[] = [
  {
    label: 'ACCOUNT',
    items: [
      { name: 'Settings', href: '/settings/general', icon: Settings },
      { name: 'Docs', href: 'https://docs.preto.ai', icon: ExternalLink, external: true },
    ],
  },
];

function Sidebar({ collapsed, onToggleCollapse }: { collapsed: boolean; onToggleCollapse?: () => void }) {
  const location = useLocation();
  const { profile, workspace, signOut } = useAuth();
  const navigate = useNavigate();
  const [userPopoverOpen, setUserPopoverOpen] = useState(false);
  const { unreadCount } = useNotifications();
  const { update: updateDeveloperProfile } = useDeveloperProfile();
  const [activeRecommendationsCount, setActiveRecommendationsCount] = useState(0);
  const [billingInfo, setBillingInfo] = useState({
    plan: 'Free Plan',
    usage: 0,
    limit: 10000,
  });

  // Fetch recommendations summary
  useEffect(() => {
    const fetchRecommendations = async () => {
      try {
        const summary = await getRecommendationsSummary();
        setActiveRecommendationsCount(summary.active_count);
      } catch (error) {
        console.error('Failed to fetch recommendations summary:', error);
      }
    };
    fetchRecommendations();
  }, []);

  // Fetch billing info
  useEffect(() => {
    const fetchBilling = async () => {
      try {
        const info = await getBillingInfo();
        setBillingInfo({
          plan: info.plan === 'free' ? 'Free Plan' : info.plan === 'pro' ? 'Pro Plan' : info.plan === 'scale' ? 'Scale Plan' : 'Business Plan',
          usage: info.usage,
          limit: info.limit,
        });
      } catch (error) {
        console.error('Failed to fetch billing info:', error);
      }
    };
    fetchBilling();
  }, []);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const getInitials = () => {
    if (!profile?.email) return 'U';
    const email = String(profile.email);
    return email.charAt(0).toUpperCase();
  };

  const getUserName = () => {
    if (!profile?.email) return 'User';
    const email = String(profile.email);
    const username = email.split('@')[0];
    return username.charAt(0).toUpperCase() + username.slice(1);
  };

  // Build nav groups — add DEVELOPER group for developer/both onboarding modes
  const onboardingMode = sessionStorage.getItem('onboarding_mode') || (profile as any)?.onboarding_mode;
  const showDeveloperNav = onboardingMode === 'developer' || onboardingMode === 'both';
  const navGroups: NavGroup[] = showDeveloperNav
    ? [...baseNavGroups, developerNavGroup]
    : baseNavGroups;

  // Calculate usage data from billing info
  const usage = {
    used: billingInfo.usage,
    limit: billingInfo.limit,
    remaining: billingInfo.limit - billingInfo.usage,
    percentage: billingInfo.limit > 0 ? Math.round((billingInfo.usage / billingInfo.limit) * 100) : 0,
    plan: billingInfo.plan,
  };

  const renderNavItem = (item: NavItem, badgeCount: number = 0, badgeVariant: 'destructive' | 'default' = 'default') => {
    const isActive = item.external
      ? false
      : item.name === 'Settings'
      ? location.pathname.startsWith('/settings')
      : location.pathname === item.href || location.pathname.startsWith(item.href + '/');

    const content = (
      <>
        {isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-sidebar-primary rounded-r" />}
        <item.icon className="w-5 h-5 shrink-0" />
        {!collapsed && (
          <>
            <span className="flex-1">{item.name}</span>
            {item.external && <ArrowUpRight className="w-3 h-3 text-sidebar-foreground/40" />}
            {item.badge && (
              <Badge variant="secondary" className="ml-auto text-[10px] h-5 px-1.5 rounded-full bg-brand-primary/10 text-brand-primary font-medium">
                {item.badge}
              </Badge>
            )}
            {badgeCount > 0 && (
              <Badge variant={badgeVariant} className="ml-auto text-[10px] h-5 px-1.5 rounded-full font-medium">
                {badgeCount > 9 ? '9+' : badgeCount}
              </Badge>
            )}
          </>
        )}
        {collapsed && badgeCount > 0 && (
          <div className="absolute top-1 right-1 w-2 h-2 rounded-full bg-destructive" />
        )}
      </>
    );

    const className = `flex items-center ${collapsed ? 'justify-center' : 'space-x-3'} px-3 py-2 rounded-md text-sm transition-colors relative ${
      isActive
        ? 'bg-sidebar-accent text-sidebar-primary font-medium'
        : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground'
    }`;

    if (item.external) {
      return (
        <a
          key={item.name}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          className={className}
        >
          {content}
        </a>
      );
    }

    return (
      <Link key={item.name} to={item.href} className={className}>
        {content}
      </Link>
    );
  };

  const renderNavItemWithTooltip = (item: NavItem, badgeCount: number = 0, badgeVariant: 'destructive' | 'default' = 'default') => {
    if (!collapsed) {
      return renderNavItem(item, badgeCount, badgeVariant);
    }

    return (
      <TooltipProvider key={item.name} delayDuration={0}>
        <Tooltip>
          <TooltipTrigger asChild>
            {renderNavItem(item, badgeCount, badgeVariant)}
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={8}>
            {item.name}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  };

  return (
    <div className={`flex flex-col h-full bg-sidebar-background border-r border-sidebar-border transition-all duration-200 relative ${collapsed ? 'w-16' : 'w-64'}`}>
      {/* Logo */}
      <div className={`p-4 border-b border-sidebar-border flex items-center ${collapsed ? 'justify-center' : 'justify-between px-6'}`}>
        <Link to="/dashboard" className="flex items-center space-x-2">
          <img src="/images/logo/logo-icon.svg" alt="" className="w-8 h-8" />
          {!collapsed && <span className="text-xl font-bold text-sidebar-foreground">Preto.ai</span>}
        </Link>
        {!collapsed && (
          <div className="hidden lg:flex items-center gap-1">
            <NotificationBell />
            {onToggleCollapse && (
              <TooltipProvider delayDuration={0}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={onToggleCollapse}
                      className="flex items-center justify-center w-8 h-8 rounded-md text-sidebar-foreground/40 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
                    >
                      <PanelLeftClose className="w-4 h-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" sideOffset={4}>
                    Collapse sidebar
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        )}
      </div>

      {/* Collapsed: Notification + Expand toggle */}
      {collapsed && (
        <div className="flex flex-col items-center gap-1 px-2 py-3 border-b border-sidebar-border">
          <TooltipProvider delayDuration={0}>
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <NotificationBell />
                </div>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={8}>
                Notifications
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          {onToggleCollapse && (
            <TooltipProvider delayDuration={0}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={onToggleCollapse}
                    aria-label="Expand sidebar"
                    className="flex items-center justify-center w-10 h-10 rounded-md text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
                  >
                    <PanelLeft className="w-5 h-5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={8}>
                  Expand sidebar
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
      )}

      {/* Workspace Switcher — top of sidebar */}
      {!collapsed && (
        <div className="px-4 pt-3 pb-1">
          <WorkspaceSwitcher />
        </div>
      )}

      {/* Collapsed: Workspace initial */}
      {collapsed && (
        <div className="px-2 py-2 flex justify-center">
          <TooltipProvider delayDuration={0}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  to="/settings/general"
                  className="flex items-center justify-center w-10 h-10 rounded-lg bg-sidebar-accent text-sidebar-foreground/70 hover:bg-sidebar-accent/80 transition-colors"
                >
                  <Building2 className="w-4 h-4" />
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={8}>
                {workspace?.name || 'Workspace'}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-4 overflow-y-auto">
        {navGroups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="text-[11px] font-semibold text-muted-foreground tracking-wider uppercase px-3 mb-2">{group.label}</p>
            )}
            {collapsed && <div className="h-px bg-sidebar-border mx-2 mb-2" />}
            <div className="space-y-1">
              {group.items.map((item) => {
                let badgeCount = 0;
                let badgeVariant: 'destructive' | 'default' = 'default';
                if (item.name === 'Alerts' && unreadCount > 0) {
                  badgeCount = unreadCount;
                  badgeVariant = 'destructive';
                } else if (item.name === 'Recommendations' && activeRecommendationsCount > 0) {
                  badgeCount = activeRecommendationsCount;
                  badgeVariant = 'default';
                }
                return renderNavItemWithTooltip(item, badgeCount, badgeVariant);
              })}
            </div>
          </div>
        ))}

        {/* Account Section */}
        {bottomNavGroups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="text-[11px] font-semibold text-muted-foreground tracking-wider uppercase px-3 mb-2">{group.label}</p>
            )}
            {collapsed && <div className="h-px bg-sidebar-border mx-2 mb-2" />}
            <div className="space-y-1">
              {group.items.map((item) => renderNavItemWithTooltip(item))}
            </div>
          </div>
        ))}
      </nav>

      {/* Usage Widget (only when expanded) */}
      {!collapsed && billingInfo.plan === 'Free Plan' && (
        <div className="px-4 pb-3">
          <div className="bg-sidebar-accent/50 border border-sidebar-border rounded-lg p-3 overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-sidebar-foreground/70">API Requests</span>
              <span className="text-xs text-sidebar-foreground/50 tabular-nums">{usage.percentage}%</span>
            </div>
            <div className="w-full bg-sidebar-border rounded-full h-1.5 mb-2" style={{ overflow: 'hidden' }}>
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  usage.percentage > 80 ? 'bg-red-500' : usage.percentage > 50 ? 'bg-yellow-500' : 'bg-brand-primary'
                }`}
                style={{ width: `${Math.min(usage.percentage, 100)}%`, maxWidth: '100%' }}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-sidebar-foreground/50 tabular-nums">
                {usage.used.toLocaleString()} / {usage.limit.toLocaleString()}
              </span>
              <Link
                to="/settings/billing"
                className="text-xs font-medium text-brand-primary hover:underline flex items-center gap-1 shrink-0"
              >
                <Zap className="w-3 h-3" />
                Upgrade
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Mode Switcher */}
      <div className="px-3 pb-1">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start gap-2 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
              aria-label="Switch dashboard mode"
            >
              <Terminal className="h-4 w-4 shrink-0" />
              {!collapsed && (
                <>
                  <span className="text-xs">
                    Mode: {onboardingMode === 'developer' ? 'Developer' : onboardingMode === 'both' ? 'Both' : 'Production'}
                  </span>
                  <ChevronDown className="h-3 w-3 ml-auto" />
                </>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="end">
            <DropdownMenuItem
              onClick={async () => {
                await updateDeveloperProfile({ onboarding_mode: 'developer' });
                sessionStorage.setItem('onboarding_mode', 'developer');
                window.location.reload();
              }}
            >
              Developer
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={async () => {
                await updateDeveloperProfile({ onboarding_mode: 'app' });
                sessionStorage.setItem('onboarding_mode', 'app');
                window.location.reload();
              }}
            >
              Production
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={async () => {
                await updateDeveloperProfile({ onboarding_mode: 'both' });
                sessionStorage.setItem('onboarding_mode', 'both');
                window.location.reload();
              }}
            >
              Both
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* User Section at Bottom */}
      <div className={`p-3 border-t border-sidebar-border ${collapsed ? 'flex flex-col items-center gap-2' : ''}`}>
        <Popover open={userPopoverOpen} onOpenChange={setUserPopoverOpen}>
          <PopoverTrigger asChild>
            <button className={`w-full flex items-center ${collapsed ? 'justify-center' : 'space-x-3'} px-2 py-2 rounded-md hover:bg-sidebar-accent transition-colors`}>
              <Avatar className="w-9 h-9 shrink-0">
                <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground text-sm font-medium">
                  {getInitials()}
                </AvatarFallback>
              </Avatar>
              {!collapsed && (
                <>
                  <div className="flex-1 text-left min-w-0">
                    <p className="text-sm font-medium text-sidebar-foreground truncate">
                      {getUserName()}
                    </p>
                    <p className="text-xs text-sidebar-foreground/60 truncate">
                      {profile?.email ? String(profile.email) : ''}
                    </p>
                  </div>
                  <ChevronUp className="w-4 h-4 text-sidebar-foreground/40 shrink-0" />
                </>
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-64 p-0" align="end" side="top">
            {/* Workspace Section */}
            <div className="p-3">
              <p className="text-xs font-medium text-gray-500 mb-2">WORKSPACE</p>
              <div className="flex items-center space-x-2 p-2 rounded-md bg-gray-50">
                <div className="w-8 h-8 rounded bg-brand-primary flex items-center justify-center flex-shrink-0">
                  <Building2 className="w-4 h-4 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate" title={workspace?.name || 'My Workspace'}>
                    {workspace?.name || 'My Workspace'}
                  </p>
                  <Badge variant="secondary" className="mt-1 text-xs capitalize bg-gray-100 text-gray-600 hover:bg-gray-100">
                    {String(profile?.role || 'viewer')}
                  </Badge>
                </div>
                <Check className="w-4 h-4 text-brand-primary flex-shrink-0" />
              </div>
            </div>

            <Separator />

            {/* Usage */}
            <div className="p-3">
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-xs font-medium text-gray-500">API REQUESTS</p>
                <span className="text-xs text-gray-400">{usage.plan}</span>
              </div>
              <div className="flex items-baseline space-x-1 mb-1.5">
                <span className="text-sm font-semibold text-gray-900">{usage.used.toLocaleString()}</span>
                <span className="text-xs text-gray-400">/ {usage.limit.toLocaleString()}</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden mb-1.5">
                <div
                  className="bg-brand-primary h-full rounded-full transition-all duration-500"
                  style={{ width: `${usage.percentage}%` }}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">{usage.percentage}% used</span>
                <button
                  onClick={() => {
                    navigate('/settings/billing');
                    setUserPopoverOpen(false);
                  }}
                  className="text-xs font-medium text-brand-primary hover:underline"
                >
                  Upgrade
                </button>
              </div>
            </div>

            <Separator />

            {/* User Actions */}
            <div className="p-1">
              <button
                onClick={() => {
                  navigate('/settings');
                  setUserPopoverOpen(false);
                }}
                className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md transition-colors"
              >
                <User className="w-4 h-4" />
                <span>Profile Settings</span>
              </button>
              <button
                onClick={() => {
                  navigate('/settings');
                  setUserPopoverOpen(false);
                }}
                className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md transition-colors"
              >
                <Settings className="w-4 h-4" />
                <span>Settings</span>
              </button>
            </div>

            <Separator />

            <div className="p-1">
              <button
                onClick={handleSignOut}
                className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out</span>
              </button>
            </div>

            {/* Version in popover footer */}
            <Separator />
            <div className="px-3 py-2">
              <p className="text-xs text-gray-400">Version 1.0.0</p>
            </div>
          </PopoverContent>
        </Popover>

        {/* Version — subtle, always visible */}
        {!collapsed && (
          <p className="text-[10px] text-sidebar-foreground/30 text-center mt-2">v1.0.0</p>
        )}
      </div>
    </div>
  );
}

export default function AppLayout({ children }: AppLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    // Persist collapsed state
    return localStorage.getItem('preto_sidebar_collapsed') === 'true';
  });

  const toggleCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('preto_sidebar_collapsed', String(next));
      return next;
    });
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:block shrink-0 transition-all duration-200 ${sidebarCollapsed ? 'w-16' : 'w-64'}`}>
        <Sidebar collapsed={sidebarCollapsed} onToggleCollapse={toggleCollapse} />
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile Header - Only for mobile menu trigger */}
        <header className="h-16 border-b border-border bg-background flex items-center px-4 shrink-0 lg:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-64">
              <Sidebar collapsed={false} />
            </SheetContent>
          </Sheet>
          <div className="flex-1 flex justify-center">
            <span className="text-lg font-bold text-foreground">Preto.ai</span>
          </div>
          <NotificationBell />
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto bg-background">
          {children}
        </main>
      </div>
    </div>
  );
}
