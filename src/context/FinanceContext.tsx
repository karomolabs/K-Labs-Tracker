import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updatePassword,
  updateProfile as updateFirebaseProfile,
  type User,
} from 'firebase/auth';
import { isEmbeddedAndroidWebView } from '../lib/runtime';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType, testConnection } from '../lib/firebase';
import { convertAmount, generateSafeId, sha256Hex } from '../lib/currency';
import { buildGuestDemoState, createStarterFundTemplates, GUEST_USER_ID } from '../lib/demoData';
import type {
  AuditLog,
  BackupRecord,
  Budget,
  CurrencyCode,
  ExchangeRate,
  FinancialGoal,
  Fund,
  GoalLineItem,
  InvestmentItem,
  LockType,
  NotificationItem,
  PaymentMethod,
  ReportingPeriod,
  Transaction,
  UserProfile,
} from '../types/finance';

export type AuthMode = 'loading' | 'guest' | 'authenticated' | 'signed_out';

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone: 'success' | 'error' | 'info' | 'warning';
}

export interface CustomCategoriesMap {
  income: string[];
  expense: string[];
  savings: string[];
  investment: string[];
}

const DEFAULT_CUSTOM_CATEGORIES: CustomCategoriesMap = {
  income: [],
  expense: [],
  savings: [],
  investment: [],
};

interface FinanceContextValue {
  authMode: AuthMode;
  firebaseUser: User | null;
  profile: UserProfile | null;
  avatarDataUrl: string | null;
  customCategories: CustomCategoriesMap;
  funds: Fund[];
  transactions: Transaction[];
  investments: InvestmentItem[];
  goals: FinancialGoal[];
  budgets: Budget[];
  exchangeRates: ExchangeRate[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
  backups: BackupRecord[];
  reportingCurrency: CurrencyCode;
  period: ReportingPeriod;
  hideBalances: boolean;
  dataLoading: boolean;
  toasts: ToastMessage[];
  dbOnline: boolean;
  // Actions
  setPeriod: (p: ReportingPeriod) => void;
  setHideBalances: (v: boolean) => void;
  setAvatar: (dataUrl: string | null) => { ok: boolean; error?: string };
  addCustomCategory: (kind: keyof CustomCategoriesMap, name: string) => void;
  enterGuestMode: () => void;
  signInWithGoogle: () => Promise<void>;
  registerWithEmailPassword: (input: {
    displayName: string;
    email: string;
    phone?: string;
    password: string;
  }) => Promise<{ ok: boolean; message: string; code?: string }>;
  loginWithEmailPassword: (email: string, password: string) => Promise<{ ok: boolean; message: string; code?: string }>;
  resendVerificationEmail: (email: string, password: string) => Promise<{ ok: boolean; message: string }>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; message: string }>;
  changeUserPassword: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; message: string }>;
  deleteUserAccount: (currentPassword?: string) => Promise<{ ok: boolean; message: string }>;
  signOutUser: () => Promise<void>;
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  resetGuestSandbox: () => void;
  transferGuestDataToAccount: () => Promise<{ ok: boolean; message: string }>;
  clearAllData: () => Promise<{ ok: boolean; message: string }>;
  toggleSurvivalMode: () => Promise<void>;
  // Data CRUD
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  seedStarterFundsForUser: () => Promise<void>;
  createFund: (input: Omit<Fund, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateFund: (fundId: string, patch: Partial<Fund>) => Promise<void>;
  deleteFund: (fundId: string) => Promise<void>;
  addTransaction: (input: {
    type: Transaction['type'];
    amount: number;
    currency: CurrencyCode;
    category: string;
    title: string;
    note?: string;
    date: string;
    time?: string;
    paymentMethod?: PaymentMethod;
    fundId?: string;
    targetFundId?: string;
    allocationName?: string;
    goalId?: string;
    recurring?: boolean;
    recurrenceRule?: Transaction['recurrenceRule'];
    status?: Transaction['status'];
    receiptRef?: string;
    idempotencyKey?: string;
    overrideProtectedLock?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateTransaction: (txId: string, patch: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (txId: string) => Promise<void>;
  upsertInvestment: (input: Omit<InvestmentItem, 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  completeInvestment: (invId: string, finalValue: number) => Promise<void>;
  deleteInvestment: (invId: string) => Promise<void>;
  upsertGoal: (goal: Omit<FinancialGoal, 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteGoal: (goalId: string) => Promise<void>;
  contributeToGoal: (goalId: string, amount: number, itemId?: string, note?: string) => Promise<void>;
  spendFromGoal: (goalId: string, amount: number, itemId?: string, note?: string) => Promise<void>;
  upsertBudget: (budget: Omit<Budget, 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteBudget: (budgetId: string) => Promise<void>;
  upsertExchangeRate: (rate: Omit<ExchangeRate, 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteExchangeRate: (rateId: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  recordBackup: (label: string, format: 'json' | 'csv', recordCount: number, checksum: string) => Promise<void>;
  restoreFromJson: (raw: string) => Promise<{ ok: boolean; message: string }>;
  verifyLockOverridePin: (pin: string) => Promise<boolean>;
  // Derived helpers
  filteredTransactions: Transaction[];
  metrics: {
    totalIncome: number;
    totalExpenses: number;
    totalSavingsLogged: number;
    totalInvestments: number;
    availableBalance: number;
    totalSavingsInFunds: number;
    savingsRatePct: number;
    monthlyIncome: number;
    monthlyExpenses: number;
    monthlySavings: number;
    monthlyInvestments: number;
    moneyLeftToday: number;
    daysLeftInMonth: number;
  };
  convert: (amount: number, from: CurrencyCode, to?: CurrencyCode) => ReturnType<typeof convertAmount>;
}

const GUEST_STORAGE_KEY = 'klabs_tracker_guest_sandbox_v1';
const AVATAR_KEY_PREFIX = 'karomo_labs_avatar_';
const CATS_KEY_PREFIX = 'karomo_labs_categories_';

const FinanceContext = createContext<FinanceContextValue | null>(null);

function sanitizeForFirestore<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

function getDateCutoff(period: ReportingPeriod): string | null {
  if (period === 'all') return null;
  const now = new Date();
  const d = new Date(now);
  if (period === 'week') d.setDate(now.getDate() - 7);
  else if (period === 'month') d.setDate(1);
  else if (period === 'quarter') d.setMonth(now.getMonth() - 3);
  else if (period === 'year') {
    d.setMonth(0);
    d.setDate(1);
  }
  return d.toISOString().slice(0, 10);
}

function tsToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function sortTransactionsDesc(list: Transaction[]): Transaction[] {
  return [...list].sort((a, b) => {
    const dc = b.date.localeCompare(a.date);
    if (dc !== 0) return dc;
    return (b.time || '').localeCompare(a.time || '');
  });
}

function normalizeAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is disabled in Firebase Console for project gen-lang-client-0605949117. Enable it under Authentication → Sign-in method → Email/Password, or use Google Sign-In.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (code === 'auth/weak-password') {
    return 'Password is too weak. Use at least 8 characters with letters and numbers.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (code === 'auth/requires-recent-login') {
    return 'For security, please sign out and sign back in before completing this action.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Sign-in popup was blocked by your browser. Allow popups for this site and try again.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in window was closed before completing sign-in.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This app domain is not yet authorized in Firebase Console (Authentication → Settings → Authorized domains).';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error. Please check your internet connection and try again.';
  }
  if (code === 'auth/invalid-api-key' || code === 'auth/app-not-authorized') {
    return 'Firebase configuration error. Check the Firebase project settings for this app.';
  }
  if (code === 'auth/operation-not-supported-in-this-environment' || code === 'auth/web-storage-unsupported') {
    return 'Google popup sign-in is not supported in this APK WebView environment. Please use Email/Password sign-in, Chrome/PWA install, or a TWA wrapper.';
  }
  return err instanceof Error ? err.message : 'Authentication request could not be completed.';
}

function readStoredAvatar(uid: string): string | null {
  try {
    return localStorage.getItem(`${AVATAR_KEY_PREFIX}${uid}`);
  } catch {
    return null;
  }
}

function readStoredCategories(uid: string): CustomCategoriesMap {
  try {
    const raw = localStorage.getItem(`${CATS_KEY_PREFIX}${uid}`);
    if (!raw) return DEFAULT_CUSTOM_CATEGORIES;
    const parsed = JSON.parse(raw);
    return {
      income: Array.isArray(parsed.income) ? parsed.income : [],
      expense: Array.isArray(parsed.expense) ? parsed.expense : [],
      savings: Array.isArray(parsed.savings) ? parsed.savings : [],
      investment: Array.isArray(parsed.investment) ? parsed.investment : [],
    };
  } catch {
    return DEFAULT_CUSTOM_CATEGORIES;
  }
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [authMode, setAuthMode] = useState<AuthMode>('loading');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [dbOnline, setDbOnline] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(null);
  const [customCategories, setCustomCategories] = useState<CustomCategoriesMap>(DEFAULT_CUSTOM_CATEGORIES);
  const [funds, setFunds] = useState<Fund[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [investments, setInvestments] = useState<InvestmentItem[]>([]);
  const [goals, setGoals] = useState<FinancialGoal[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [exchangeRates, setExchangeRates] = useState<ExchangeRate[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [backups, setBackups] = useState<BackupRecord[]>([]);

  const [period, setPeriod] = useState<ReportingPeriod>('month');
  const [hideBalances, setHideBalances] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const recentKeysRef = useRef<Set<string>>(new Set());

  const activeUid = authMode === 'guest' ? GUEST_USER_ID : firebaseUser?.uid || GUEST_USER_ID;

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = generateSafeId('toast');
    setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setAvatar = useCallback(
    (dataUrl: string | null): { ok: boolean; error?: string } => {
      try {
        if (dataUrl) {
          localStorage.setItem(`${AVATAR_KEY_PREFIX}${activeUid}`, dataUrl);
        } else {
          localStorage.removeItem(`${AVATAR_KEY_PREFIX}${activeUid}`);
        }
      } catch {
        const msg =
          'Could not save your profile photo because device storage is full or blocked. Try a smaller image.';
        pushToast({
          title: 'Photo not saved',
          detail: msg,
          tone: 'error',
        });
        return { ok: false, error: msg };
      }
      setAvatarDataUrl(dataUrl);
      pushToast({
        title: dataUrl ? 'Profile photo updated' : 'Profile photo removed',
        detail: dataUrl ? 'Saved privately on this device.' : 'Showing your circular initial badge.',
        tone: 'success',
      });
      return { ok: true };
    },
    [activeUid, pushToast]
  );

  const addCustomCategory = useCallback(
    (kind: keyof CustomCategoriesMap, rawName: string) => {
      const name = rawName.trim().slice(0, 40);
      if (!name) return;
      setCustomCategories((prev) => {
        if (prev[kind].some((c) => c.toLowerCase() === name.toLowerCase())) return prev;
        const next: CustomCategoriesMap = {
          ...prev,
          [kind]: [...prev[kind], name],
        };
        try {
          localStorage.setItem(`${CATS_KEY_PREFIX}${activeUid}`, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      pushToast({ title: 'Category added', detail: `"${name}" is now available.`, tone: 'success' });
    },
    [activeUid, pushToast]
  );

  // Persist guest sandbox state to localStorage strictly when in guest mode
  const persistGuest = useCallback(
    (next: {
      profile: UserProfile | null;
      funds: Fund[];
      transactions: Transaction[];
      investments: InvestmentItem[];
      goals: FinancialGoal[];
      budgets: Budget[];
      exchangeRates: ExchangeRate[];
      notifications: NotificationItem[];
      auditLogs: AuditLog[];
      backups: BackupRecord[];
    }) => {
      try {
        localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota issues in sandbox
      }
    },
    []
  );

  const loadGuestState = useCallback(() => {
    setAvatarDataUrl(readStoredAvatar(GUEST_USER_ID));
    setCustomCategories(readStoredCategories(GUEST_USER_ID));
    try {
      const saved = localStorage.getItem(GUEST_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.profile?.userId === GUEST_USER_ID) {
          const demoFallback = buildGuestDemoState();
          setProfile({
            ...parsed.profile,
            memberSince:
              !parsed.profile.memberSince || parsed.profile.memberSince === '2025'
                ? '2026'
                : parsed.profile.memberSince,
          });
          setFunds(parsed.funds || []);
          setTransactions(sortTransactionsDesc(parsed.transactions || []));
          // Safe Phase 1 -> Phase 2 migration: seed investments only if property never existed
          setInvestments(Array.isArray(parsed.investments) ? parsed.investments : demoFallback.investments);
          setGoals(parsed.goals || []);
          setBudgets(parsed.budgets || []);
          setExchangeRates(parsed.exchangeRates || []);
          setNotifications(parsed.notifications || []);
          setAuditLogs(parsed.auditLogs || []);
          setBackups(parsed.backups || []);
          setAuthMode('guest');
          return;
        }
      }
    } catch {
      // fall back to fresh guest state
    }
    const demo = buildGuestDemoState();
    setProfile({ memberSince: '2026', ...demo.profile });
    setFunds(demo.funds);
    setTransactions(sortTransactionsDesc(demo.transactions));
    setInvestments(demo.investments);
    setGoals(demo.goals);
    setBudgets(demo.budgets);
    setExchangeRates(demo.exchangeRates);
    setNotifications(demo.notifications);
    setAuditLogs(demo.auditLogs);
    setBackups(demo.backups);
    persistGuest(demo);
    setAuthMode('guest');
  }, [persistGuest]);

  const enterGuestMode = useCallback(() => {
    loadGuestState();
    pushToast({
      title: 'Guest mode active',
      detail: 'Exploring isolated sample data. Sign in to save real records.',
      tone: 'info',
    });
  }, [loadGuestState, pushToast]);

  const resetGuestSandbox = useCallback(() => {
    if (authMode !== 'guest') return;
    localStorage.removeItem(GUEST_STORAGE_KEY);
    loadGuestState();
    pushToast({
      title: 'Sample data reset',
      detail: 'Guest sandbox restored to clean demonstration defaults.',
      tone: 'success',
    });
  }, [authMode, loadGuestState, pushToast]);

  const appendAudit = useCallback(
    async (action: string, entityType: string, entityId: string, summary: string) => {
      const logId = generateSafeId('aud');
      const nowIso = new Date().toISOString();
      if (authMode === 'guest') {
        const entry: AuditLog = {
          id: logId,
          userId: GUEST_USER_ID,
          action: action.slice(0, 80),
          entityType: entityType.slice(0, 48),
          entityId: entityId.slice(0, 128),
          summary: summary.slice(0, 280),
          timestampIso: nowIso,
        };
        setAuditLogs((prev) => [entry, ...prev]);
        return;
      }
      if (!firebaseUser) return;
      const path = `users/${firebaseUser.uid}/auditLogs/${logId}`;
      try {
        await setDoc(doc(db, 'users', firebaseUser.uid, 'auditLogs', logId), {
          id: logId,
          userId: firebaseUser.uid,
          action: action.slice(0, 80),
          entityType: entityType.slice(0, 48),
          entityId: entityId.slice(0, 128),
          summary: summary.slice(0, 280),
          createdAt: serverTimestamp(),
        });
        setAuditLogs((prev) => [
          {
            id: logId,
            userId: firebaseUser.uid,
            action: action.slice(0, 80),
            entityType: entityType.slice(0, 48),
            entityId: entityId.slice(0, 128),
            summary: summary.slice(0, 280),
            timestampIso: nowIso,
          },
          ...prev,
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [authMode, firebaseUser]
  );

  // Sync guest edits to localStorage
  useEffect(() => {
    if (authMode !== 'guest' || !profile) return;
    const t = setTimeout(() => {
      persistGuest({
        profile,
        funds,
        transactions,
        investments,
        goals,
        budgets,
        exchangeRates,
        notifications,
        auditLogs,
        backups,
      });
    }, 350);
    return () => clearTimeout(t);
  }, [authMode, profile, funds, transactions, investments, goals, budgets, exchangeRates, notifications, auditLogs, backups, persistGuest]);

  const loadAuthenticatedUserData = useCallback(async (user: User) => {
    setDataLoading(true);
    const uid = user.uid;
    setAvatarDataUrl(readStoredAvatar(uid));
    setCustomCategories(readStoredCategories(uid));
    try {
      const profileRef = doc(db, 'users', uid);
      let profileSnap = await getDoc(profileRef);

      let pendingPhone = '';
      try {
        pendingPhone = localStorage.getItem(`karomo_labs_pending_phone_${uid}`) || '';
      } catch {
        pendingPhone = '';
      }

      if (!profileSnap.exists()) {
        const newProfile: UserProfile = {
          userId: uid,
          displayName: (user.displayName || 'KAROMO LABS Member').slice(0, 100),
          email: (user.email || '').slice(0, 180),
          phone: pendingPhone.slice(0, 40),
          location: '',
          occupation: '',
          bio: '',
          memberSince: String(new Date().getFullYear()),
          role: 'member',
          reportingCurrency: 'KES',
          language: 'English',
          survivalMode: false,
          biometricEnabled: false,
          notificationsEnabled: true,
          goalAlertsEnabled: true,
          quietModeEnabled: false,
          twoFactorEnabled: false,
        };
        await setDoc(profileRef, {
          ...sanitizeForFirestore(newProfile as unknown as Record<string, unknown>),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        if (pendingPhone) {
          try {
            localStorage.removeItem(`karomo_labs_pending_phone_${uid}`);
          } catch {
            // ignore
          }
        }
        profileSnap = await getDoc(profileRef);
      } else if (pendingPhone && !(profileSnap.data() as UserProfile).phone) {
        await updateDoc(profileRef, {
          phone: pendingPhone.slice(0, 40),
          updatedAt: serverTimestamp(),
        });
        try {
          localStorage.removeItem(`karomo_labs_pending_phone_${uid}`);
        } catch {
          // ignore
        }
        profileSnap = await getDoc(profileRef);
      }

      const loadedProfile = profileSnap.data() as UserProfile;
      setProfile(loadedProfile);

      const loadCol = async <T,>(sub: string, maxDocs = 100): Promise<T[]> => {
        const colPath = `users/${uid}/${sub}`;
        try {
          const q = query(collection(db, 'users', uid, sub), where('userId', '==', uid), limit(maxDocs));
          const snap = await getDocs(q);
          return snap.docs.map((d) => {
            const raw = d.data() as Record<string, unknown>;
            return {
              ...raw,
              timestampIso: raw.createdAt ? tsToIso(raw.createdAt) : undefined,
            } as T;
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, colPath);
        }
      };

      const [f, t, inv, g, b, r, n, a, bk] = await Promise.all([
        loadCol<Fund>('funds', 50),
        loadCol<Transaction>('transactions', 250),
        loadCol<InvestmentItem>('investments', 80),
        loadCol<FinancialGoal>('goals', 40),
        loadCol<Budget>('budgets', 60),
        loadCol<ExchangeRate>('exchangeRates', 40),
        loadCol<NotificationItem>('notifications', 50),
        loadCol<AuditLog>('auditLogs', 80),
        loadCol<BackupRecord>('backups', 30),
      ]);

      setFunds(f);
      setTransactions(sortTransactionsDesc(t));
      setInvestments([...inv].sort((x, y) => y.dateInvested.localeCompare(x.dateInvested)));
      setGoals(g);
      setBudgets(b);
      setExchangeRates(r);
      setNotifications(n);
      setAuditLogs([...a].sort((x, y) => (y.timestampIso || '').localeCompare(x.timestampIso || '')));
      setBackups([...bk].sort((x, y) => (y.timestampIso || '').localeCompare(x.timestampIso || '')));
      setAuthMode('authenticated');
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${uid}`);
    } finally {
      setDataLoading(false);
    }
  }, []);

  // Boot connection check, live online/offline tracking, and auth listener
  useEffect(() => {
    const syncOnline = () => {
      if (!navigator.onLine) {
        setDbOnline(false);
      } else {
        testConnection().then(setDbOnline).catch(() => setDbOnline(false));
      }
    };
    syncOnline();
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        if (!user.emailVerified) {
          setFirebaseUser(null);
          setAuthMode('signed_out');
          pushToast({
            title: 'Email verification required',
            detail: 'Verify your email address (check your inbox) or continue in Guest mode.',
            tone: 'warning',
          });
          return;
        }
        setFirebaseUser(user);
        try {
          await loadAuthenticatedUserData(user);
        } catch (err) {
          console.error(err);
          const msg = err instanceof Error ? err.message.toLowerCase() : '';
          const looksOffline =
            !navigator.onLine || msg.includes('offline') || msg.includes('unavailable');
          if (looksOffline) {
            pushToast({
              title: 'Offline — showing saved data',
              detail:
                'Could not reach Firebase right now. Your cached records remain available or you can continue in Guest mode.',
              tone: 'warning',
            });
            setAuthMode('authenticated');
          } else {
            setAuthMode('signed_out');
          }
        }
      } else {
        setFirebaseUser(null);
        // Default first visit directly into Guest mode so the user can explore immediately
        loadGuestState();
      }
    });

    // Finish any redirect-based Google sign-in started on Android WebView / mobile browsers
    getRedirectResult(auth)
      .then((cred) => {
        if (cred?.user && cred.user.emailVerified) {
          pushToast({
            title: `Welcome, ${cred.user.displayName || 'Member'}`,
            detail: 'Signed in to your private K Labs Tracker workspace.',
            tone: 'success',
          });
        }
      })
      .catch((err) => {
        const code = (err as { code?: string })?.code;
        if (code && code !== 'auth/no-current-user') {
          pushToast({ title: 'Could not complete sign-in', detail: normalizeAuthError(err), tone: 'error' });
        }
      });

    return () => {
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
      unsubscribe();
    };
  }, [loadAuthenticatedUserData, loadGuestState, pushToast]);

  const signInWithGoogle = useCallback(async () => {
    // Inside Android WebView APKs, popup windows often fail; try redirect flow cleanly
    if (isEmbeddedAndroidWebView()) {
      try {
        await signInWithRedirect(auth, googleProvider);
      } catch (err) {
        pushToast({ title: 'Use Email/Password in APK WebView', detail: normalizeAuthError(err), tone: 'error' });
      }
      return;
    }

    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!cred.user.emailVerified) {
        await signOut(auth);
        pushToast({
          title: 'Account not verified',
          detail: 'Use a verified Google account to access private cloud storage.',
          tone: 'error',
        });
        return;
      }
      pushToast({
        title: `Welcome, ${cred.user.displayName || 'Member'}`,
        detail: 'Signed in to your private KAROMO LABS workspace.',
        tone: 'success',
      });
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirErr) {
          pushToast({ title: 'Could not sign in', detail: normalizeAuthError(redirErr), tone: 'error' });
          return;
        }
      }
      pushToast({ title: 'Could not sign in', detail: normalizeAuthError(err), tone: 'error' });
    }
  }, [pushToast]);

  const registerWithEmailPassword = useCallback(
    async (input: { displayName: string; email: string; phone?: string; password: string }): Promise<{ ok: boolean; message: string; code?: string }> => {
      const cleanEmail = input.email.trim().toLowerCase();
      const cleanName = input.displayName.trim().slice(0, 100);
      if (!cleanEmail.includes('@')) {
        return { ok: false, message: 'Enter a valid email address to register your cloud account.' };
      }
      if (input.password.length < 8 || !/[A-Za-z]/.test(input.password) || !/\d/.test(input.password)) {
        return { ok: false, message: 'Password must be at least 8 characters with at least one letter and one number.' };
      }
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, input.password);
        if (cleanName) {
          await updateFirebaseProfile(cred.user, { displayName: cleanName });
        }
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // non-fatal if rate-limited
        }
        if (input.phone?.trim()) {
          try {
            localStorage.setItem(`karomo_labs_pending_phone_${cred.user.uid}`, input.phone.trim().slice(0, 40));
          } catch {
            // ignore
          }
        }
        await signOut(auth);
        pushToast({
          title: 'Verification email sent',
          detail: 'Confirm your email from your inbox, then sign in to unlock private cloud sync.',
          tone: 'success',
        });
        return {
          ok: true,
          message: `Account created for ${cleanEmail}. We sent a verification link — confirm it, then sign in to access cloud sync.`,
        };
      } catch (err) {
        return {
          ok: false,
          message: normalizeAuthError(err),
          code: (err as { code?: string })?.code,
        };
      }
    },
    [pushToast]
  );

  const loginWithEmailPassword = useCallback(
    async (
      emailOrPhone: string,
      password: string
    ): Promise<{ ok: boolean; message: string; code?: string }> => {
      const clean = emailOrPhone.trim();
      if (!clean.includes('@')) {
        return {
          ok: false,
          message: 'Direct phone-with-password login requires SMS setup. Please sign in using your registered email address or Google Sign-In.',
        };
      }
      try {
        const cred = await signInWithEmailAndPassword(auth, clean.toLowerCase(), password);
        if (!cred.user.emailVerified) {
          try {
            await sendEmailVerification(cred.user);
          } catch {
            // ignore
          }
          await signOut(auth);
          return {
            ok: false,
            code: 'auth/email-not-verified',
            message: 'Please verify your email address first. A verification link has been sent to your inbox.',
          };
        }
        pushToast({
          title: `Welcome back, ${cred.user.displayName || 'Member'}`,
          detail: 'Signed in to your private KAROMO LABS workspace.',
          tone: 'success',
        });
        return { ok: true, message: 'Signed in successfully.' };
      } catch (err) {
        return {
          ok: false,
          message: normalizeAuthError(err),
          code: (err as { code?: string })?.code,
        };
      }
    },
    [pushToast]
  );

  const resendVerificationEmail = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; message: string }> => {
      const clean = email.trim().toLowerCase();
      if (!clean.includes('@') || !password) {
        return { ok: false, message: 'Enter your registered email and password first so we can resend the link.' };
      }
      try {
        const cred = await signInWithEmailAndPassword(auth, clean, password);
        if (cred.user.emailVerified) {
          return { ok: true, message: 'Your email is already verified! You are now signed in.' };
        }
        await sendEmailVerification(cred.user);
        await signOut(auth);
        return { ok: true, message: `Fresh verification email sent to ${clean}. Check your inbox and spam folder.` };
      } catch (err) {
        return { ok: false, message: normalizeAuthError(err) };
      }
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<{ ok: boolean; message: string }> => {
    const clean = email.trim().toLowerCase();
    if (!clean.includes('@')) {
      return { ok: false, message: 'Enter your registered email address first.' };
    }
    try {
      await sendPasswordResetEmail(auth, clean);
      return { ok: true, message: `Password reset link sent to ${clean}.` };
    } catch (err) {
      return { ok: false, message: normalizeAuthError(err) };
    }
  }, []);

  const changeUserPassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<{ ok: boolean; message: string }> => {
      if (!firebaseUser || !firebaseUser.email) {
        return { ok: false, message: 'Sign in with an Email/Password account to change your password.' };
      }
      if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
        return { ok: false, message: 'New password must be 8+ characters and include a letter and a number.' };
      }
      try {
        const cred = EmailAuthProvider.credential(firebaseUser.email, currentPassword);
        await reauthenticateWithCredential(firebaseUser, cred);
        await updatePassword(firebaseUser, newPassword);
        await appendAudit('PASSWORD_CHANGED', 'UserProfile', firebaseUser.uid, 'Updated account password.');
        pushToast({ title: 'Password updated', detail: 'Your account password has been changed.', tone: 'success' });
        return { ok: true, message: 'Password updated successfully.' };
      } catch (err) {
        return { ok: false, message: normalizeAuthError(err) };
      }
    },
    [firebaseUser, appendAudit, pushToast]
  );

  const deleteUserAccount = useCallback(
    async (currentPassword?: string): Promise<{ ok: boolean; message: string }> => {
      if (authMode === 'guest') {
        localStorage.removeItem(GUEST_STORAGE_KEY);
        localStorage.removeItem(`${AVATAR_KEY_PREFIX}${GUEST_USER_ID}`);
        localStorage.removeItem(`${CATS_KEY_PREFIX}${GUEST_USER_ID}`);
        loadGuestState();
        return { ok: true, message: 'Guest profile and local records were cleared.' };
      }
      if (!firebaseUser) return { ok: false, message: 'Not signed in.' };
      try {
        const isPasswordProvider = firebaseUser.providerData.some((p) => p.providerId === 'password');
        if (isPasswordProvider && firebaseUser.email) {
          if (!currentPassword) {
            return { ok: false, message: 'Enter your current password to confirm account deletion.' };
          }
          const cred = EmailAuthProvider.credential(firebaseUser.email, currentPassword);
          await reauthenticateWithCredential(firebaseUser, cred);
        }
        await deleteUser(firebaseUser);
        loadGuestState();
        pushToast({ title: 'Account deleted', detail: 'Your Firebase login has been removed.', tone: 'info' });
        return { ok: true, message: 'Account deleted.' };
      } catch (err) {
        return { ok: false, message: normalizeAuthError(err) };
      }
    },
    [authMode, firebaseUser, loadGuestState, pushToast]
  );

  const signOutUser = useCallback(async () => {
    if (authMode === 'authenticated') {
      await signOut(auth);
    }
    loadGuestState();
    pushToast({
      title: 'Signed out',
      detail: 'Returned to isolated guest preview mode.',
      tone: 'info',
    });
  }, [authMode, loadGuestState, pushToast]);

  const reportingCurrency: CurrencyCode = profile?.reportingCurrency || 'KES';

  const convert = useCallback(
    (amount: number, from: CurrencyCode, to: CurrencyCode = reportingCurrency) =>
      convertAmount(amount, from, to, exchangeRates),
    [reportingCurrency, exchangeRates]
  );

  // CRUD implementations
  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!profile) return;
      const safePatch = sanitizeForFirestore({
        displayName: patch.displayName?.slice(0, 100),
        phone: patch.phone?.slice(0, 40),
        location: patch.location?.slice(0, 100),
        occupation: patch.occupation?.slice(0, 80),
        bio: patch.bio?.slice(0, 280),
        memberSince: patch.memberSince?.slice(0, 32),
        reportingCurrency: patch.reportingCurrency,
        language: patch.language?.slice(0, 32),
        pinHash: patch.pinHash !== undefined ? patch.pinHash.slice(0, 128) : undefined,
        survivalMode: patch.survivalMode,
        biometricEnabled: patch.biometricEnabled,
        notificationsEnabled: patch.notificationsEnabled,
        goalAlertsEnabled: patch.goalAlertsEnabled,
        quietModeEnabled: patch.quietModeEnabled,
        twoFactorEnabled: patch.twoFactorEnabled,
      });

      const merged = { ...profile, ...safePatch } as UserProfile;
      if (authMode === 'guest') {
        setProfile(merged);
        pushToast({ title: 'Profile updated', detail: 'Changes saved in guest session.', tone: 'success' });
        return;
      }
      if (!firebaseUser) return;
      const path = `users/${firebaseUser.uid}`;
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          ...safePatch,
          updatedAt: serverTimestamp(),
        });
        setProfile(merged);
        await appendAudit('PROFILE_UPDATED', 'UserProfile', firebaseUser.uid, 'Updated profile or reporting preferences.');
        pushToast({ title: 'Profile saved', detail: 'Your private preferences are updated.', tone: 'success' });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [profile, authMode, firebaseUser, appendAudit, pushToast]
  );

  const toggleSurvivalMode = useCallback(async () => {
    if (!profile) return;
    const next = !profile.survivalMode;
    await updateProfile({ survivalMode: next });
    pushToast({
      title: next ? 'Survival Mode enabled' : 'Survival Mode turned off',
      detail: next
        ? 'Dashboard highlights essential bills and daily money left.'
        : 'Standard wealth dashboard view restored.',
      tone: next ? 'warning' : 'info',
    });
  }, [profile, updateProfile, pushToast]);

  const seedStarterFundsForUser = useCallback(async () => {
    if (authMode !== 'authenticated' || !firebaseUser) return;
    if (funds.length > 0) return;
    const templates = createStarterFundTemplates(firebaseUser.uid);
    const batch = writeBatch(db);
    templates.forEach((f) => {
      const ref = doc(db, 'users', firebaseUser.uid, 'funds', f.id);
      batch.set(ref, {
        ...sanitizeForFirestore(f as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    try {
      await batch.commit();
      setFunds(templates);
      await appendAudit('STARTER_FUNDS_CREATED', 'Fund', 'batch', 'Created the 5 starter fund categories at zero balance.');
      pushToast({
        title: '5 Starter Funds Ready',
        detail: 'All balances start at 0 so every figure reflects your real entries.',
        tone: 'success',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}/funds`);
    }
  }, [authMode, firebaseUser, funds.length, appendAudit, pushToast]);

  const createFund = useCallback(
    async (input: Omit<Fund, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      const id = generateSafeId('fund');
      const userId = authMode === 'guest' ? GUEST_USER_ID : firebaseUser?.uid;
      if (!userId) return;
      const newFund: Fund = {
        ...input,
        id,
        userId,
        name: input.name.trim().slice(0, 80),
        description: (input.description || '').trim().slice(0, 240),
        balance: Math.max(0, Number(input.balance) || 0),
        targetAmount: Math.max(0, Number(input.targetAmount) || 0),
        allocations: (input.allocations || []).slice(0, 12),
      };
      if (authMode === 'guest') {
        setFunds((prev) => [...prev, newFund]);
        await appendAudit('FUND_CREATED', 'Fund', id, `Created fund "${newFund.name}".`);
        pushToast({ title: 'Fund created', detail: `${newFund.name} is ready.`, tone: 'success' });
        return;
      }
      const path = `users/${userId}/funds/${id}`;
      try {
        await setDoc(doc(db, 'users', userId, 'funds', id), {
          ...sanitizeForFirestore(newFund as unknown as Record<string, unknown>),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setFunds((prev) => [...prev, newFund]);
        await appendAudit('FUND_CREATED', 'Fund', id, `Created fund "${newFund.name}".`);
        pushToast({ title: 'Fund created', detail: `${newFund.name} saved to your account.`, tone: 'success' });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [authMode, firebaseUser, appendAudit, pushToast]
  );

  const updateFund = useCallback(
    async (fundId: string, patch: Partial<Fund>) => {
      const existingFund = funds.find((f) => f.id === fundId);
      if (!existingFund) return;
      const safePatch = sanitizeForFirestore({
        name: patch.name !== undefined ? patch.name.trim().slice(0, 80) : undefined,
        description: patch.description !== undefined ? patch.description.trim().slice(0, 240) : undefined,
        currency: patch.currency,
        balance: patch.balance !== undefined ? Math.max(0, Number(patch.balance)) : undefined,
        targetAmount: patch.targetAmount !== undefined ? Math.max(0, Number(patch.targetAmount)) : undefined,
        lockType: patch.lockType as LockType | undefined,
        maturityDate: patch.maturityDate,
        archived: patch.archived,
        allocations: patch.allocations ? patch.allocations.slice(0, 12) : undefined,
      });
      const updated = { ...existingFund, ...safePatch } as Fund;

      if (authMode === 'guest') {
        setFunds((prev) => prev.map((f) => (f.id === fundId ? updated : f)));
        await appendAudit('FUND_UPDATED', 'Fund', fundId, `Updated fund "${updated.name}".`);
        pushToast({ title: 'Fund updated', detail: `${updated.name} changes saved.`, tone: 'success' });
        return;
      }
      if (!firebaseUser) return;
      const path = `users/${firebaseUser.uid}/funds/${fundId}`;
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid, 'funds', fundId), {
          ...safePatch,
          updatedAt: serverTimestamp(),
        });
        setFunds((prev) => prev.map((f) => (f.id === fundId ? updated : f)));
        await appendAudit('FUND_UPDATED', 'Fund', fundId, `Updated fund "${updated.name}".`);
        pushToast({ title: 'Fund updated', detail: `${updated.name} changes saved.`, tone: 'success' });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [funds, authMode, firebaseUser, appendAudit, pushToast]
  );

  const deleteFund = useCallback(
    async (fundId: string) => {
      const existingFund = funds.find((f) => f.id === fundId);
      if (!existingFund) return;
      if (authMode === 'guest') {
        setFunds((prev) => prev.filter((f) => f.id !== fundId));
        await appendAudit('FUND_DELETED', 'Fund', fundId, `Removed fund "${existingFund.name}".`);
        pushToast({ title: 'Fund removed', detail: `${existingFund.name} was deleted.`, tone: 'info' });
        return;
      }
      if (!firebaseUser) return;
      const path = `users/${firebaseUser.uid}/funds/${fundId}`;
      try {
        await deleteDoc(doc(db, 'users', firebaseUser.uid, 'funds', fundId));
        setFunds((prev) => prev.filter((f) => f.id !== fundId));
        await appendAudit('FUND_DELETED', 'Fund', fundId, `Removed fund "${existingFund.name}".`);
        pushToast({ title: 'Fund removed', detail: `${existingFund.name} was deleted.`, tone: 'info' });
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [funds, authMode, firebaseUser, appendAudit, pushToast]
  );

  const verifyLockOverridePin = useCallback(
    async (pin: string) => {
      if (!profile?.pinHash) return pin.trim().length >= 4;
      const hashed = await sha256Hex(pin.trim());
      return hashed === profile.pinHash;
    },
    [profile?.pinHash]
  );

  const addTransaction = useCallback(
    async (input: {
      type: Transaction['type'];
      amount: number;
      currency: CurrencyCode;
      category: string;
      title: string;
      note?: string;
      date: string;
      time?: string;
      paymentMethod?: PaymentMethod;
      fundId?: string;
      targetFundId?: string;
      allocationName?: string;
      goalId?: string;
      recurring?: boolean;
      recurrenceRule?: Transaction['recurrenceRule'];
      status?: Transaction['status'];
      receiptRef?: string;
      idempotencyKey?: string;
      overrideProtectedLock?: boolean;
    }): Promise<{ ok: boolean; error?: string }> => {
      const amount = Number(input.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        return { ok: false, error: 'Please enter an amount greater than zero.' };
      }

      const cleanTitle = input.title.trim() || input.category.trim();
      const idempotencyKey = (
        input.idempotencyKey ||
        `${input.type}_${input.date}_${input.time || ''}_${amount}_${cleanTitle.toLowerCase()}_${Math.random().toString(36).slice(2, 8)}`
      ).slice(0, 128);
      if (recentKeysRef.current.has(idempotencyKey) || transactions.some((t) => t.idempotencyKey === idempotencyKey)) {
        return { ok: false, error: 'This transaction appears to have already been recorded.' };
      }

      // Enforce Savings Lock protection on withdrawals or outgoing transfers
      if ((input.type === 'expense' || input.type === 'transfer') && input.fundId) {
        const srcFund = funds.find((f) => f.id === input.fundId);
        if (srcFund && srcFund.lockType !== 'none' && srcFund.maturityDate) {
          const todayIso = new Date().toISOString().slice(0, 10);
          if (srcFund.maturityDate > todayIso) {
            if (srcFund.lockType === 'strict') {
              return {
                ok: false,
                error: `${srcFund.name} is under a Strict Lock until ${srcFund.maturityDate}. Funds cannot be withdrawn before maturity.`,
              };
            }
            if (srcFund.lockType === 'protected' && !input.overrideProtectedLock) {
              return {
                ok: false,
                error: `${srcFund.name} is under a Protected Lock until ${srcFund.maturityDate}. Please confirm early withdrawal first.`,
              };
            }
          }
        }
        if (srcFund) {
          const neededInFund = convertAmount(amount, input.currency, srcFund.currency, exchangeRates).convertedAmount;
          if (neededInFund > srcFund.balance) {
            return {
              ok: false,
              error: `Not enough balance in ${srcFund.name}. Available: ${srcFund.currency} ${srcFund.balance.toLocaleString()}.`,
            };
          }
        }
      }

      if (input.type === 'transfer' && (!input.fundId || !input.targetFundId || input.fundId === input.targetFundId)) {
        return { ok: false, error: 'Choose two different funds for an internal transfer.' };
      }

      const conv = convertAmount(amount, input.currency, reportingCurrency, exchangeRates);
      const id = generateSafeId('tx');
      const userId = authMode === 'guest' ? GUEST_USER_ID : firebaseUser?.uid;
      if (!userId) return { ok: false, error: 'Not signed in.' };

      const nowTime = new Date().toTimeString().slice(0, 5);
      const newTx: Transaction = {
        id,
        userId,
        type: input.type,
        amount,
        currency: input.currency,
        baseAmount: Math.max(0.01, conv.convertedAmount),
        baseCurrency: reportingCurrency,
        exchangeRateUsed: conv.rate,
        rateSource: conv.source.slice(0, 80),
        category: input.category.trim().slice(0, 64),
        title: cleanTitle.slice(0, 120),
        note: (input.note || '').trim().slice(0, 400),
        date: input.date.slice(0, 32),
        time: (input.time || nowTime).slice(0, 16),
        paymentMethod: input.paymentMethod || 'cash',
        fundId: input.fundId || '',
        targetFundId: input.targetFundId || '',
        allocationName: (input.allocationName || '').slice(0, 80),
        goalId: input.goalId || '',
        recurring: Boolean(input.recurring),
        recurrenceRule: input.recurrenceRule || 'none',
        status: input.status || 'completed',
        receiptRef: (input.receiptRef || '').slice(0, 180),
        idempotencyKey,
      };

      recentKeysRef.current.add(idempotencyKey);

      const applyFundAdjustments = async () => {
        if ((input.type === 'income' || input.type === 'investment' || input.type === 'savings') && input.fundId) {
          const f = funds.find((x) => x.id === input.fundId);
          if (f) {
            const delta = convertAmount(amount, input.currency, f.currency, exchangeRates).convertedAmount;
            const nextAlloc = f.allocations.map((a) =>
              a.name === input.allocationName ? { ...a, amount: a.amount + delta } : a
            );
            await updateFund(f.id, { balance: Number((f.balance + delta).toFixed(2)), allocations: nextAlloc });
          }
        } else if (input.type === 'expense' && input.fundId) {
          const f = funds.find((x) => x.id === input.fundId);
          if (f) {
            const delta = convertAmount(amount, input.currency, f.currency, exchangeRates).convertedAmount;
            await updateFund(f.id, { balance: Math.max(0, Number((f.balance - delta).toFixed(2))) });
          }
        } else if (input.type === 'transfer' && input.fundId && input.targetFundId) {
          const src = funds.find((x) => x.id === input.fundId);
          const dst = funds.find((x) => x.id === input.targetFundId);
          if (src && dst) {
            const outAmt = convertAmount(amount, input.currency, src.currency, exchangeRates).convertedAmount;
            const inAmt = convertAmount(amount, input.currency, dst.currency, exchangeRates).convertedAmount;
            await updateFund(src.id, { balance: Math.max(0, Number((src.balance - outAmt).toFixed(2))) });
            await updateFund(dst.id, { balance: Number((dst.balance + inAmt).toFixed(2)) });
          }
        }
      };

      if (authMode === 'guest') {
        setTransactions((prev) => sortTransactionsDesc([newTx, ...prev]));
        await applyFundAdjustments();
        if (input.overrideProtectedLock) {
          await appendAudit('LOCK_OVERRIDE', 'Fund', input.fundId || 'unknown', `Authorized early withdrawal of ${input.currency} ${amount} from Protected Lock fund.`);
        }
        await appendAudit('TX_CREATED', 'Transaction', id, `Recorded ${input.type}: ${newTx.title} (${input.currency} ${amount}).`);
        pushToast({
          title: `${input.type === 'transfer' ? 'Transfer complete' : 'Transaction saved'}`,
          detail: `${newTx.title} · ${input.currency} ${amount.toLocaleString()}`,
          tone: 'success',
        });
        return { ok: true };
      }

      const path = `users/${userId}/transactions/${id}`;
      try {
        await setDoc(doc(db, 'users', userId, 'transactions', id), {
          ...sanitizeForFirestore(newTx as unknown as Record<string, unknown>),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setTransactions((prev) => sortTransactionsDesc([newTx, ...prev]));
        await applyFundAdjustments();
        if (input.overrideProtectedLock) {
          await appendAudit('LOCK_OVERRIDE', 'Fund', input.fundId || 'unknown', `Authorized early withdrawal of ${input.currency} ${amount} from Protected Lock fund.`);
        }
        await appendAudit('TX_CREATED', 'Transaction', id, `Recorded ${input.type}: ${newTx.title} (${input.currency} ${amount}).`);
        pushToast({
          title: `${input.type === 'transfer' ? 'Transfer complete' : 'Transaction saved'}`,
          detail: `${newTx.title} · ${input.currency} ${amount.toLocaleString()}`,
          tone: 'success',
        });
        return { ok: true };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [authMode, firebaseUser, reportingCurrency, exchangeRates, funds, transactions, updateFund, appendAudit, pushToast]
  );

  const updateTransaction = useCallback(
    async (txId: string, patch: Partial<Transaction>) => {
      const existing = transactions.find((t) => t.id === txId);
      if (!existing) return;
      const nextCurrency = patch.currency || existing.currency;
      const nextAmount = patch.amount !== undefined ? Number(patch.amount) : existing.amount;
      if (!Number.isFinite(nextAmount) || nextAmount <= 0) return;
      const conv = convertAmount(nextAmount, nextCurrency, reportingCurrency, exchangeRates);
      const safePatch = sanitizeForFirestore({
        title: patch.title !== undefined ? patch.title.trim().slice(0, 120) : undefined,
        category: patch.category !== undefined ? patch.category.trim().slice(0, 64) : undefined,
        note: patch.note !== undefined ? patch.note.trim().slice(0, 400) : undefined,
        date: patch.date,
        time: patch.time !== undefined ? patch.time.slice(0, 16) : undefined,
        paymentMethod: patch.paymentMethod,
        amount: nextAmount,
        currency: nextCurrency,
        baseAmount: Math.max(0.01, conv.convertedAmount),
        baseCurrency: reportingCurrency,
        exchangeRateUsed: conv.rate,
        rateSource: conv.source.slice(0, 80),
        status: patch.status,
      });
      const updated = { ...existing, ...safePatch } as Transaction;

      if (authMode === 'guest') {
        setTransactions((prev) => sortTransactionsDesc(prev.map((t) => (t.id === txId ? updated : t))));
        await appendAudit('TX_UPDATED', 'Transaction', txId, `Edited "${updated.title}".`);
        pushToast({ title: 'Transaction updated', detail: `${updated.title} saved.`, tone: 'success' });
        return;
      }
      if (!firebaseUser) return;
      const path = `users/${firebaseUser.uid}/transactions/${txId}`;
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid, 'transactions', txId), {
          ...safePatch,
          updatedAt: serverTimestamp(),
        });
        setTransactions((prev) => sortTransactionsDesc(prev.map((t) => (t.id === txId ? updated : t))));
        await appendAudit('TX_UPDATED', 'Transaction', txId, `Edited "${updated.title}".`);
        pushToast({ title: 'Transaction updated', detail: `${updated.title} saved.`, tone: 'success' });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [transactions, reportingCurrency, exchangeRates, authMode, firebaseUser, appendAudit, pushToast]
  );

  const deleteTransaction = useCallback(
    async (txId: string) => {
      const existing = transactions.find((t) => t.id === txId);
      if (!existing) return;
      if (authMode === 'guest') {
        setTransactions((prev) => prev.filter((t) => t.id !== txId));
        await appendAudit('TX_DELETED', 'Transaction', txId, `Deleted ${existing.type} "${existing.title}" (${existing.currency} ${existing.amount}).`);
        pushToast({ title: 'Transaction removed', detail: 'Audit record saved for transparency.', tone: 'info' });
        return;
      }
      if (!firebaseUser) return;
      const path = `users/${firebaseUser.uid}/transactions/${txId}`;
      try {
        await deleteDoc(doc(db, 'users', firebaseUser.uid, 'transactions', txId));
        setTransactions((prev) => prev.filter((t) => t.id !== txId));
        await appendAudit('TX_DELETED', 'Transaction', txId, `Deleted ${existing.type} "${existing.title}" (${existing.currency} ${existing.amount}).`);
        pushToast({ title: 'Transaction removed', detail: 'Audit record saved for transparency.', tone: 'info' });
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [transactions, authMode, firebaseUser, appendAudit, pushToast]
  );

  // Investment Tracker CRUD
  const upsertInvestment = useCallback(
    async (input: Omit<InvestmentItem, 'userId' | 'createdAt' | 'updatedAt'>) => {
      const userId = authMode === 'guest' ? GUEST_USER_ID : firebaseUser?.uid;
      if (!userId) return;
      const existing = investments.find((x) => x.id === input.id);
      const item: InvestmentItem = {
        ...input,
        userId,
        name: input.name.trim().slice(0, 100),
        amountInvested: Math.max(0.01, Number(input.amountInvested) || 0),
        expectedProfit: Number(input.expectedProfit) || 0,
        currentValue: Math.max(0, Number(input.currentValue) || 0),
        note: (input.note || '').trim().slice(0, 320),
      };
      if (authMode === 'guest') {
        setInvestments((prev) =>
          (existing ? prev.map((x) => (x.id === item.id ? item : x)) : [item, ...prev]).sort((a, b) =>
            b.dateInvested.localeCompare(a.dateInvested)
          )
        );
        await appendAudit(existing ? 'INV_UPDATED' : 'INV_CREATED', 'Investment', item.id, `${existing ? 'Updated' : 'Added'} investment "${item.name}".`);
        pushToast({ title: existing ? 'Investment updated' : 'Investment added', detail: item.name, tone: 'success' });
        return;
      }
      const path = `users/${userId}/investments/${item.id}`;
      try {
        if (existing) {
          await updateDoc(doc(db, 'users', userId, 'investments', item.id), {
            name: item.name,
            amountInvested: item.amountInvested,
            currency: item.currency,
            dateInvested: item.dateInvested,
            expectedProfit: item.expectedProfit,
            currentValue: item.currentValue,
            status: item.status,
            note: item.note || '',
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', userId, 'investments', item.id), {
            ...sanitizeForFirestore(item as unknown as Record<string, unknown>),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setInvestments((prev) =>
          (existing ? prev.map((x) => (x.id === item.id ? item : x)) : [item, ...prev]).sort((a, b) =>
            b.dateInvested.localeCompare(a.dateInvested)
          )
        );
        await appendAudit(existing ? 'INV_UPDATED' : 'INV_CREATED', 'Investment', item.id, `${existing ? 'Updated' : 'Added'} investment "${item.name}".`);
        pushToast({ title: existing ? 'Investment updated' : 'Investment added', detail: item.name, tone: 'success' });
      } catch (err) {
        handleFirestoreError(err, existing ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [authMode, firebaseUser, investments, appendAudit, pushToast]
  );

  const completeInvestment = useCallback(
    async (invId: string, finalValue: number) => {
      const existing = investments.find((x) => x.id === invId);
      if (!existing) return;
      await upsertInvestment({
        ...existing,
        currentValue: Math.max(0, Number(finalValue) || 0),
        status: 'completed',
      });
    },
    [investments, upsertInvestment]
  );

  const deleteInvestment = useCallback(
    async (invId: string) => {
      const existing = investments.find((x) => x.id === invId);
      if (!existing) return;
      if (authMode === 'guest') {
        setInvestments((prev) => prev.filter((x) => x.id !== invId));
        await appendAudit('INV_DELETED', 'Investment', invId, `Removed investment "${existing.name}".`);
        pushToast({ title: 'Investment removed', detail: existing.name, tone: 'info' });
        return;
      }
      if (!firebaseUser) return;
      try {
        await deleteDoc(doc(db, 'users', firebaseUser.uid, 'investments', invId));
        setInvestments((prev) => prev.filter((x) => x.id !== invId));
        await appendAudit('INV_DELETED', 'Investment', invId, `Removed investment "${existing.name}".`);
        pushToast({ title: 'Investment removed', detail: existing.name, tone: 'info' });
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${firebaseUser.uid}/investments/${invId}`);
      }
    },
    [investments, authMode, firebaseUser, appendAudit, pushToast]
  );

  const upsertGoal = useCallback(
    async (input: Omit<FinancialGoal, 'userId' | 'createdAt' | 'updatedAt'>) => {
      const userId = authMode === 'guest' ? GUEST_USER_ID : firebaseUser?.uid;
      if (!userId) return;
      const existing = goals.find((g) => g.id === input.id);
      const goal: FinancialGoal = {
        ...input,
        userId,
        title: input.title.trim().slice(0, 100),
        subtitle: (input.subtitle || '').trim().slice(0, 160),
        locationOrBeneficiary: (input.locationOrBeneficiary || '').trim().slice(0, 120),
        items: (input.items || []).slice(0, 12),
      };
      if (authMode === 'guest') {
        setGoals((prev) => (existing ? prev.map((g) => (g.id === goal.id ? goal : g)) : [...prev, goal]));
        await appendAudit(existing ? 'GOAL_UPDATED' : 'GOAL_CREATED', 'FinancialGoal', goal.id, `${existing ? 'Updated' : 'Created'} goal "${goal.title}".`);
        pushToast({ title: existing ? 'Goal updated' : 'Goal created', detail: goal.title, tone: 'success' });
        return;
      }
      const path = `users/${userId}/goals/${goal.id}`;
      try {
        if (existing) {
          await updateDoc(doc(db, 'users', userId, 'goals', goal.id), {
            title: goal.title,
            subtitle: goal.subtitle,
            locationOrBeneficiary: goal.locationOrBeneficiary,
            currency: goal.currency,
            targetAmount: goal.targetAmount,
            savedAmount: goal.savedAmount,
            spentAmount: goal.spentAmount,
            targetDate: goal.targetDate || '',
            givingPercent: goal.givingPercent ?? 0,
            items: goal.items,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', userId, 'goals', goal.id), {
            ...sanitizeForFirestore(goal as unknown as Record<string, unknown>),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setGoals((prev) => (existing ? prev.map((g) => (g.id === goal.id ? goal : g)) : [...prev, goal]));
        await appendAudit(existing ? 'GOAL_UPDATED' : 'GOAL_CREATED', 'FinancialGoal', goal.id, `${existing ? 'Updated' : 'Created'} goal "${goal.title}".`);
        pushToast({ title: existing ? 'Goal updated' : 'Goal created', detail: goal.title, tone: 'success' });
      } catch (err) {
        handleFirestoreError(err, existing ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [authMode, firebaseUser, goals, appendAudit, pushToast]
  );

  const deleteGoal = useCallback(
    async (goalId: string) => {
      const existing = goals.find((g) => g.id === goalId);
      if (!existing) return;
      if (authMode === 'guest') {
        setGoals((prev) => prev.filter((g) => g.id !== goalId));
        await appendAudit('GOAL_DELETED', 'FinancialGoal', goalId, `Removed goal "${existing.title}".`);
        pushToast({ title: 'Goal removed', detail: existing.title, tone: 'info' });
        return;
      }
      if (!firebaseUser) return;
      try {
        await deleteDoc(doc(db, 'users', firebaseUser.uid, 'goals', goalId));
        setGoals((prev) => prev.filter((g) => g.id !== goalId));
        await appendAudit('GOAL_DELETED', 'FinancialGoal', goalId, `Removed goal "${existing.title}".`);
        pushToast({ title: 'Goal removed', detail: existing.title, tone: 'info' });
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${firebaseUser.uid}/goals/${goalId}`);
      }
    },
    [goals, authMode, firebaseUser, appendAudit, pushToast]
  );

  const contributeToGoal = useCallback(
    async (goalId: string, amount: number, itemId?: string, note?: string) => {
      const goal = goals.find((g) => g.id === goalId);
      if (!goal || amount <= 0) return;
      const nextItems: GoalLineItem[] = goal.items.map((it) => {
        if (it.id === itemId) {
          const nextAlloc = it.allocated + amount;
          return { ...it, allocated: nextAlloc, status: it.spent >= nextAlloc ? 'completed' : 'in_progress' };
        }
        return it;
      });
      await upsertGoal({
        ...goal,
        savedAmount: Number((goal.savedAmount + amount).toFixed(2)),
        items: nextItems,
      });
      if (note) {
        await appendAudit('GOAL_CONTRIBUTION', 'FinancialGoal', goalId, `Added ${goal.currency} ${amount} to ${goal.title}. Note: ${note}`);
      }
    },
    [goals, upsertGoal, appendAudit]
  );

  const spendFromGoal = useCallback(
    async (goalId: string, amount: number, itemId?: string, note?: string) => {
      const goal = goals.find((g) => g.id === goalId);
      if (!goal || amount <= 0) return;
      const nextItems: GoalLineItem[] = goal.items.map((it) => {
        if (it.id === itemId) {
          const nextSpent = it.spent + amount;
          return { ...it, spent: nextSpent, status: nextSpent >= it.allocated && it.allocated > 0 ? 'completed' : 'in_progress' };
        }
        return it;
      });
      await upsertGoal({
        ...goal,
        spentAmount: Number((goal.spentAmount + amount).toFixed(2)),
        items: nextItems,
      });
      await addTransaction({
        type: 'expense',
        amount,
        currency: goal.currency,
        category:
          goal.module === 'charity'
            ? 'Charity & Giving'
            : goal.module === 'parents'
            ? 'Family Support'
            : goal.module === 'property'
            ? 'Housing'
            : 'Other Expense',
        title: `${goal.title} disbursement`,
        note: note || `Logged under ${goal.title}`,
        date: new Date().toISOString().slice(0, 10),
        goalId: goal.id,
      });
    },
    [goals, upsertGoal, addTransaction]
  );

  const upsertBudget = useCallback(
    async (input: Omit<Budget, 'userId' | 'createdAt' | 'updatedAt'>) => {
      const userId = authMode === 'guest' ? GUEST_USER_ID : firebaseUser?.uid;
      if (!userId) return;
      const existing = budgets.find((b) => b.id === input.id);
      const record: Budget = { ...input, userId };
      if (authMode === 'guest') {
        setBudgets((prev) => (existing ? prev.map((b) => (b.id === record.id ? record : b)) : [...prev, record]));
        pushToast({ title: 'Budget saved', detail: `${record.category} limit updated.`, tone: 'success' });
        return;
      }
      const path = `users/${userId}/budgets/${record.id}`;
      try {
        if (existing) {
          await updateDoc(doc(db, 'users', userId, 'budgets', record.id), {
            monthKey: record.monthKey,
            category: record.category,
            currency: record.currency,
            limitAmount: record.limitAmount,
            alertThresholdPct: record.alertThresholdPct,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', userId, 'budgets', record.id), {
            ...sanitizeForFirestore(record as unknown as Record<string, unknown>),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setBudgets((prev) => (existing ? prev.map((b) => (b.id === record.id ? record : b)) : [...prev, record]));
        pushToast({ title: 'Budget saved', detail: `${record.category} limit updated.`, tone: 'success' });
      } catch (err) {
        handleFirestoreError(err, existing ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [authMode, firebaseUser, budgets, pushToast]
  );

  const deleteBudget = useCallback(
    async (budgetId: string) => {
      if (authMode === 'guest') {
        setBudgets((prev) => prev.filter((b) => b.id !== budgetId));
        return;
      }
      if (!firebaseUser) return;
      try {
        await deleteDoc(doc(db, 'users', firebaseUser.uid, 'budgets', budgetId));
        setBudgets((prev) => prev.filter((b) => b.id !== budgetId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${firebaseUser.uid}/budgets/${budgetId}`);
      }
    },
    [authMode, firebaseUser]
  );

  const upsertExchangeRate = useCallback(
    async (input: Omit<ExchangeRate, 'userId' | 'createdAt' | 'updatedAt'>) => {
      const userId = authMode === 'guest' ? GUEST_USER_ID : firebaseUser?.uid;
      if (!userId) return;
      const existing = exchangeRates.find((r) => r.id === input.id);
      const record: ExchangeRate = { ...input, userId };
      if (authMode === 'guest') {
        setExchangeRates((prev) => (existing ? prev.map((r) => (r.id === record.id ? record : r)) : [...prev, record]));
        await appendAudit('FX_RATE_UPDATED', 'ExchangeRate', record.id, `${record.fromCurrency} to ${record.toCurrency} set to ${record.rate} (${record.source}).`);
        pushToast({ title: 'Exchange rate saved', detail: `1 ${record.fromCurrency} = ${record.rate} ${record.toCurrency}`, tone: 'success' });
        return;
      }
      const path = `users/${userId}/exchangeRates/${record.id}`;
      try {
        if (existing) {
          await updateDoc(doc(db, 'users', userId, 'exchangeRates', record.id), {
            rate: record.rate,
            source: record.source,
            effectiveDate: record.effectiveDate,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'users', userId, 'exchangeRates', record.id), {
            ...sanitizeForFirestore(record as unknown as Record<string, unknown>),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setExchangeRates((prev) => (existing ? prev.map((r) => (r.id === record.id ? record : r)) : [...prev, record]));
        await appendAudit('FX_RATE_UPDATED', 'ExchangeRate', record.id, `${record.fromCurrency} to ${record.toCurrency} set to ${record.rate} (${record.source}).`);
        pushToast({ title: 'Exchange rate saved', detail: `1 ${record.fromCurrency} = ${record.rate} ${record.toCurrency}`, tone: 'success' });
      } catch (err) {
        handleFirestoreError(err, existing ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [authMode, firebaseUser, exchangeRates, appendAudit, pushToast]
  );

  const deleteExchangeRate = useCallback(
    async (rateId: string) => {
      if (authMode === 'guest') {
        setExchangeRates((prev) => prev.filter((r) => r.id !== rateId));
        return;
      }
      if (!firebaseUser) return;
      try {
        await deleteDoc(doc(db, 'users', firebaseUser.uid, 'exchangeRates', rateId));
        setExchangeRates((prev) => prev.filter((r) => r.id !== rateId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${firebaseUser.uid}/exchangeRates/${rateId}`);
      }
    },
    [authMode, firebaseUser]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (authMode === 'guest') {
        setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
        return;
      }
      if (!firebaseUser) return;
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid, 'notifications', id), {
          read: true,
          updatedAt: serverTimestamp(),
        });
        setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}/notifications/${id}`);
      }
    },
    [authMode, firebaseUser]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    if (authMode === 'guest') {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      return;
    }
    if (!firebaseUser) return;
    const batch = writeBatch(db);
    unread.forEach((n) => {
      batch.update(doc(db, 'users', firebaseUser.uid, 'notifications', n.id), {
        read: true,
        updatedAt: serverTimestamp(),
      });
    });
    try {
      await batch.commit();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}/notifications`);
    }
  }, [notifications, authMode, firebaseUser]);

  const recordBackup = useCallback(
    async (label: string, format: 'json' | 'csv', recordCount: number, checksum: string) => {
      const id = generateSafeId('bkp');
      const userId = authMode === 'guest' ? GUEST_USER_ID : firebaseUser?.uid;
      if (!userId) return;
      const entry: BackupRecord = {
        id,
        userId,
        label: label.slice(0, 100),
        recordCount,
        checksum: checksum.slice(0, 128),
        format,
        timestampIso: new Date().toISOString(),
      };
      if (authMode === 'guest') {
        setBackups((prev) => [entry, ...prev]);
        await appendAudit('BACKUP_EXPORTED', 'BackupRecord', id, `Exported ${format.toUpperCase()} backup (${recordCount} records).`);
        return;
      }
      try {
        await setDoc(doc(db, 'users', userId, 'backups', id), {
          id,
          userId,
          label: entry.label,
          recordCount,
          checksum: entry.checksum,
          format,
          createdAt: serverTimestamp(),
        });
        setBackups((prev) => [entry, ...prev]);
        await appendAudit('BACKUP_EXPORTED', 'BackupRecord', id, `Exported ${format.toUpperCase()} backup (${recordCount} records).`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${userId}/backups/${id}`);
      }
    },
    [authMode, firebaseUser, appendAudit]
  );

  const restoreFromJson = useCallback(
    async (raw: string): Promise<{ ok: boolean; message: string }> => {
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.funds) || !Array.isArray(parsed.transactions)) {
          return { ok: false, message: 'Backup file format is invalid. Expected funds and transactions arrays.' };
        }
        const payloadString = JSON.stringify({
          funds: parsed.funds,
          transactions: parsed.transactions,
          goals: parsed.goals || [],
        });
        const actualChecksum = await sha256Hex(payloadString);
        if (parsed.checksum && parsed.checksum !== actualChecksum) {
          return { ok: false, message: 'Checksum mismatch — backup file appears modified or corrupted.' };
        }

        if (authMode === 'guest') {
          setFunds(parsed.funds);
          setTransactions(sortTransactionsDesc(parsed.transactions));
          if (Array.isArray(parsed.investments)) setInvestments(parsed.investments);
          if (Array.isArray(parsed.goals)) setGoals(parsed.goals);
          if (Array.isArray(parsed.budgets)) setBudgets(parsed.budgets);
          await appendAudit('BACKUP_RESTORED', 'BackupRecord', 'guest_restore', `Restored ${parsed.funds.length} funds and ${parsed.transactions.length} transactions.`);
          return {
            ok: true,
            message: `Restored ${parsed.funds.length} funds, ${parsed.transactions.length} transactions${Array.isArray(parsed.investments) ? `, and ${parsed.investments.length} investments` : ''} into guest session.`,
          };
        }
        return {
          ok: false,
          message: 'Verified checksum! Cloud restoration runs item-by-item—switch to Guest mode to preview restores or use Transfer Guest Data after signing in.',
        };
      } catch {
        return { ok: false, message: 'Could not read JSON backup file.' };
      }
    },
    [authMode, appendAudit]
  );

  const transferGuestDataToAccount = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    if (authMode !== 'authenticated' || !firebaseUser) {
      return { ok: false, message: 'Sign in with a verified account first to import guest data.' };
    }
    try {
      const saved = localStorage.getItem(GUEST_STORAGE_KEY);
      if (!saved) {
        return { ok: false, message: 'No saved guest sandbox records found on this device.' };
      }
      const parsed = JSON.parse(saved);
      const uid = firebaseUser.uid;
      const existingFundIds = new Set(funds.map((f) => f.id));
      const existingTxKeys = new Set(transactions.map((t) => t.idempotencyKey));
      const existingInvIds = new Set(investments.map((i) => i.id));
      const existingGoalIds = new Set(goals.map((g) => g.id));
      const existingBudgetIds = new Set(budgets.map((b) => b.id));

      const batch = writeBatch(db);
      let transferred = 0;

      for (const f of (parsed.funds || []) as Fund[]) {
        if (existingFundIds.has(f.id)) continue;
        batch.set(doc(db, 'users', uid, 'funds', f.id), {
          ...sanitizeForFirestore({ ...f, userId: uid } as unknown as Record<string, unknown>),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        transferred++;
      }
      for (const tx of (parsed.transactions || []) as Transaction[]) {
        if (existingTxKeys.has(tx.idempotencyKey)) continue;
        batch.set(doc(db, 'users', uid, 'transactions', tx.id), {
          ...sanitizeForFirestore({ ...tx, userId: uid } as unknown as Record<string, unknown>),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        transferred++;
      }
      for (const inv of (parsed.investments || []) as InvestmentItem[]) {
        if (existingInvIds.has(inv.id)) continue;
        batch.set(doc(db, 'users', uid, 'investments', inv.id), {
          ...sanitizeForFirestore({ ...inv, userId: uid } as unknown as Record<string, unknown>),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        transferred++;
      }
      for (const g of (parsed.goals || []) as FinancialGoal[]) {
        if (existingGoalIds.has(g.id)) continue;
        batch.set(doc(db, 'users', uid, 'goals', g.id), {
          ...sanitizeForFirestore({ ...g, userId: uid } as unknown as Record<string, unknown>),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        transferred++;
      }
      for (const b of (parsed.budgets || []) as Budget[]) {
        if (existingBudgetIds.has(b.id)) continue;
        batch.set(doc(db, 'users', uid, 'budgets', b.id), {
          ...sanitizeForFirestore({ ...b, userId: uid } as unknown as Record<string, unknown>),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        transferred++;
      }

      if (transferred === 0) {
        return { ok: true, message: 'All guest records are already present in your account (no duplicates added).' };
      }

      await batch.commit();
      await appendAudit('GUEST_DATA_IMPORTED', 'UserProfile', uid, `Transferred ${transferred} non-duplicate records from guest sandbox.`);
      await loadAuthenticatedUserData(firebaseUser);
      pushToast({
        title: 'Guest data transferred',
        detail: `${transferred} new records imported without duplicates.`,
        tone: 'success',
      });
      return { ok: true, message: `Imported ${transferred} records without duplicates.` };
    } catch (err) {
      return { ok: false, message: normalizeAuthError(err) };
    }
  }, [authMode, firebaseUser, funds, transactions, investments, goals, budgets, appendAudit, loadAuthenticatedUserData, pushToast]);

  const clearAllData = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    if (authMode === 'guest') {
      setFunds([]);
      setTransactions([]);
      setInvestments([]);
      setGoals([]);
      setBudgets([]);
      setNotifications([]);
      await appendAudit('ALL_DATA_CLEARED', 'Session', GUEST_USER_ID, 'Cleared all financial records in guest session.');
      pushToast({ title: 'All data cleared', detail: 'Guest workspace is now empty.', tone: 'info' });
      return { ok: true, message: 'All guest records cleared.' };
    }
    if (!firebaseUser) return { ok: false, message: 'Not signed in.' };
    const uid = firebaseUser.uid;
    try {
      const batch = writeBatch(db);
      funds.forEach((f) => batch.delete(doc(db, 'users', uid, 'funds', f.id)));
      transactions.forEach((t) => batch.delete(doc(db, 'users', uid, 'transactions', t.id)));
      investments.forEach((i) => batch.delete(doc(db, 'users', uid, 'investments', i.id)));
      goals.forEach((g) => batch.delete(doc(db, 'users', uid, 'goals', g.id)));
      budgets.forEach((b) => batch.delete(doc(db, 'users', uid, 'budgets', b.id)));
      notifications.forEach((n) => batch.delete(doc(db, 'users', uid, 'notifications', n.id)));
      await batch.commit();
      setFunds([]);
      setTransactions([]);
      setInvestments([]);
      setGoals([]);
      setBudgets([]);
      setNotifications([]);
      await appendAudit('ALL_DATA_CLEARED', 'UserProfile', uid, 'Cleared all financial records from cloud account.');
      pushToast({ title: 'All data cleared', detail: 'Your account ledger is now empty.', tone: 'info' });
      return { ok: true, message: 'All financial records cleared.' };
    } catch (err) {
      return { ok: false, message: normalizeAuthError(err) };
    }
  }, [authMode, firebaseUser, funds, transactions, investments, goals, budgets, notifications, appendAudit, pushToast]);

  const filteredTransactions = useMemo(() => {
    const cutoff = getDateCutoff(period);
    if (!cutoff) return transactions;
    return transactions.filter((t) => t.date >= cutoff);
  }, [transactions, period]);

  const metrics = useMemo(() => {
    let totalIncome = 0;
    let totalExpenses = 0;
    let totalSavingsLogged = 0;
    let totalInvestments = 0;

    for (const tx of filteredTransactions) {
      if (tx.status === 'scheduled' || tx.type === 'transfer') continue;
      const converted = convertAmount(tx.amount, tx.currency, reportingCurrency, exchangeRates).convertedAmount;
      if (tx.type === 'income') totalIncome += converted;
      else if (tx.type === 'expense') totalExpenses += converted;
      else if (tx.type === 'savings') totalSavingsLogged += converted;
      else if (tx.type === 'investment') totalInvestments += converted;
    }

    // Current calendar month figures (for dashboard Money Left Today & monthly KPIs)
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    let monthlyIncome = 0;
    let monthlyExpenses = 0;
    let monthlySavings = 0;
    let monthlyInvestments = 0;
    for (const tx of transactions) {
      if (tx.status === 'scheduled' || tx.type === 'transfer' || !tx.date.startsWith(monthKey)) continue;
      const converted = convertAmount(tx.amount, tx.currency, reportingCurrency, exchangeRates).convertedAmount;
      if (tx.type === 'income') monthlyIncome += converted;
      else if (tx.type === 'expense') monthlyExpenses += converted;
      else if (tx.type === 'savings') monthlySavings += converted;
      else if (tx.type === 'investment') monthlyInvestments += converted;
    }

    const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysLeftInMonth = Math.max(1, lastDayOfMonth - now.getDate() + 1);
    const monthlyRemaining = monthlyIncome - monthlyExpenses - monthlySavings - monthlyInvestments;
    const moneyLeftToday = monthlyRemaining / daysLeftInMonth;

    const totalSavingsInFunds = funds
      .filter((f) => !f.archived)
      .reduce((acc, f) => acc + convertAmount(f.balance, f.currency, reportingCurrency, exchangeRates).convertedAmount, 0);

    const availableBalance = totalIncome - totalExpenses - totalSavingsLogged - totalInvestments;
    const savingsRatePct =
      totalIncome > 0 ? Math.max(0, Math.round(((totalIncome - totalExpenses) / totalIncome) * 100)) : 0;

    return {
      totalIncome,
      totalExpenses,
      totalSavingsLogged,
      totalInvestments,
      availableBalance,
      totalSavingsInFunds,
      savingsRatePct,
      monthlyIncome,
      monthlyExpenses,
      monthlySavings,
      monthlyInvestments,
      moneyLeftToday,
      daysLeftInMonth,
    };
  }, [filteredTransactions, transactions, funds, reportingCurrency, exchangeRates]);

  const value: FinanceContextValue = {
    authMode,
    firebaseUser,
    profile,
    avatarDataUrl,
    customCategories,
    funds,
    transactions,
    investments,
    goals,
    budgets,
    exchangeRates,
    notifications,
    auditLogs,
    backups,
    reportingCurrency,
    period,
    hideBalances,
    dataLoading,
    toasts,
    dbOnline,
    setPeriod,
    setHideBalances,
    setAvatar,
    addCustomCategory,
    enterGuestMode,
    signInWithGoogle,
    registerWithEmailPassword,
    loginWithEmailPassword,
    resendVerificationEmail,
    sendPasswordReset,
    changeUserPassword,
    deleteUserAccount,
    signOutUser,
    dismissToast,
    pushToast,
    resetGuestSandbox,
    transferGuestDataToAccount,
    clearAllData,
    toggleSurvivalMode,
    updateProfile,
    seedStarterFundsForUser,
    createFund,
    updateFund,
    deleteFund,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    upsertInvestment,
    completeInvestment,
    deleteInvestment,
    upsertGoal,
    deleteGoal,
    contributeToGoal,
    spendFromGoal,
    upsertBudget,
    deleteBudget,
    upsertExchangeRate,
    deleteExchangeRate,
    markNotificationRead,
    markAllNotificationsRead,
    recordBackup,
    restoreFromJson,
    verifyLockOverridePin,
    filteredTransactions,
    metrics,
    convert,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
}
