import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useFinance } from './FinanceContext';
import { generateSafeId } from '../lib/currency';
import { DEFAULT_APPEARANCE, applyAppearanceToDom } from '../lib/appearance';
import type {
  AppearanceSettings,
  AssetItem,
  BusinessAccount,
  BusinessEntity,
  BusinessRecord,
  CalendarEvent,
  DashboardSectionPrefs,
  DebtPaymentLog,
  DebtRecord,
  FamilySharedPlan,
  InsuranceClaimLog,
  InsurancePolicy,
  KnowledgeEntry,
  LearningLevel,
  LiabilityItem,
  MarketAlert,
  MarketWatchItem,
  MmfRecord,
  NetWorthSnapshot,
  NewsAlertPrefs,
  PassiveIncomeItem,
  SaccoRecord,
  SimTradeRecord,
  StockEtfHolding,
  TbillBondRecord,
  ThemeVariant,
  UiExperienceMode,
  VaultDocumentRecord,
  WealthStoreState,
} from '../types/finance';

const STORAGE_PREFIX = 'karomo_labs_wealth_v1_';

function emptyWealthState(): WealthStoreState {
  return {
    uiMode: 'beginner',
    assets: [],
    liabilities: [],
    debts: [],
    tbillBonds: [],
    saccos: [],
    mmfs: [],
    holdings: [],
    calendarEvents: [],
    businessAccounts: [],
    businessRecords: [],
    watchlist: [],
    marketAlerts: [],
    familyPlans: [],
    completedLessons: [],
    essentialMonthlyOverride: null,
    netWorthSnapshots: [],
    insurancePolicies: [],
    vaultDocuments: [],
    businessEntities: [],
    knowledgeEntries: [],
    passiveIncomeItems: [],
    simTrades: [],
    learningLevel: 'beginner',
    themeVariant: 'obsidian',
    appearance: { ...DEFAULT_APPEARANCE },
    onboardingCompleted: false,
    dashboardPrefs: {
      showHealthOverview: true,
      showQuickShortcuts: true,
      showAllocation70101010: true,
      showCharts: true,
      showUpcomingCommitments: true,
      showTipsAndHeadlines: true,
      showActiveFunds: true,
    },
    newsAlertPrefs: {
      marketOpenClose: false,
      nseAnnouncements: true,
      corporateActions: true,
      dividends: true,
      treasuryAuctions: true,
      interestRateChanges: true,
      crashesAndRecoveries: true,
      globalDevelopments: false,
    },
  };
}

function loadState(storageKey: string): WealthStoreState {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return emptyWealthState();
    const parsed = JSON.parse(raw) as Partial<WealthStoreState>;
    return {
      ...emptyWealthState(),
      ...parsed,
      uiMode: parsed.uiMode === 'advanced' ? 'advanced' : 'beginner',
      assets: Array.isArray(parsed.assets) ? parsed.assets : [],
      liabilities: Array.isArray(parsed.liabilities) ? parsed.liabilities : [],
      debts: Array.isArray(parsed.debts) ? parsed.debts : [],
      tbillBonds: Array.isArray(parsed.tbillBonds) ? parsed.tbillBonds : [],
      saccos: Array.isArray(parsed.saccos) ? parsed.saccos : [],
      mmfs: Array.isArray(parsed.mmfs) ? parsed.mmfs : [],
      holdings: Array.isArray(parsed.holdings) ? parsed.holdings : [],
      calendarEvents: Array.isArray(parsed.calendarEvents) ? parsed.calendarEvents : [],
      businessAccounts: Array.isArray(parsed.businessAccounts) ? parsed.businessAccounts : [],
      businessRecords: Array.isArray(parsed.businessRecords) ? parsed.businessRecords : [],
      watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : [],
      marketAlerts: Array.isArray(parsed.marketAlerts) ? parsed.marketAlerts : [],
      familyPlans: Array.isArray(parsed.familyPlans) ? parsed.familyPlans : [],
      completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
      essentialMonthlyOverride:
        typeof parsed.essentialMonthlyOverride === 'number' && parsed.essentialMonthlyOverride >= 0
          ? parsed.essentialMonthlyOverride
          : null,
      netWorthSnapshots: Array.isArray(parsed.netWorthSnapshots) ? parsed.netWorthSnapshots : [],
      insurancePolicies: Array.isArray(parsed.insurancePolicies) ? parsed.insurancePolicies : [],
      vaultDocuments: Array.isArray(parsed.vaultDocuments) ? parsed.vaultDocuments : [],
      businessEntities: Array.isArray(parsed.businessEntities) ? parsed.businessEntities : [],
      knowledgeEntries: Array.isArray(parsed.knowledgeEntries) ? parsed.knowledgeEntries : [],
      passiveIncomeItems: Array.isArray(parsed.passiveIncomeItems) ? parsed.passiveIncomeItems : [],
      simTrades: Array.isArray(parsed.simTrades) ? parsed.simTrades : [],
      learningLevel:
        parsed.learningLevel &&
        ['rookie', 'beginner', 'intermediate', 'advanced', 'professional', 'architect'].includes(
          parsed.learningLevel,
        )
          ? parsed.learningLevel
          : 'beginner',
      themeVariant:
        parsed.themeVariant && ['obsidian', 'emerald', 'charcoal'].includes(parsed.themeVariant)
          ? parsed.themeVariant
          : 'obsidian',
      appearance: (() => {
        const merged: AppearanceSettings = {
          ...DEFAULT_APPEARANCE,
          ...(parsed.appearance && typeof parsed.appearance === 'object' ? parsed.appearance : {}),
          bgBrightness:
            typeof parsed.appearance?.bgBrightness === 'number'
              ? Math.min(130, Math.max(35, parsed.appearance.bgBrightness))
              : DEFAULT_APPEARANCE.bgBrightness,
          bgBlur:
            typeof parsed.appearance?.bgBlur === 'number'
              ? Math.min(20, Math.max(0, parsed.appearance.bgBlur))
              : DEFAULT_APPEARANCE.bgBlur,
          bgOverlay:
            typeof parsed.appearance?.bgOverlay === 'number'
              ? Math.min(95, Math.max(0, parsed.appearance.bgOverlay))
              : DEFAULT_APPEARANCE.bgOverlay,
        };
        try {
          const migKey = 'karomo_wallpaper_vivid_v2';
          if (typeof window !== 'undefined' && !window.localStorage.getItem(migKey)) {
            window.localStorage.setItem(migKey, '1');
            const looksLikeOldHiddenDefault =
              merged.backgroundKind === 'none' &&
              merged.cardStyle === 'solid' &&
              merged.bgOverlay === 62;
            if (looksLikeOldHiddenDefault) {
              return { ...merged, ...DEFAULT_APPEARANCE };
            }
          }
        } catch {
          // Ignore storage error
        }
        return merged;
      })(),
      onboardingCompleted: Boolean(parsed.onboardingCompleted),
      dashboardPrefs: {
        ...emptyWealthState().dashboardPrefs,
        ...(parsed.dashboardPrefs || {}),
      },
      newsAlertPrefs: {
        ...emptyWealthState().newsAlertPrefs,
        ...(parsed.newsAlertPrefs || {}),
      },
    };
  } catch {
    return emptyWealthState();
  }
}

interface WealthContextValue {
  state: WealthStoreState;
  setUiMode: (mode: UiExperienceMode) => void;
  setLearningLevel: (level: LearningLevel) => void;
  setThemeVariant: (theme: ThemeVariant) => void;
  setAppearance: (settings: AppearanceSettings) => void;
  updateAppearance: (patch: Partial<AppearanceSettings>) => void;
  resetAppearance: () => void;
  activeAppearance: AppearanceSettings;
  previewAppearance: AppearanceSettings | null;
  setPreviewAppearance: (settings: AppearanceSettings | null) => void;
  setOnboardingCompleted: (done: boolean) => void;
  updateDashboardPrefs: (patch: Partial<DashboardSectionPrefs>) => void;
  updateNewsAlertPrefs: (patch: Partial<NewsAlertPrefs>) => void;
  setEssentialMonthlyOverride: (amount: number | null) => void;
  // Assets & Liabilities
  upsertAsset: (item: Omit<AssetItem, 'id'> & { id?: string }) => void;
  deleteAsset: (id: string) => void;
  upsertLiability: (item: Omit<LiabilityItem, 'id'> & { id?: string }) => void;
  deleteLiability: (id: string) => void;
  // Debts
  upsertDebt: (item: Omit<DebtRecord, 'id' | 'payments'> & { id?: string; payments?: DebtPaymentLog[] }) => void;
  recordDebtPayment: (debtId: string, payment: Omit<DebtPaymentLog, 'id'>) => void;
  deleteDebt: (id: string) => void;
  // Kenyan Investments (clearly marked manual entries)
  upsertTbillBond: (item: Omit<TbillBondRecord, 'id' | 'isManualEntry'> & { id?: string }) => void;
  deleteTbillBond: (id: string) => void;
  upsertSacco: (item: Omit<SaccoRecord, 'id' | 'isManualEntry'> & { id?: string }) => void;
  deleteSacco: (id: string) => void;
  upsertMmf: (item: Omit<MmfRecord, 'id' | 'isManualEntry'> & { id?: string }) => void;
  deleteMmf: (id: string) => void;
  upsertHolding: (item: Omit<StockEtfHolding, 'id' | 'isManualEntry'> & { id?: string }) => void;
  deleteHolding: (id: string) => void;
  // Calendar
  upsertCalendarEvent: (ev: Omit<CalendarEvent, 'id'> & { id?: string }) => void;
  toggleCalendarEvent: (id: string) => void;
  deleteCalendarEvent: (id: string) => void;
  // Business Finance
  upsertBusinessAccount: (acc: Omit<BusinessAccount, 'id'> & { id?: string }) => void;
  deleteBusinessAccount: (id: string) => void;
  upsertBusinessRecord: (rec: Omit<BusinessRecord, 'id'> & { id?: string }) => void;
  toggleBusinessSettled: (id: string) => void;
  deleteBusinessRecord: (id: string) => void;
  upsertBusinessEntity: (ent: Omit<BusinessEntity, 'id'> & { id?: string }) => void;
  deleteBusinessEntity: (id: string) => void;
  // Markets Watchlist & Alerts
  addWatchItem: (item: Omit<MarketWatchItem, 'id'>) => void;
  deleteWatchItem: (id: string) => void;
  addMarketAlert: (alert: Omit<MarketAlert, 'id'>) => void;
  toggleMarketAlert: (id: string) => void;
  deleteMarketAlert: (id: string) => void;
  // Family Planning
  upsertFamilyPlan: (plan: Omit<FamilySharedPlan, 'id'> & { id?: string }) => void;
  deleteFamilyPlan: (id: string) => void;
  // Academy
  toggleLessonComplete: (lessonId: string) => void;
  // Phase Two Expansion CRUD
  addNetWorthSnapshot: (snap: Omit<NetWorthSnapshot, 'id'>) => void;
  deleteNetWorthSnapshot: (id: string) => void;
  upsertInsurancePolicy: (pol: Omit<InsurancePolicy, 'id' | 'claims'> & { id?: string; claims?: InsuranceClaimLog[] }) => void;
  addInsuranceClaim: (policyId: string, claim: Omit<InsuranceClaimLog, 'id'>) => void;
  deleteInsurancePolicy: (id: string) => void;
  addVaultDocument: (doc: Omit<VaultDocumentRecord, 'id'>) => void;
  deleteVaultDocument: (id: string) => void;
  upsertKnowledgeEntry: (entry: Omit<KnowledgeEntry, 'id'> & { id?: string }) => void;
  setKnowledgeStatus: (id: string, status: KnowledgeEntry['status']) => void;
  deleteKnowledgeEntry: (id: string) => void;
  upsertPassiveIncome: (item: Omit<PassiveIncomeItem, 'id'> & { id?: string }) => void;
  deletePassiveIncome: (id: string) => void;
  addSimTrade: (trade: Omit<SimTradeRecord, 'id'>) => void;
  deleteSimTrade: (id: string) => void;
  // Totals converted to reportingCurrency
  personalTotals: {
    extraAssetsValue: number;
    personalLiabilitiesValue: number;
    kenyanInvestmentsValue: number;
    totalMonthlyDebtService: number;
    totalDebtsOwedByMe: number;
    totalDebtsOwedToMe: number;
    realisedStockProfit: number;
    unrealisedStockProfit: number;
    totalPassiveMonthly: number;
  };
  exportWealthJson: () => string;
  importWealthJson: (raw: string) => { ok: boolean; message: string };
}

const WealthContext = createContext<WealthContextValue | null>(null);

export function WealthProvider({ children }: { children: React.ReactNode }) {
  const { authMode, firebaseUser, convert, reportingCurrency } = useFinance();
  const scopeId = authMode === 'authenticated' && firebaseUser?.uid ? firebaseUser.uid : 'guest';
  const storageKey = `${STORAGE_PREFIX}${scopeId}`;

  const [state, setState] = useState<WealthStoreState>(() => loadState(storageKey));
  const [previewAppearance, setPreviewAppearance] = useState<AppearanceSettings | null>(null);

  const activeAppearance = previewAppearance ?? state.appearance;

  useEffect(() => {
    setState(loadState(storageKey));
  }, [storageKey]);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Storage quota exceeded — fail gracefully without crashing UI
    }
  }, [storageKey, state]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.themeVariant);
  }, [state.themeVariant]);

  // Apply full Appearance & Personalisation tokens globally and react to OS dark/light changes
  useEffect(() => {
    applyAppearanceToDom(activeAppearance);
    if (activeAppearance.mode !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const handler = () => applyAppearanceToDom(activeAppearance);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [activeAppearance]);

  const setUiMode = useCallback((uiMode: UiExperienceMode) => {
    setState((s) => ({ ...s, uiMode }));
  }, []);

  const setLearningLevel = useCallback((learningLevel: LearningLevel) => {
    setState((s) => ({ ...s, learningLevel }));
  }, []);

  const setThemeVariant = useCallback((themeVariant: ThemeVariant) => {
    const presetMap: Record<ThemeVariant, AppearanceSettings['preset']> = {
      obsidian: 'midnight_elite',
      emerald: 'emerald_luxury',
      charcoal: 'minimal_grey',
    };
    setState((s) => ({
      ...s,
      themeVariant,
      appearance: { ...s.appearance, mode: 'dark', preset: presetMap[themeVariant] },
    }));
  }, []);

  const setAppearance = useCallback((appearance: AppearanceSettings) => {
    setState((s) => ({ ...s, appearance }));
  }, []);

  const updateAppearance = useCallback((patch: Partial<AppearanceSettings>) => {
    setState((s) => ({ ...s, appearance: { ...s.appearance, ...patch } }));
  }, []);

  const resetAppearance = useCallback(() => {
    setState((s) => ({
      ...s,
      themeVariant: 'obsidian',
      appearance: { ...DEFAULT_APPEARANCE },
    }));
  }, []);

  const setOnboardingCompleted = useCallback((onboardingCompleted: boolean) => {
    setState((s) => ({ ...s, onboardingCompleted }));
  }, []);

  const updateDashboardPrefs = useCallback((patch: Partial<DashboardSectionPrefs>) => {
    setState((s) => ({ ...s, dashboardPrefs: { ...s.dashboardPrefs, ...patch } }));
  }, []);

  const updateNewsAlertPrefs = useCallback((patch: Partial<NewsAlertPrefs>) => {
    setState((s) => ({ ...s, newsAlertPrefs: { ...s.newsAlertPrefs, ...patch } }));
  }, []);

  const setEssentialMonthlyOverride = useCallback((essentialMonthlyOverride: number | null) => {
    setState((s) => ({ ...s, essentialMonthlyOverride }));
  }, []);

  const upsertAsset = useCallback((item: Omit<AssetItem, 'id'> & { id?: string }) => {
    const id = item.id || generateSafeId('asset');
    setState((s) => {
      const next = { ...item, id };
      const idx = s.assets.findIndex((a) => a.id === id);
      const assets = idx >= 0 ? s.assets.map((a) => (a.id === id ? next : a)) : [next, ...s.assets];
      return { ...s, assets };
    });
  }, []);

  const deleteAsset = useCallback((id: string) => {
    setState((s) => ({ ...s, assets: s.assets.filter((a) => a.id !== id) }));
  }, []);

  const upsertLiability = useCallback((item: Omit<LiabilityItem, 'id'> & { id?: string }) => {
    const id = item.id || generateSafeId('liab');
    setState((s) => {
      const next = { ...item, id };
      const idx = s.liabilities.findIndex((a) => a.id === id);
      const liabilities =
        idx >= 0 ? s.liabilities.map((a) => (a.id === id ? next : a)) : [next, ...s.liabilities];
      return { ...s, liabilities };
    });
  }, []);

  const deleteLiability = useCallback((id: string) => {
    setState((s) => ({ ...s, liabilities: s.liabilities.filter((a) => a.id !== id) }));
  }, []);

  const upsertDebt = useCallback(
    (item: Omit<DebtRecord, 'id' | 'payments'> & { id?: string; payments?: DebtPaymentLog[] }) => {
      const id = item.id || generateSafeId('debt');
      setState((s) => {
        const existing = s.debts.find((d) => d.id === id);
        const next: DebtRecord = {
          ...item,
          id,
          payments: item.payments ?? existing?.payments ?? [],
        };
        const debts = existing ? s.debts.map((d) => (d.id === id ? next : d)) : [next, ...s.debts];
        return { ...s, debts };
      });
    },
    [],
  );

  const recordDebtPayment = useCallback((debtId: string, payment: Omit<DebtPaymentLog, 'id'>) => {
    const p: DebtPaymentLog = { ...payment, id: generateSafeId('dpay') };
    setState((s) => ({
      ...s,
      debts: s.debts.map((d) =>
        d.id !== debtId
          ? d
          : {
              ...d,
              outstandingAmount: Math.max(0, Number((d.outstandingAmount - payment.amount).toFixed(2))),
              payments: [p, ...d.payments],
            },
      ),
    }));
  }, []);

  const deleteDebt = useCallback((id: string) => {
    setState((s) => ({ ...s, debts: s.debts.filter((d) => d.id !== id) }));
  }, []);

  const upsertTbillBond = useCallback(
    (item: Omit<TbillBondRecord, 'id' | 'isManualEntry'> & { id?: string }) => {
      const id = item.id || generateSafeId('tb');
      setState((s) => {
        const next: TbillBondRecord = { ...item, id, isManualEntry: true };
        const exists = s.tbillBonds.some((x) => x.id === id);
        return {
          ...s,
          tbillBonds: exists ? s.tbillBonds.map((x) => (x.id === id ? next : x)) : [next, ...s.tbillBonds],
        };
      });
    },
    [],
  );

  const deleteTbillBond = useCallback((id: string) => {
    setState((s) => ({ ...s, tbillBonds: s.tbillBonds.filter((x) => x.id !== id) }));
  }, []);

  const upsertSacco = useCallback(
    (item: Omit<SaccoRecord, 'id' | 'isManualEntry'> & { id?: string }) => {
      const id = item.id || generateSafeId('sacco');
      setState((s) => {
        const next: SaccoRecord = { ...item, id, isManualEntry: true };
        const exists = s.saccos.some((x) => x.id === id);
        return {
          ...s,
          saccos: exists ? s.saccos.map((x) => (x.id === id ? next : x)) : [next, ...s.saccos],
        };
      });
    },
    [],
  );

  const deleteSacco = useCallback((id: string) => {
    setState((s) => ({ ...s, saccos: s.saccos.filter((x) => x.id !== id) }));
  }, []);

  const upsertMmf = useCallback(
    (item: Omit<MmfRecord, 'id' | 'isManualEntry'> & { id?: string }) => {
      const id = item.id || generateSafeId('mmf');
      setState((s) => {
        const next: MmfRecord = { ...item, id, isManualEntry: true };
        const exists = s.mmfs.some((x) => x.id === id);
        return {
          ...s,
          mmfs: exists ? s.mmfs.map((x) => (x.id === id ? next : x)) : [next, ...s.mmfs],
        };
      });
    },
    [],
  );

  const deleteMmf = useCallback((id: string) => {
    setState((s) => ({ ...s, mmfs: s.mmfs.filter((x) => x.id !== id) }));
  }, []);

  const upsertHolding = useCallback(
    (item: Omit<StockEtfHolding, 'id' | 'isManualEntry'> & { id?: string }) => {
      const id = item.id || generateSafeId('stk');
      setState((s) => {
        const next: StockEtfHolding = { ...item, id, isManualEntry: true };
        const exists = s.holdings.some((x) => x.id === id);
        return {
          ...s,
          holdings: exists ? s.holdings.map((x) => (x.id === id ? next : x)) : [next, ...s.holdings],
        };
      });
    },
    [],
  );

  const deleteHolding = useCallback((id: string) => {
    setState((s) => ({ ...s, holdings: s.holdings.filter((x) => x.id !== id) }));
  }, []);

  const upsertCalendarEvent = useCallback((ev: Omit<CalendarEvent, 'id'> & { id?: string }) => {
    const id = ev.id || generateSafeId('cal');
    setState((s) => {
      const next = { ...ev, id };
      const exists = s.calendarEvents.some((x) => x.id === id);
      return {
        ...s,
        calendarEvents: exists
          ? s.calendarEvents.map((x) => (x.id === id ? next : x))
          : [next, ...s.calendarEvents],
      };
    });
  }, []);

  const toggleCalendarEvent = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      calendarEvents: s.calendarEvents.map((e) => (e.id === id ? { ...e, completed: !e.completed } : e)),
    }));
  }, []);

  const deleteCalendarEvent = useCallback((id: string) => {
    setState((s) => ({ ...s, calendarEvents: s.calendarEvents.filter((x) => x.id !== id) }));
  }, []);

  const upsertBusinessAccount = useCallback((acc: Omit<BusinessAccount, 'id'> & { id?: string }) => {
    const id = acc.id || generateSafeId('bacc');
    setState((s) => {
      const next = { ...acc, id };
      const exists = s.businessAccounts.some((x) => x.id === id);
      return {
        ...s,
        businessAccounts: exists
          ? s.businessAccounts.map((x) => (x.id === id ? next : x))
          : [next, ...s.businessAccounts],
      };
    });
  }, []);

  const deleteBusinessAccount = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      businessAccounts: s.businessAccounts.filter((x) => x.id !== id),
      businessRecords: s.businessRecords.filter((r) => r.accountId !== id),
    }));
  }, []);

  const upsertBusinessRecord = useCallback((rec: Omit<BusinessRecord, 'id'> & { id?: string }) => {
    const id = rec.id || generateSafeId('brec');
    setState((s) => {
      const next = { ...rec, id };
      const exists = s.businessRecords.some((x) => x.id === id);
      return {
        ...s,
        businessRecords: exists
          ? s.businessRecords.map((x) => (x.id === id ? next : x))
          : [next, ...s.businessRecords],
      };
    });
  }, []);

  const toggleBusinessSettled = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      businessRecords: s.businessRecords.map((r) => (r.id === id ? { ...r, settled: !r.settled } : r)),
    }));
  }, []);

  const deleteBusinessRecord = useCallback((id: string) => {
    setState((s) => ({ ...s, businessRecords: s.businessRecords.filter((x) => x.id !== id) }));
  }, []);

  const upsertBusinessEntity = useCallback((ent: Omit<BusinessEntity, 'id'> & { id?: string }) => {
    const id = ent.id || generateSafeId('bent');
    setState((s) => {
      const next = { ...ent, id };
      const exists = s.businessEntities.some((x) => x.id === id);
      return {
        ...s,
        businessEntities: exists
          ? s.businessEntities.map((x) => (x.id === id ? next : x))
          : [next, ...s.businessEntities],
      };
    });
  }, []);

  const deleteBusinessEntity = useCallback((id: string) => {
    setState((s) => ({ ...s, businessEntities: s.businessEntities.filter((x) => x.id !== id) }));
  }, []);

  const addWatchItem = useCallback((item: Omit<MarketWatchItem, 'id'>) => {
    const id = generateSafeId('watch');
    setState((s) => ({ ...s, watchlist: [{ ...item, id }, ...s.watchlist] }));
  }, []);

  const deleteWatchItem = useCallback((id: string) => {
    setState((s) => ({ ...s, watchlist: s.watchlist.filter((w) => w.id !== id) }));
  }, []);

  const addMarketAlert = useCallback((alert: Omit<MarketAlert, 'id'>) => {
    const id = generateSafeId('alert');
    setState((s) => ({ ...s, marketAlerts: [{ ...alert, id }, ...s.marketAlerts] }));
  }, []);

  const toggleMarketAlert = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      marketAlerts: s.marketAlerts.map((a) => (a.id === id ? { ...a, active: !a.active } : a)),
    }));
  }, []);

  const deleteMarketAlert = useCallback((id: string) => {
    setState((s) => ({ ...s, marketAlerts: s.marketAlerts.filter((a) => a.id !== id) }));
  }, []);

  const upsertFamilyPlan = useCallback((plan: Omit<FamilySharedPlan, 'id'> & { id?: string }) => {
    const id = plan.id || generateSafeId('fplan');
    setState((s) => {
      const next = { ...plan, id };
      const exists = s.familyPlans.some((x) => x.id === id);
      return {
        ...s,
        familyPlans: exists ? s.familyPlans.map((x) => (x.id === id ? next : x)) : [next, ...s.familyPlans],
      };
    });
  }, []);

  const deleteFamilyPlan = useCallback((id: string) => {
    setState((s) => ({ ...s, familyPlans: s.familyPlans.filter((x) => x.id !== id) }));
  }, []);

  const toggleLessonComplete = useCallback((lessonId: string) => {
    setState((s) => {
      const set = new Set(s.completedLessons);
      if (set.has(lessonId)) set.delete(lessonId);
      else set.add(lessonId);
      return { ...s, completedLessons: Array.from(set) };
    });
  }, []);

  const addNetWorthSnapshot = useCallback((snap: Omit<NetWorthSnapshot, 'id'>) => {
    const id = generateSafeId('nws');
    setState((s) => {
      const next = [{ ...snap, id }, ...s.netWorthSnapshots].sort((a, b) => a.date.localeCompare(b.date));
      return { ...s, netWorthSnapshots: next };
    });
  }, []);

  const deleteNetWorthSnapshot = useCallback((id: string) => {
    setState((s) => ({ ...s, netWorthSnapshots: s.netWorthSnapshots.filter((x) => x.id !== id) }));
  }, []);

  const upsertInsurancePolicy = useCallback(
    (pol: Omit<InsurancePolicy, 'id' | 'claims'> & { id?: string; claims?: InsuranceClaimLog[] }) => {
      const id = pol.id || generateSafeId('ins');
      setState((s) => {
        const existing = s.insurancePolicies.find((x) => x.id === id);
        const next: InsurancePolicy = { ...pol, id, claims: pol.claims ?? existing?.claims ?? [] };
        return {
          ...s,
          insurancePolicies: existing
            ? s.insurancePolicies.map((x) => (x.id === id ? next : x))
            : [next, ...s.insurancePolicies],
        };
      });
    },
    [],
  );

  const addInsuranceClaim = useCallback((policyId: string, claim: Omit<InsuranceClaimLog, 'id'>) => {
    const c: InsuranceClaimLog = { ...claim, id: generateSafeId('clm') };
    setState((s) => ({
      ...s,
      insurancePolicies: s.insurancePolicies.map((p) =>
        p.id === policyId ? { ...p, claims: [c, ...p.claims] } : p,
      ),
    }));
  }, []);

  const deleteInsurancePolicy = useCallback((id: string) => {
    setState((s) => ({ ...s, insurancePolicies: s.insurancePolicies.filter((x) => x.id !== id) }));
  }, []);

  const addVaultDocument = useCallback((doc: Omit<VaultDocumentRecord, 'id'>) => {
    const id = generateSafeId('vdoc');
    setState((s) => ({ ...s, vaultDocuments: [{ ...doc, id }, ...s.vaultDocuments] }));
  }, []);

  const deleteVaultDocument = useCallback((id: string) => {
    setState((s) => ({ ...s, vaultDocuments: s.vaultDocuments.filter((x) => x.id !== id) }));
  }, []);

  const upsertKnowledgeEntry = useCallback((entry: Omit<KnowledgeEntry, 'id'> & { id?: string }) => {
    const id = entry.id || generateSafeId('ke');
    setState((s) => {
      const next = { ...entry, id };
      const exists = s.knowledgeEntries.some((x) => x.id === id);
      return {
        ...s,
        knowledgeEntries: exists
          ? s.knowledgeEntries.map((x) => (x.id === id ? next : x))
          : [next, ...s.knowledgeEntries],
      };
    });
  }, []);

  const setKnowledgeStatus = useCallback((id: string, status: KnowledgeEntry['status']) => {
    setState((s) => ({
      ...s,
      knowledgeEntries: s.knowledgeEntries.map((e) => (e.id === id ? { ...e, status } : e)),
    }));
  }, []);

  const deleteKnowledgeEntry = useCallback((id: string) => {
    setState((s) => ({ ...s, knowledgeEntries: s.knowledgeEntries.filter((x) => x.id !== id) }));
  }, []);

  const upsertPassiveIncome = useCallback((item: Omit<PassiveIncomeItem, 'id'> & { id?: string }) => {
    const id = item.id || generateSafeId('pi');
    setState((s) => {
      const next = { ...item, id };
      const exists = s.passiveIncomeItems.some((x) => x.id === id);
      return {
        ...s,
        passiveIncomeItems: exists
          ? s.passiveIncomeItems.map((x) => (x.id === id ? next : x))
          : [next, ...s.passiveIncomeItems],
      };
    });
  }, []);

  const deletePassiveIncome = useCallback((id: string) => {
    setState((s) => ({ ...s, passiveIncomeItems: s.passiveIncomeItems.filter((x) => x.id !== id) }));
  }, []);

  const addSimTrade = useCallback((trade: Omit<SimTradeRecord, 'id'>) => {
    const id = generateSafeId('sim');
    setState((s) => ({ ...s, simTrades: [{ ...trade, id }, ...s.simTrades] }));
  }, []);

  const deleteSimTrade = useCallback((id: string) => {
    setState((s) => ({ ...s, simTrades: s.simTrades.filter((x) => x.id !== id) }));
  }, []);

  const personalTotals = useMemo(() => {
    const extraAssetsValue = state.assets
      .filter((a) => a.scope === 'personal')
      .reduce((sum, a) => sum + convert(a.currentValue, a.currency, reportingCurrency).convertedAmount, 0);

    const personalLiabilitiesValue = state.liabilities
      .filter((l) => l.scope === 'personal')
      .reduce((sum, l) => sum + convert(l.balance, l.currency, reportingCurrency).convertedAmount, 0);

    const tbillVal = state.tbillBonds.reduce(
      (sum, t) => sum + convert(t.purchasePrice, t.currency, reportingCurrency).convertedAmount,
      0,
    );
    const saccoVal = state.saccos.reduce(
      (sum, s) => sum + convert(s.shareCapital + s.deposits, s.currency, reportingCurrency).convertedAmount,
      0,
    );
    const mmfVal = state.mmfs.reduce(
      (sum, m) => sum + convert(m.currentValue, m.currency, reportingCurrency).convertedAmount,
      0,
    );
    const stkVal = state.holdings.reduce(
      (sum, h) => sum + convert(h.shares * h.currentPrice, h.currency, reportingCurrency).convertedAmount,
      0,
    );

    const realisedStockProfit = state.holdings.reduce(
      (sum, h) => sum + convert(h.realisedProfit, h.currency, reportingCurrency).convertedAmount,
      0,
    );
    const unrealisedStockProfit = state.holdings.reduce(
      (sum, h) =>
        sum +
        convert((h.currentPrice - h.avgBuyPrice) * h.shares, h.currency, reportingCurrency).convertedAmount,
      0,
    );

    const owedByMeDebts = state.debts.filter((d) => d.direction === 'owed_by_me');
    const totalDebtsOwedByMe = owedByMeDebts.reduce(
      (sum, d) => sum + convert(d.outstandingAmount, d.currency, reportingCurrency).convertedAmount,
      0,
    );
    const totalDebtsOwedToMe = state.debts
      .filter((d) => d.direction === 'owed_to_me')
      .reduce((sum, d) => sum + convert(d.outstandingAmount, d.currency, reportingCurrency).convertedAmount, 0);

    const totalMonthlyDebtService = owedByMeDebts.reduce((sum, d) => {
      if (d.outstandingAmount <= 0) return sum;
      const factor =
        d.repaymentFrequency === 'weekly'
          ? 4.33
          : d.repaymentFrequency === 'biweekly'
          ? 2.17
          : d.repaymentFrequency === 'quarterly'
          ? 1 / 3
          : 1;
      return sum + convert(d.minimumPayment * factor, d.currency, reportingCurrency).convertedAmount;
    }, 0);

    const saccoLoans = state.saccos.reduce(
      (sum, s) => sum + convert(s.loanBalance, s.currency, reportingCurrency).convertedAmount,
      0,
    );

    const totalPassiveMonthly = state.passiveIncomeItems.reduce(
      (sum, p) => sum + convert(p.monthlyAmount, p.currency, reportingCurrency).convertedAmount,
      0,
    );

    return {
      extraAssetsValue,
      personalLiabilitiesValue: personalLiabilitiesValue + totalDebtsOwedByMe + saccoLoans,
      kenyanInvestmentsValue: tbillVal + saccoVal + mmfVal + stkVal,
      totalMonthlyDebtService,
      totalDebtsOwedByMe,
      totalDebtsOwedToMe,
      realisedStockProfit,
      unrealisedStockProfit,
      totalPassiveMonthly,
    };
  }, [state, convert, reportingCurrency]);

  const exportWealthJson = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const importWealthJson = useCallback((raw: string) => {
    try {
      const parsed = JSON.parse(raw) as Partial<WealthStoreState>;
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, message: 'Invalid JSON payload.' };
      }
      setState((prev) => ({
        ...prev,
        ...parsed,
        uiMode: parsed.uiMode === 'advanced' ? 'advanced' : prev.uiMode,
        appearance: {
          ...prev.appearance,
          ...(parsed.appearance && typeof parsed.appearance === 'object' ? parsed.appearance : {}),
        },
      }));
      return { ok: true, message: 'Wealth intelligence records imported locally.' };
    } catch {
      return { ok: false, message: 'Could not parse JSON backup.' };
    }
  }, []);

  const value: WealthContextValue = {
    state,
    setUiMode,
    setLearningLevel,
    setThemeVariant,
    setAppearance,
    updateAppearance,
    resetAppearance,
    activeAppearance,
    previewAppearance,
    setPreviewAppearance,
    setOnboardingCompleted,
    updateDashboardPrefs,
    updateNewsAlertPrefs,
    setEssentialMonthlyOverride,
    upsertAsset,
    deleteAsset,
    upsertLiability,
    deleteLiability,
    upsertDebt,
    recordDebtPayment,
    deleteDebt,
    upsertTbillBond,
    deleteTbillBond,
    upsertSacco,
    deleteSacco,
    upsertMmf,
    deleteMmf,
    upsertHolding,
    deleteHolding,
    upsertCalendarEvent,
    toggleCalendarEvent,
    deleteCalendarEvent,
    upsertBusinessAccount,
    deleteBusinessAccount,
    upsertBusinessRecord,
    toggleBusinessSettled,
    deleteBusinessRecord,
    upsertBusinessEntity,
    deleteBusinessEntity,
    addWatchItem,
    deleteWatchItem,
    addMarketAlert,
    toggleMarketAlert,
    deleteMarketAlert,
    upsertFamilyPlan,
    deleteFamilyPlan,
    toggleLessonComplete,
    addNetWorthSnapshot,
    deleteNetWorthSnapshot,
    upsertInsurancePolicy,
    addInsuranceClaim,
    deleteInsurancePolicy,
    addVaultDocument,
    deleteVaultDocument,
    upsertKnowledgeEntry,
    setKnowledgeStatus,
    deleteKnowledgeEntry,
    upsertPassiveIncome,
    deletePassiveIncome,
    addSimTrade,
    deleteSimTrade,
    personalTotals,
    exportWealthJson,
    importWealthJson,
  };

  return <WealthContext.Provider value={value}>{children}</WealthContext.Provider>;
}

export function useWealth() {
  const ctx = useContext(WealthContext);
  if (!ctx) throw new Error('useWealth must be used inside WealthProvider');
  return ctx;
}
