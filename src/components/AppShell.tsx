import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  Calculator,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Clock,
  CreditCard,
  Eye,
  EyeOff,
  FileCheck,
  Gauge,
  Globe,
  HeartHandshake,
  HelpCircle,
  Home,
  Info,
  Landmark,
  LayoutDashboard,
  LineChart,
  ListOrdered,
  Lock,
  LogIn,
  Menu,
  Palette,
  PieChart,
  Plane,
  PlayCircle,
  Plus,
  Scale,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Umbrella,
  UserCircle2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useWealth } from '../context/WealthContext';
import { ASSETS } from '../lib/demoData';
import { getFallbackWallpaperSrc, getResolvedBackgroundUrl } from '../lib/appearance';
import type { NavSection } from '../types/finance';
import { SafeImage } from './ui/Primitives';
import { PWAInstallButton } from './PWAInstallButton';

const NAV_GROUPS: {
  label: string;
  advancedOnlyGroup?: boolean;
  items: { id: NavSection; label: string; icon: React.ReactNode }[];
}[] = [
  {
    label: 'Core',
    items: [
      { id: 'home', label: 'Home', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'tracker', label: 'Tracker', icon: <ListOrdered className="w-4 h-4" /> },
      { id: 'income', label: 'Income', icon: <ArrowDownLeft className="w-4 h-4" /> },
      { id: 'expenses', label: 'Expenses', icon: <ArrowUpRight className="w-4 h-4" /> },
      { id: 'overview', label: 'Financial overview', icon: <PieChart className="w-4 h-4" /> },
      { id: 'budgets', label: 'Budget Tracker', icon: <Gauge className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Wealth & Growth',
    items: [
      { id: 'goals', label: 'Savings Goals', icon: <Target className="w-4 h-4" /> },
      { id: 'investments', label: 'Investment Tracker', icon: <TrendingUp className="w-4 h-4" /> },
      { id: 'funds', label: 'Individual funds', icon: <Wallet className="w-4 h-4" /> },
      { id: 'reports', label: 'Reports & analytics', icon: <BarChart3 className="w-4 h-4" /> },
      { id: 'emergency', label: 'Emergency Planner', icon: <Umbrella className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Intelligence & Tools',
    advancedOnlyGroup: true,
    items: [
      { id: 'net_worth', label: 'All-Time Net Worth', icon: <LineChart className="w-4 h-4" /> },
      { id: 'calculator', label: 'G.O.A.T Calculator', icon: <Calculator className="w-4 h-4" /> },
      { id: 'wealth', label: 'Assets & Liabilities', icon: <Wallet className="w-4 h-4" /> },
      { id: 'advisor', label: 'AI Wealth Intelligence', icon: <Sparkles className="w-4 h-4" /> },
      { id: 'markets', label: 'Market Intelligence', icon: <Globe className="w-4 h-4" /> },
      { id: 'market_events', label: 'Event Classroom', icon: <BookOpen className="w-4 h-4" /> },
      { id: 'invest_sim', label: 'Decision Simulator', icon: <PlayCircle className="w-4 h-4" /> },
      { id: 'kenya_invest', label: 'Kenya Investments', icon: <Landmark className="w-4 h-4" /> },
      { id: 'leverage', label: 'Leverage & Capital', icon: <Scale className="w-4 h-4" /> },
      { id: 'retirement', label: 'Retirement & FI', icon: <Clock className="w-4 h-4" /> },
      { id: 'simulator', label: 'Future Simulator', icon: <TrendingUp className="w-4 h-4" /> },
      { id: 'debts', label: 'Debt Management', icon: <CreditCard className="w-4 h-4" /> },
      { id: 'business', label: 'Business Wealth', icon: <Briefcase className="w-4 h-4" /> },
      { id: 'calendar', label: 'Financial Calendar', icon: <CalendarDays className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Protection & Academy',
    items: [
      { id: 'academy', label: '6-Level Academy', icon: <BookOpen className="w-4 h-4" /> },
      { id: 'protection', label: 'Wealth Protection', icon: <Scale className="w-4 h-4" /> },
      { id: 'insurance', label: 'Insurance Portfolio', icon: <Shield className="w-4 h-4" /> },
      { id: 'vault', label: 'Encrypted Vault', icon: <Lock className="w-4 h-4" /> },
      { id: 'research_qc', label: 'Research QC Pipeline', icon: <FileCheck className="w-4 h-4" /> },
      { id: 'safety', label: 'Safety & Scam Guide', icon: <ShieldAlert className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Life & Legacy',
    items: [
      { id: 'travel', label: 'Travel & lifestyle', icon: <Plane className="w-4 h-4" /> },
      { id: 'property', label: 'Property & assets', icon: <Building2 className="w-4 h-4" /> },
      { id: 'family', label: 'Family & dependants', icon: <Users className="w-4 h-4" /> },
      { id: 'family_plan', label: 'Shared Family Plans', icon: <Users className="w-4 h-4" /> },
      { id: 'charity', label: 'Charity & giving', icon: <HeartHandshake className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Account & Brand',
    items: [
      { id: 'appearance', label: 'Appearance & Themes', icon: <Palette className="w-4 h-4" /> },
      { id: 'help', label: 'Help Centre & Glossary', icon: <HelpCircle className="w-4 h-4" /> },
      { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
      { id: 'profiles', label: 'Profile', icon: <UserCircle2 className="w-4 h-4" /> },
      { id: 'security', label: 'Security centre', icon: <ShieldCheck className="w-4 h-4" /> },
      { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
      { id: 'about', label: 'About Karomo Labs', icon: <Info className="w-4 h-4" /> },
    ],
  },
];

export function UserAvatarCircle({
  size = 'sm',
  onClick,
}: {
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
}) {
  const { profile, avatarDataUrl } = useFinance();
  const initial = (profile?.displayName?.trim()?.[0] || 'K').toUpperCase();
  const dims =
    size === 'lg'
      ? 'w-16 h-16 text-2xl'
      : size === 'md'
      ? 'w-10 h-10 text-base'
      : 'w-8 h-8 text-xs';

  const content = avatarDataUrl ? (
    <img
      src={avatarDataUrl}
      alt={profile?.displayName || 'User profile'}
      className={`${dims} rounded-full object-cover border border-[#D4A017]/60 shrink-0`}
    />
  ) : (
    <div
      className={`${dims} rounded-full bg-gradient-to-br from-[#0B6B3A] to-[#050505] border border-[#D4A017]/65 flex items-center justify-center font-display font-bold text-[#E5BC4F] shrink-0`}
    >
      {initial}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="Open profile"
        className="rounded-full focus:outline-none focus:ring-2 focus:ring-[#D4A017]/60 cursor-pointer shrink-0"
      >
        {content}
      </button>
    );
  }
  return content;
}

interface Props {
  active: NavSection;
  onNavigate: (s: NavSection) => void;
  onOpenAdd: () => void;
  children: React.ReactNode;
}

export function AppShell({ active, onNavigate, onOpenAdd, children }: Props) {
  const {
    authMode,
    profile,
    notifications,
    hideBalances,
    setHideBalances,
    signInWithGoogle,
    toasts,
    dismissToast,
  } = useFinance();

  const { state: wealthState, activeAppearance, setUiMode } = useWealth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const [intelExpanded, setIntelExpanded] = useState(true);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const resolvedBg = getResolvedBackgroundUrl(activeAppearance);
  const hasBg = resolvedBg.kind !== 'none' && Boolean(resolvedBg.value);
  const bgScale = activeAppearance.bgBlur > 0 ? 1.06 : 1;

  const isSearching = navSearch.trim().length > 0;
  const queryLower = navSearch.trim().toLowerCase();

  const handleNav = (id: NavSection) => {
    onNavigate(id);
    setDrawerOpen(false);
  };

  const sidebarContent = (
    <div
      className="flex flex-col h-full border-r border-white/[0.08]"
      style={{
        backgroundColor: hasBg
          ? 'color-mix(in srgb, var(--kl-shell) 62%, transparent)'
          : 'var(--kl-shell)',
        backdropFilter: hasBg ? 'blur(14px)' : undefined,
        WebkitBackdropFilter: hasBg ? 'blur(14px)' : undefined,
      }}
    >
      <div className="flex items-center justify-between px-4 h-16 border-b border-white/[0.07] shrink-0">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-3 min-w-0 cursor-pointer text-left"
        >
          <SafeImage
            src={ASSETS.logo}
            alt="KAROMO LABS emblem"
            className="w-9 h-9 rounded-lg object-contain bg-[#050805] shrink-0 border border-[#D4A017]/50"
            fallbackIcon={<span className="font-display font-bold text-lg">K</span>}
          />
          <div className="min-w-0">
            <span className="font-display text-lg font-bold text-[#FFF3E6] block leading-tight tracking-wide truncate">
              K Labs Tracker
            </span>
            <span className="text-[9px] font-semibold tracking-[0.16em] text-[#D4A017] block truncate">
              KAROMO LABS
            </span>
          </div>
        </button>
        <button
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-[#FFF3E6]/70 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Module Search & Beginner/Advanced Toggle */}
      <div className="px-3 pt-3 pb-2 space-y-2 border-b border-white/[0.06] shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#FFF3E6]/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={navSearch}
            onChange={(e) => setNavSearch(e.target.value)}
            placeholder="Search modules..."
            aria-label="Search navigation modules"
            className="w-full min-h-[36px] pl-8 pr-3 rounded-xl bg-[#050505] border border-white/10 text-xs text-[#FFF3E6] placeholder:text-[#FFF3E6]/35"
          />
        </div>
        <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#050505] border border-white/[0.08]">
          {(['beginner', 'advanced'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setUiMode(m);
                setIntelExpanded(m === 'advanced');
              }}
              className={`min-h-[28px] rounded-md text-[10px] font-semibold capitalize cursor-pointer ${
                wealthState.uiMode === m
                  ? 'bg-[#0B6B3A]/45 text-[#E5BC4F]'
                  : 'text-[#FFF3E6]/50 hover:text-white'
              }`}
            >
              {m} Mode
            </button>
          ))}
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {NAV_GROUPS.map((group) => {
          const matchingItems = isSearching
            ? group.items.filter((i) => i.label.toLowerCase().includes(queryLower))
            : group.items;
          if (matchingItems.length === 0) return null;

          const collapsible = Boolean(group.advancedOnlyGroup) && !isSearching && wealthState.uiMode === 'beginner';
          const showItems = !collapsible || intelExpanded;

          return (
            <div key={group.label}>
              {collapsible ? (
                <button
                  type="button"
                  onClick={() => setIntelExpanded((v) => !v)}
                  className="w-full px-3 flex items-center justify-between text-[10px] font-semibold text-[#D4A017]/85 tracking-[0.16em] uppercase mb-1.5 cursor-pointer"
                >
                  <span>{group.label}</span>
                  {intelExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                </button>
              ) : (
                <p className="px-3 text-[10px] font-semibold text-[#D4A017]/80 tracking-[0.16em] uppercase mb-1.5">
                  {group.label}
                </p>
              )}
              {showItems && (
                <div className="space-y-0.5">
                  {matchingItems.map((item) => {
                    const isActive =
                      active === item.id ||
                      (item.id === 'investments' && active === 'savings');
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleNav(item.id)}
                        className={`w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between text-sm transition-colors cursor-pointer text-left ${
                          isActive
                            ? 'bg-[#0B6B3A]/35 text-[#FFF3E6] font-medium border border-[#1FA34A]/40'
                            : 'text-[#FFF3E6]/72 hover:text-white hover:bg-white/[0.04]'
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <span className={isActive ? 'text-[#D4A017]' : 'text-[#FFF3E6]/50'}>
                            {item.icon}
                          </span>
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.id === 'notifications' && unreadCount > 0 && (
                          <span className="text-[11px] font-mono-num text-[#E5BC4F] font-semibold">
                            {unreadCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/[0.07] shrink-0 space-y-2">
        <button
          type="button"
          onClick={() => handleNav('profiles')}
          className="w-full px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-center gap-3 text-left hover:bg-white/[0.06] cursor-pointer"
        >
          <UserAvatarCircle size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[#FFF3E6] truncate">
              {profile?.displayName || 'Guest Explorer'}
            </p>
            <p className="text-[11px] text-[#FFF3E6]/55 truncate">
              {authMode === 'guest' ? 'Guest mode · Local data' : 'Private cloud account'}
            </p>
          </div>
        </button>
        <PWAInstallButton variant="sidebar" />
        {authMode === 'guest' && (
          <button
            onClick={signInWithGoogle}
            className="w-full min-h-[40px] rounded-xl emerald-cta text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98]"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign in with Google
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div
      className="relative min-h-[100dvh] w-full max-w-[100vw] overflow-x-clip flex"
      style={{
        backgroundColor: hasBg ? 'transparent' : 'var(--kl-bg)',
        color: 'var(--kl-text)',
      }}
    >
      {/* Fixed customisable background gallery layer (offline HD + online HD + gradients + solids) */}
      <div className="kl-bg-layer" aria-hidden="true">
        {hasBg && (resolvedBg.kind === 'image' || resolvedBg.kind === 'upload' || resolvedBg.kind === 'remote') && (
          <img
            key={resolvedBg.value}
            src={resolvedBg.value}
            alt=""
            referrerPolicy="no-referrer"
            onError={(e) => {
              const img = e.currentTarget;
              const fallback = getFallbackWallpaperSrc();
              if (img.src !== fallback) {
                img.src = fallback;
              }
            }}
            className="absolute inset-0 w-full h-full object-cover transition-[filter,opacity] duration-300"
            style={{
              filter: `brightness(${activeAppearance.bgBrightness}%) saturate(1.08) blur(${activeAppearance.bgBlur}px)`,
              transform: `scale(${bgScale})`,
            }}
          />
        )}
        {hasBg && (resolvedBg.kind === 'gradient' || resolvedBg.kind === 'solid') && (
          <div
            className="absolute inset-0 transition-[filter] duration-200"
            style={{
              background: resolvedBg.value,
              filter: `brightness(${activeAppearance.bgBrightness}%) blur(${activeAppearance.bgBlur}px)`,
              transform: `scale(${bgScale})`,
            }}
          />
        )}
        {hasBg && (
          <div
            className="absolute inset-0 transition-[background-color] duration-200"
            style={{
              backgroundColor: `rgba(var(--kl-overlay-rgb), ${activeAppearance.bgOverlay / 100})`,
            }}
          />
        )}
      </div>

      {/* Desktop persistent drawer */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen z-20">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main workspace column */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Compact sticky top header */}
        <header
          className="sticky top-0 z-30 h-14 backdrop-blur-md border-b border-white/[0.08] px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4"
          style={{
            backgroundColor: hasBg
              ? 'rgba(var(--kl-overlay-rgb), 0.54)'
              : 'rgba(var(--kl-overlay-rgb), 0.88)',
          }}
        >
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-w-[40px] min-h-[40px] -ml-1.5 rounded-xl flex items-center justify-center text-[#FFF3E6]/85 hover:text-white cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="lg:hidden flex items-center gap-2 min-w-0 cursor-pointer shrink-0"
              aria-label="Go to Home dashboard"
            >
              <SafeImage
                src={ASSETS.logo}
                alt="KAROMO LABS"
                className="w-7 h-7 rounded-md object-contain bg-[#050805] border border-[#D4A017]/50 shrink-0"
              />
              <span className="hidden min-[400px]:inline font-display text-lg font-bold text-[#FFF3E6] whitespace-nowrap truncate">
                K Labs
              </span>
            </button>
            <span className="hidden lg:inline text-xs text-[#FFF3E6]/60 whitespace-nowrap">
              {authMode === 'guest'
                ? 'Guest preview · Changes stay on this device'
                : `Private account · ${profile?.reportingCurrency || 'KES'}`}
              {profile?.survivalMode ? ' · Survival Mode ON' : ''}
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <div className="hidden sm:inline-flex">
              <PWAInstallButton variant="compact" />
            </div>
            <button
              onClick={() => onNavigate('appearance')}
              aria-label="Appearance and Themes"
              title="Appearance & Themes"
              className={`min-w-[38px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                active === 'appearance'
                  ? 'border-[#D4A017] bg-[#D4A017]/15 text-[#D4A017]'
                  : 'border-white/10 text-[#D4A017] hover:text-[#E5BC4F] hover:bg-white/5'
              }`}
            >
              <Palette className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('help')}
              aria-label="Help Centre and Glossary"
              title="Help Centre & Glossary"
              className="hidden sm:flex min-w-[40px] min-h-[40px] rounded-xl border border-white/10 items-center justify-center text-[#D4A017] hover:text-[#E5BC4F] hover:bg-white/5 cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <button
              onClick={() => setHideBalances(!hideBalances)}
              aria-label={hideBalances ? 'Show balances' : 'Hide balances'}
              className="min-w-[38px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl border border-white/10 flex items-center justify-center text-[#FFF3E6]/75 hover:text-white hover:bg-white/5 cursor-pointer"
            >
              {hideBalances ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
            <button
              onClick={() => onNavigate('notifications')}
              aria-label="Notifications"
              className="relative min-w-[38px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl border border-white/10 flex items-center justify-center text-[#FFF3E6]/75 hover:text-white hover:bg-white/5 cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#D4A017]" />
              )}
            </button>
            <UserAvatarCircle size="sm" onClick={() => onNavigate('profiles')} />
            <button
              onClick={onOpenAdd}
              className="hidden sm:inline-flex min-h-[40px] px-4 rounded-xl gold-cta text-xs font-semibold items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-transform active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" />
              Add Entry
            </button>
          </div>
        </header>

        {/* Scrollable page body */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-8 min-w-0">
          {children}
        </main>

        {/* Brand Footer */}
        <footer className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-28 lg:pb-10 pt-4 border-t border-white/[0.06] text-center space-y-1">
          <p className="text-[11px] tracking-[0.14em] text-[#D4A017]/85 font-semibold">
            KAROMO LABS · INNOVATE • EMPOWER • TRANSFORM
          </p>
          <p className="text-[11px] text-[#FFF3E6]/45">
            K Labs Tracker · Est. 2026 · Founder &amp; CEO William Karomo
          </p>
        </footer>
      </div>

      {/* Mobile bottom thumb navigation bar with prominent central Add button */}
      <nav
        aria-label="Quick navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 backdrop-blur-md border-t border-white/[0.1] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
        style={{
          backgroundColor: hasBg
            ? 'rgba(var(--kl-overlay-rgb), 0.66)'
            : 'rgba(var(--kl-overlay-rgb), 0.94)',
        }}
      >
        <div className="grid grid-cols-5 items-center h-14 max-w-lg mx-auto">
          <button
            onClick={() => onNavigate('home')}
            className={`min-h-[44px] min-w-0 flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              active === 'home' ? 'text-[#D4A017]' : 'text-[#FFF3E6]/60'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px] font-medium truncate max-w-full">Home</span>
          </button>
          <button
            onClick={() => onNavigate('tracker')}
            className={`min-h-[44px] min-w-0 flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              active === 'tracker' || active === 'overview' ? 'text-[#D4A017]' : 'text-[#FFF3E6]/60'
            }`}
          >
            <ListOrdered className="w-5 h-5" />
            <span className="text-[10px] font-medium truncate max-w-full">Tracker</span>
          </button>
          <div className="flex items-center justify-center">
            <button
              onClick={onOpenAdd}
              aria-label="Add financial entry"
              className="-mt-5 w-[54px] h-[54px] rounded-full gold-cta flex items-center justify-center shadow-lg shadow-[#D4A017]/25 border-2 border-[#050505] cursor-pointer active:scale-95 transition-transform"
            >
              <Plus className="w-6 h-6 text-[#050505]" />
            </button>
          </div>
          <button
            onClick={() => onNavigate('goals')}
            className={`min-h-[44px] min-w-0 flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              active === 'goals' ? 'text-[#D4A017]' : 'text-[#FFF3E6]/60'
            }`}
          >
            <Target className="w-5 h-5" />
            <span className="text-[10px] font-medium truncate max-w-full">Goals</span>
          </button>
          <button
            onClick={() => onNavigate('profiles')}
            className={`min-h-[44px] min-w-0 flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              active === 'profiles' ? 'text-[#D4A017]' : 'text-[#FFF3E6]/60'
            }`}
          >
            <UserCircle2 className="w-5 h-5" />
            <span className="text-[10px] font-medium truncate max-w-full">Profile</span>
          </button>
        </div>
      </nav>

      {/* Toasts */}
      <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-xl p-3.5 bg-[#0C0F0D] shadow-xl border flex items-start justify-between gap-3 ${
              t.tone === 'error'
                ? 'border-rose-500/45'
                : t.tone === 'warning'
                ? 'border-amber-400/45'
                : t.tone === 'success'
                ? 'border-[#1FA34A]/50'
                : 'border-[#D4A017]/35'
            }`}
          >
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#FFF3E6]">{t.title}</p>
              {t.detail && (
                <p className="text-xs text-[#FFF3E6]/65 mt-0.5 leading-snug">{t.detail}</p>
              )}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="text-[#FFF3E6]/50 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
