import { ReactNode, useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  LayoutDashboard,
  BarChart3,
  Lightbulb,
  FileText,
  Bell,
  Settings,
  ExternalLink,
  Menu,
  LogOut,
  User,
  ChevronUp,
  Building2,
  Check,
  Telescope,
} from 'lucide-react';
import { getRecommendationsSummary, getBillingInfo } from '@/services/api';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import WorkspaceSwitcher from '@/components/common/WorkspaceSwitcher';
import { NotificationBell } from '@/components/NotificationBell';
import { useNotifications } from '@/hooks/useNotifications';

interface AppLayoutProps {
  children: ReactNode;
}

interface NavItem {
  name: string;
  href: string;
  icon: typeof LayoutDashboard;
  badge?: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: 'CORE',
    items: [
      { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { name: 'Usage Explorer', href: '/usage', icon: BarChart3 },
      { name: 'Request Logs', href: '/logs', icon: FileText },
    ],
  },
  {
    label: 'INTELLIGENCE',
    items: [
      { name: 'Recommendations', href: '/recommendations', icon: Lightbulb },
      { name: 'Cost Insights', href: '/cost-insights', icon: Telescope, badge: 'Beta' },
      { name: 'Alerts', href: '/alerts', icon: Bell },
    ],
  },
];

const bottomNav: NavItem[] = [
  { name: 'Settings', href: '/settings/general', icon: Settings },
];

function Sidebar() {
  const location = useLocation();
  const { profile, workspace, signOut } = useAuth();
  const navigate = useNavigate();
  const [userPopoverOpen, setUserPopoverOpen] = useState(false);
  const { unreadCount } = useNotifications();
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
          plan: info.plan === 'free' ? 'Free Plan' : info.plan === 'pro' ? 'Pro Plan' : 'Business Plan',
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

  // Calculate usage data from billing info
  const usage = {
    used: billingInfo.usage,
    limit: billingInfo.limit,
    remaining: billingInfo.limit - billingInfo.usage,
    percentage: billingInfo.limit > 0 ? Math.round((billingInfo.usage / billingInfo.limit) * 100) : 0,
    plan: billingInfo.plan,
  };

  return (
    <div className="flex flex-col h-full bg-sidebar-background border-r border-sidebar-border">
      {/* Logo */}
      <div className="p-6 border-b border-sidebar-border">
        <Link to="/dashboard" className="flex items-center space-x-2">
          <img src="/images/logo/logo-icon.svg" alt="" className="w-8 h-8" />
          <span className="text-xl font-bold text-sidebar-foreground">Preto.ai</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-4 overflow-y-auto">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="text-xs font-semibold text-muted-foreground tracking-wider px-3 mb-2">{group.label}</p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + '/');

                let badgeCount = 0;
                let badgeVariant: 'destructive' | 'default' = 'default';
                if (item.name === 'Alerts' && unreadCount > 0) {
                  badgeCount = unreadCount;
                  badgeVariant = 'destructive';
                } else if (item.name === 'Recommendations' && activeRecommendationsCount > 0) {
                  badgeCount = activeRecommendationsCount;
                  badgeVariant = 'default';
                }

                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`flex items-center space-x-3 px-3 py-2 rounded-md text-sm transition-colors relative ${
                      isActive
                        ? 'bg-sidebar-accent text-sidebar-primary font-medium'
                        : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground'
                    }`}
                  >
                    {isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-sidebar-primary rounded-r" />}
                    <item.icon className="w-5 h-5" />
                    <span className="flex-1">{item.name}</span>
                    {item.badge && (
                      <Badge variant="secondary" className="ml-auto text-xs h-5 px-2 bg-brand-primary/10 text-brand-primary">
                        {item.badge}
                      </Badge>
                    )}
                    {badgeCount > 0 && (
                      <Badge variant={badgeVariant} className="ml-auto text-xs h-5 px-2">
                        {badgeCount > 9 ? '9+' : badgeCount}
                      </Badge>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {/* Divider */}
        <div className="h-px bg-sidebar-border" />

        {/* Bottom nav */}
        <div className="space-y-1">
          {bottomNav.map((item) => {
            const activeBase = item.name === 'Settings' ? '/settings' : item.href;
            const isActive = location.pathname === item.href || location.pathname.startsWith(activeBase + '/');
            return (
              <Link
                key={item.name}
                to={item.href}
                className={`flex items-center space-x-3 px-3 py-2 rounded-md text-sm transition-colors relative ${
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-primary font-medium'
                    : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground'
                }`}
              >
                {isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-sidebar-primary rounded-r" />}
                <item.icon className="w-5 h-5" />
                <span>{item.name}</span>
              </Link>
            );
          })}
          <a
            href="https://docs.preto.ai"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center space-x-3 px-3 py-2 rounded-md text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors"
          >
            <ExternalLink className="w-5 h-5" />
            <span>Docs</span>
          </a>
        </div>
      </nav>

      {/* Usage Widget */}
      <div className="px-4 pb-4">
        <div className="bg-gradient-to-br from-brand-primary to-brand-primary-hover rounded-lg p-4 text-white">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-medium opacity-90">API Requests</p>
            <Badge variant="secondary" className="bg-white/20 text-white hover:bg-white/20 text-xs">
              {usage.plan}
            </Badge>
          </div>
          <div className="space-y-2">
            <div className="flex items-baseline space-x-1">
              <span className="text-2xl font-bold">{usage.used.toLocaleString()}</span>
              <span className="text-sm opacity-75">/ {usage.limit.toLocaleString()}</span>
            </div>
            <div className="w-full bg-white/20 rounded-full h-2 overflow-hidden">
              <div
                className="bg-white h-full rounded-full transition-all duration-500"
                style={{ width: `${usage.percentage}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="opacity-75">{usage.remaining.toLocaleString()} remaining</span>
              <span className="opacity-75">{usage.percentage}% used</span>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="w-full mt-3 bg-white/10 hover:bg-white/20 text-white border-white/20"
            onClick={() => navigate('/settings/billing')}
          >
            Upgrade Plan
          </Button>
        </div>
      </div>

      {/* Workspace Switcher */}
      <div className="px-4 pb-4">
        <WorkspaceSwitcher />
      </div>

      {/* User Section at Bottom */}
      <div className="p-4 border-t border-sidebar-border">
        <Popover open={userPopoverOpen} onOpenChange={setUserPopoverOpen}>
          <PopoverTrigger asChild>
            <button className="w-full flex items-center space-x-3 px-3 py-2 rounded-md hover:bg-sidebar-accent transition-colors">
              <Avatar className="w-9 h-9">
                <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground text-sm font-medium">
                  {getInitials()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-left min-w-0">
                <p className="text-sm font-medium text-sidebar-foreground truncate">
                  {getUserName()}
                </p>
                <p className="text-xs text-sidebar-foreground/60 truncate">
                  {profile?.email ? String(profile.email) : ''}
                </p>
              </div>
              <ChevronUp className="w-4 h-4 text-sidebar-foreground/40" />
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
                  <p className="text-sm font-medium text-gray-900 truncate">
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
          </PopoverContent>
        </Popover>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-sidebar-border">
        <p className="text-xs text-sidebar-foreground/40 text-center">
          Version 1.0.0
        </p>
      </div>
    </div>
  );
}

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0">
        <Sidebar />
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
              <Sidebar />
            </SheetContent>
          </Sheet>
          <div className="flex-1 flex justify-center">
            <span className="text-lg font-bold text-foreground">Preto.ai</span>
          </div>
          <NotificationBell />
        </header>

        {/* Desktop Header with Notification Bell */}
        <header className="h-16 border-b border-border bg-background flex items-center justify-end px-6 shrink-0 hidden lg:flex">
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
