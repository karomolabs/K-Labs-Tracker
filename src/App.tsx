import React, { useEffect, useRef, useState } from 'react';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { WealthProvider, useWealth } from './context/WealthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/AppShell';
import { OfflineIndicator } from './components/OfflineIndicator';
import { QuickAddModal } from './components/QuickAddModal';
import { OnboardingTutorialModal } from './components/OnboardingTutorialModal';
import { PinLockScreen, SplashScreen } from './components/SplashLockGate';
import { readSecurityPrefs, type OpeningSecurityPrefs } from './lib/securityPrefs';
import { ASSETS } from './lib/demoData';
import { HomeDashboard } from './views/HomeDashboard';
import { TransactionsView } from './views/TransactionsView';
import { FundsView } from './views/FundsView';
import { GoalsModuleView } from './views/GoalsModuleView';
import { SavingsGoalsView } from './views/SavingsGoalsView';
import { InvestmentsView } from './views/InvestmentsView';
import { ReportsView } from './views/ReportsView';
import { AboutView } from './views/AboutView';
import { GoatCalculatorView } from './views/GoatCalculatorView';
import { WealthManagementView } from './views/WealthManagementView';
import { AiAdvisorView } from './views/AiAdvisorView';
import { KenyanInvestmentsView } from './views/KenyanInvestmentsView';
import { MarketIntelligenceView } from './views/MarketIntelligenceView';
import { DebtManagementView } from './views/DebtManagementView';
import { EmergencyPlannerView } from './views/EmergencyPlannerView';
import { FutureSimulatorView } from './views/FutureSimulatorView';
import { AcademySafetyView } from './views/AcademySafetyView';
import { CalendarView } from './views/CalendarView';
import { BusinessFinanceView } from './views/BusinessFinanceView';
import { FamilyPlanningView } from './views/FamilyPlanningView';
import { AllTimeNetWorthView } from './views/AllTimeNetWorthView';
import { MarketEventsSimView } from './views/MarketEventsSimView';
import { LeverageRetirementView } from './views/LeverageRetirementView';
import { WealthProtectionView } from './views/WealthProtectionView';
import { InsuranceVaultView } from './views/InsuranceVaultView';
import { ResearchQcView } from './views/ResearchQcView';
import { HelpCentreView } from './views/HelpCentreView';
import { AppearanceView } from './views/AppearanceView';
import {
  NotificationsView,
  ProfilesView,
  SecurityView,
  SettingsView,
} from './views/AccountViews';
import type { NavSection, TransactionType } from './types/finance';

const INACTIVITY_LOCK_MS = 2 * 60 * 1000; // 2 minutes

function Workspace() {
  const {
    authMode,
    dataLoading,
    profile,
    enterGuestMode,
    signInWithGoogle,
    signOutUser,
    verifyLockOverridePin,
    updateProfile,
  } = useFinance();
  const { state: wealthState, setOnboardingCompleted } = useWealth();
  const [showSplash, setShowSplash] = useState(true);
  const [splashMinDone, setSplashMinDone] = useState(false);
  const [splashExiting, setSplashExiting] = useState(false);
  const [splashStalled, setSplashStalled] = useState(false);
  const [userSkippedSplash, setUserSkippedSplash] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [section, setSection] = useState<NavSection>('home');
  const [addOpen, setAddOpen] = useState(false);
  const [addInitialType, setAddInitialType] = useState<TransactionType>('income');
  const [addInitialFundId, setAddInitialFundId] = useState('');
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [pendingEventTopic, setPendingEventTopic] = useState('');
  const [appHidden, setAppHidden] = useState(false);
  const idleTimerRef = useRef<number | null>(null);

  const activeUserId = profile?.userId || 'guest_demo_sandbox';
  const [secPrefs, setSecPrefs] = useState<OpeningSecurityPrefs>(() => readSecurityPrefs(activeUserId));

  useEffect(() => {
    setSecPrefs(readSecurityPrefs(activeUserId));
    const onPrefsChanged = () => setSecPrefs(readSecurityPrefs(activeUserId));
    window.addEventListener('klabs-security-prefs-changed', onPrefsChanged);
    return () => window.removeEventListener('klabs-security-prefs-changed', onPrefsChanged);
  }, [activeUserId]);

  const hasPin = Boolean(profile?.pinHash);
  const appReady = authMode !== 'loading' && !dataLoading;

  // Show interactive tutorial once for first-time users after splash/login/unlock
  useEffect(() => {
    if (showSplash || !appReady || authMode === 'signed_out') return;
    if (hasPin && !unlocked) return;
    if (!wealthState.onboardingCompleted) {
      setTutorialOpen(true);
    }
  }, [showSplash, appReady, authMode, hasPin, unlocked, wealthState.onboardingCompleted]);

  // Minimum animation showcase duration (~3.1s once per app load)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const minMs = prefersReduced ? 450 : 3100;
    const t = window.setTimeout(() => setSplashMinDone(true), minMs);
    const stallTimer = window.setTimeout(() => setSplashStalled(true), 8500);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(stallTimer);
    };
  }, []);

  // Transition into dashboard only once both app init AND splash showcase (or Skip) complete
  useEffect(() => {
    if (!showSplash || !appReady) return;
    if (!splashMinDone && !userSkippedSplash) return;
    setSplashExiting(true);
    const t = window.setTimeout(() => setShowSplash(false), 380);
    return () => window.clearTimeout(t);
  }, [showSplash, appReady, splashMinDone, userSkippedSplash]);

  // Configurable inactivity auto-lock + immediate lock on background when PIN is active
  useEffect(() => {
    if (!hasPin || !unlocked) return;
    const timeoutMs = (secPrefs.idleTimeoutSeconds || 120) * 1000 || INACTIVITY_LOCK_MS;
    const resetTimer = () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => {
        setUnlocked(false);
      }, timeoutMs);
    };
    resetTimer();
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    return () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [hasPin, unlocked, secPrefs.idleTimeoutSeconds]);

  // Privacy shield for Android Recent Apps switcher & lock on background resume
  useEffect(() => {
    const handleVisibility = () => {
      const hidden = document.visibilityState === 'hidden';
      setAppHidden(hidden);
      if (hidden && hasPin && secPrefs.lockOnBackground) {
        setUnlocked(false);
      }
    };
    const handleBlur = () => {
      if (secPrefs.privacyScreen) setAppHidden(true);
    };
    const handleFocus = () => {
      setAppHidden(false);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
  }, [hasPin, secPrefs.lockOnBackground, secPrefs.privacyScreen]);

  const openAdd = (type: TransactionType = 'income', fundId = '') => {
    setAddInitialType(type);
    setAddInitialFundId(fundId);
    setAddOpen(true);
  };

  if (showSplash) {
    return (
      <SplashScreen
        ready={appReady}
        exiting={splashExiting}
        stalled={splashStalled && !appReady}
        onSkip={() => {
          setUserSkippedSplash(true);
          if (appReady) {
            setSplashExiting(true);
            window.setTimeout(() => setShowSplash(false), 260);
          }
        }}
        onRetry={() => window.location.reload()}
        onGuestFallback={() => {
          enterGuestMode();
          setSplashStalled(false);
          setUserSkippedSplash(true);
          setShowSplash(false);
        }}
      />
    );
  }

  if (!appReady) {
    return (
      <div className="min-h-[100dvh] bg-[#050805] flex flex-col items-center justify-center gap-4 text-[#FFF3E6]">
        <div className="w-10 h-10 rounded-full border-2 border-[#D4A017]/25 border-t-[#1FA34A] animate-spin" />
        <p className="font-display text-2xl">Loading K Labs Tracker</p>
      </div>
    );
  }

  if (authMode === 'signed_out') {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#0C0F0D] gold-border rounded-2xl p-8 text-center space-y-5">
          <div>
            <h1 className="font-display text-4xl font-semibold text-white">KAROMO LABS</h1>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#D4A017] mt-1">
              INVEST. GROW. LEAD.
            </p>
          </div>
          <p className="text-sm text-[#FFF3E6]/70">
            Verify your email address or sign in with Google for private cloud storage, or continue in isolated guest mode.
          </p>
          <div className="space-y-2.5">
            <button
              onClick={signInWithGoogle}
              className="w-full min-h-[46px] rounded-xl gold-cta text-sm font-semibold cursor-pointer"
            >
              Sign in with Google
            </button>
            <button
              onClick={enterGuestMode}
              className="w-full min-h-[46px] rounded-xl border border-white/15 text-sm text-[#FFF3E6] hover:bg-white/5 cursor-pointer"
            >
              Continue as Guest
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hasPin && !unlocked && profile?.pinHash) {
    return (
      <PinLockScreen
        userId={activeUserId}
        userName={profile.displayName || 'Member'}
        biometricEnabled={Boolean(profile.biometricEnabled)}
        verifyPin={verifyLockOverridePin}
        onUnlock={() => setUnlocked(true)}
        onRecoverWithSignOut={async () => {
          if (authMode === 'authenticated') {
            await signOutUser();
            setUnlocked(true);
          } else {
            await updateProfile({ pinHash: '' });
            setUnlocked(true);
          }
        }}
      />
    );
  }

  const renderSection = () => {
    switch (section) {
      case 'home':
        return <HomeDashboard onNavigate={setSection} onOpenAdd={(t) => openAdd(t)} />;
      case 'tracker':
        return <TransactionsView mode="tracker" onOpenAdd={(t) => openAdd(t)} />;
      case 'income':
        return <TransactionsView mode="income" onOpenAdd={(t) => openAdd(t)} />;
      case 'expenses':
        return <TransactionsView mode="expenses" onOpenAdd={(t) => openAdd(t)} />;
      case 'budgets':
        return <TransactionsView mode="budgets" onOpenAdd={(t) => openAdd(t)} />;
      case 'overview':
        return <TransactionsView mode="overview" onOpenAdd={(t) => openAdd(t)} />;
      case 'savings':
        return <TransactionsView mode="savings" onOpenAdd={(t) => openAdd(t)} />;
      case 'goals':
        return <SavingsGoalsView />;
      case 'investments':
        return <InvestmentsView />;
      case 'funds':
        return <FundsView onOpenAddForFund={(t, id) => openAdd(t, id)} />;
      case 'travel':
        return <GoalsModuleView section="travel" />;
      case 'property':
        return <GoalsModuleView section="property" />;
      case 'family':
        return <GoalsModuleView section="family" />;
      case 'charity':
        return <GoalsModuleView section="charity" />;
      case 'reports':
        return <ReportsView />;
      case 'notifications':
        return <NotificationsView />;
      case 'profiles':
        return <ProfilesView onOpenAppearance={() => setSection('appearance')} />;
      case 'security':
        return <SecurityView onLockNow={() => setUnlocked(false)} />;
      case 'appearance':
        return <AppearanceView />;
      case 'settings':
        return (
          <SettingsView
            onRestartTutorial={() => setTutorialOpen(true)}
            onOpenAppearance={() => setSection('appearance')}
          />
        );
      case 'about':
        return <AboutView />;
      case 'help':
        return (
          <HelpCentreView
            onRestartTutorial={() => setTutorialOpen(true)}
            onNavigate={setSection}
          />
        );
      case 'calculator':
        return <GoatCalculatorView />;
      case 'wealth':
        return <WealthManagementView />;
      case 'advisor':
        return <AiAdvisorView />;
      case 'markets':
        return (
          <MarketIntelligenceView
            onLearnEvent={(topic) => {
              setPendingEventTopic(topic);
              setSection('market_events');
            }}
          />
        );
      case 'kenya_invest':
        return <KenyanInvestmentsView />;
      case 'debts':
        return <DebtManagementView />;
      case 'emergency':
        return <EmergencyPlannerView />;
      case 'simulator':
        return <FutureSimulatorView />;
      case 'academy':
        return <AcademySafetyView section="academy" />;
      case 'safety':
        return <AcademySafetyView section="safety" />;
      case 'calendar':
        return <CalendarView />;
      case 'business':
        return <BusinessFinanceView />;
      case 'family_plan':
        return <FamilyPlanningView />;
      case 'net_worth':
        return <AllTimeNetWorthView />;
      case 'market_events':
        return (
          <MarketEventsSimView
            key={`events_${pendingEventTopic}`}
            initialTab="events"
            initialTopic={pendingEventTopic}
          />
        );
      case 'invest_sim':
        return <MarketEventsSimView key="sim" initialTab="simulator" />;
      case 'leverage':
        return <LeverageRetirementView key="lev" initialTab="leverage" />;
      case 'retirement':
        return <LeverageRetirementView key="ret" initialTab="retirement" />;
      case 'protection':
        return <WealthProtectionView />;
      case 'insurance':
        return <InsuranceVaultView key="ins" initialTab="insurance" />;
      case 'vault':
        return <InsuranceVaultView key="vault" initialTab="vault" />;
      case 'research_qc':
        return <ResearchQcView />;
      default:
        return <HomeDashboard onNavigate={setSection} onOpenAdd={(t) => openAdd(t)} />;
    }
  };

  return (
    <AppShell active={section} onNavigate={setSection} onOpenAdd={() => openAdd('income')}>
      <OfflineIndicator />
      {appHidden && secPrefs.privacyScreen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[60] bg-[#050805]/95 backdrop-blur-xl flex flex-col items-center justify-center gap-3 text-center p-6"
        >
          <img src={ASSETS.logo} alt="" className="w-16 h-16 rounded-2xl object-contain border border-[#D4A017]/50 bg-[#050805] p-1" />
          <p className="font-display text-2xl font-semibold text-[#FFF3E6]">K Labs Tracker</p>
          <p className="text-xs text-[#D4A017]">Privacy shield active</p>
        </div>
      )}
      {renderSection()}
      <QuickAddModal
        key={`${addOpen}_${addInitialType}_${addInitialFundId}`}
        open={addOpen}
        initialType={addInitialType}
        initialFundId={addInitialFundId}
        onClose={() => setAddOpen(false)}
      />
      <OnboardingTutorialModal
        open={tutorialOpen}
        onFinish={() => {
          setOnboardingCompleted(true);
          setTutorialOpen(false);
        }}
        onSkip={() => {
          setOnboardingCompleted(true);
          setTutorialOpen(false);
        }}
      />
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FinanceProvider>
        <WealthProvider>
          <Workspace />
        </WealthProvider>
      </FinanceProvider>
    </ErrorBoundary>
  );
}
