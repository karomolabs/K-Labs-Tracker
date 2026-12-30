import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Bell,
  Camera,
  CheckCheck,
  Download,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  LogIn,
  LogOut,
  Palette,
  PlayCircle,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useWealth } from '../context/WealthContext';
import { LEARNING_LEVELS } from '../lib/glossary';
import {
  BASELINE_RATE_DATE,
  BASELINE_RATE_SOURCE,
  CURRENCIES,
  formatShortDate,
  generateSafeId,
  sha256Hex,
} from '../lib/currency';
import type { CurrencyCode, NewsAlertPrefs, ThemeVariant } from '../types/finance';
import { Card, EmptyState, ModalSheet, PageHeading } from '../components/ui/Primitives';
import { ProfileAvatarModal } from '../components/ProfileAvatarModal';
import { UserAvatarCircle } from '../components/AppShell';

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Za-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score++;
  if (score <= 1) return { score, label: 'Weak', color: 'bg-rose-500' };
  if (score === 2) return { score, label: 'Fair', color: 'bg-amber-400' };
  if (score === 3) return { score, label: 'Good', color: 'bg-[#D4A017]' };
  return { score, label: 'Strong', color: 'bg-[#1FA34A]' };
}

export function NotificationsView() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useFinance();
  const { state: wealthState, updateNewsAlertPrefs } = useWealth();
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="ALERTS & UPDATES"
        title="Notifications"
        subtitle={`${unread} unread notification${unread === 1 ? '' : 's'} across your budgets, locks, and account activity.`}
        action={
          unread > 0 && (
            <button
              onClick={markAllNotificationsRead}
              className="min-h-[40px] px-4 rounded-xl border border-white/15 text-xs font-medium text-[#FFF3E6] flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4 text-[#1FA34A]" /> Mark all read
            </button>
          )
        }
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-6 h-6" />}
          title="All caught up"
          description="Budget thresholds, savings lock updates, and transaction reminders will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <Card
              key={n.id}
              accent={n.read ? 'neutral' : n.severity === 'warning' ? 'gold' : 'emerald'}
              className="flex items-start justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#FFF3E6]">{n.title}</p>
                <p className="text-xs text-[#FFF3E6]/70 mt-1 leading-relaxed">{n.message}</p>
                <p className="text-[11px] text-[#FFF3E6]/45 mt-1.5 capitalize">
                  {n.severity} · {n.read ? 'Read' : 'Unread'}
                </p>
              </div>
              {!n.read && (
                <button
                  onClick={() => markNotificationRead(n.id)}
                  className="text-xs text-[#E5BC4F] hover:underline shrink-0 cursor-pointer"
                >
                  Mark read
                </button>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Customisable Market News Notification Preferences */}
      <Card accent="gold" className="space-y-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#FFF3E6]">
            Market News Alert Preferences
          </h2>
          <p className="text-xs text-[#FFF3E6]/60 mt-0.5">
            Choose which market updates matter to you. Automated background push alerts activate only when supported by a configured live data provider.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {(
            [
              ['nseAnnouncements', 'Major NSE announcements'],
              ['corporateActions', 'Important corporate announcements'],
              ['dividends', 'Dividend declarations'],
              ['treasuryAuctions', 'Treasury bill & bond auctions'],
              ['interestRateChanges', 'Central bank interest-rate changes'],
              ['crashesAndRecoveries', 'Significant crashes or recoveries'],
              ['marketOpenClose', 'Market opening & closing updates'],
              ['globalDevelopments', 'Important global developments'],
            ] as [keyof NewsAlertPrefs, string][]
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.08] cursor-pointer"
            >
              <span className="text-xs text-[#FFF3E6]/85">{label}</span>
              <input
                type="checkbox"
                checked={wealthState.newsAlertPrefs[key]}
                onChange={(e) => updateNewsAlertPrefs({ [key]: e.target.checked })}
                className="w-4 h-4 accent-[#1FA34A]"
              />
            </label>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function ProfilesView({ onOpenAppearance }: { onOpenAppearance?: () => void }) {
  const {
    authMode,
    profile,
    avatarDataUrl,
    setAvatar,
    updateProfile,
    signInWithGoogle,
    registerWithEmailPassword,
    loginWithEmailPassword,
    sendPasswordReset,
    transferGuestDataToAccount,
    signOutUser,
    resetGuestSandbox,
  } = useFinance();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [location, setLocation] = useState(profile?.location || '');
  const [occupation, setOccupation] = useState(profile?.occupation || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [memberSince, setMemberSince] = useState(profile?.memberSince || '2025');
  const [avatarOpen, setAvatarOpen] = useState(false);

  // Email/Password Auth panel
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [authMsg, setAuthMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [transferMsg, setTransferMsg] = useState('');

  const pwStrength = useMemo(() => getPasswordStrength(authPassword), [authPassword]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({ displayName, phone, location, occupation, bio, memberSince });
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthMsg(null);
    try {
      if (authTab === 'register') {
        const res = await registerWithEmailPassword({
          displayName: authName,
          email: authEmail,
          phone: authPhone,
          password: authPassword,
        });
        setAuthMsg({ ok: res.ok, text: res.message });
      } else {
        const res = await loginWithEmailPassword(authEmail, authPassword);
        setAuthMsg({ ok: res.ok, text: res.message });
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleTransfer = async () => {
    const res = await transferGuestDataToAccount();
    setTransferMsg(res.message);
  };

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="PROFILE & ACCESS"
        title="Profile and"
        emphasis="Workspace"
        subtitle="Personalise your profile photo and details. Guest sample data is always isolated from private cloud accounts."
      />

      {/* Profile Header Card */}
      <Card accent={authMode === 'authenticated' ? 'emerald' : 'gold'}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <UserAvatarCircle size="lg" onClick={() => setAvatarOpen(true)} />
              <button
                type="button"
                onClick={() => setAvatarOpen(true)}
                aria-label="Change profile photo"
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#D4A017] text-[#050505] flex items-center justify-center border-2 border-[#0C0F0D] cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-semibold text-white truncate">
                {profile?.displayName || 'Guest Explorer'}
              </h2>
              <p className="text-xs text-[#FFF3E6]/65 truncate">
                {profile?.email || 'Local guest session'} ·{' '}
                {authMode === 'guest' ? 'Guest Mode (Local Data)' : 'Verified Private Account'}
              </p>
              <p className="text-[11px] text-[#D4A017]/80 mt-0.5">
                {profile?.occupation ? `${profile.occupation} · ` : ''}Member since {profile?.memberSince || '2025'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {authMode === 'guest' ? (
              <>
                <button
                  onClick={resetGuestSandbox}
                  className="min-h-[42px] px-4 rounded-xl border border-white/15 text-xs text-[#FFF3E6] flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset Sample
                </button>
                <button
                  onClick={signInWithGoogle}
                  className="min-h-[42px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" /> Google Sign-In
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={handleTransfer}
                  className="min-h-[42px] px-4 rounded-xl border border-[#1FA34A]/50 bg-[#0B6B3A]/25 text-xs font-medium text-[#FFF3E6] flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5 text-[#1FA34A]" /> Import Guest Data
                </button>
                <button
                  onClick={signOutUser}
                  className="min-h-[42px] px-4 rounded-xl bg-rose-500/15 border border-rose-400/35 text-xs font-medium text-rose-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </>
            )}
            {onOpenAppearance && (
              <button
                type="button"
                onClick={onOpenAppearance}
                className="min-h-[42px] px-4 rounded-xl border border-[#D4A017]/40 bg-[#D4A017]/10 text-xs font-medium text-[#E5BC4F] flex items-center gap-1.5 cursor-pointer"
              >
                <Palette className="w-4 h-4" /> Appearance &amp; Themes
              </button>
            )}
          </div>
        </div>
        {transferMsg && (
          <p className="mt-3 text-xs text-[#E5BC4F] bg-[#D4A017]/10 border border-[#D4A017]/30 rounded-xl p-3">
            {transferMsg}
          </p>
        )}
      </Card>

      {/* Email / Password Sign-In & Registration (when in guest mode) */}
      {authMode === 'guest' && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#FFF3E6]">
                Cloud Account (Email &amp; Password)
              </h3>
              <p className="text-xs text-[#FFF3E6]/60">
                Sign in or create an account to back up records privately in Firebase Cloud.
              </p>
            </div>
            <div className="inline-flex gap-1 p-1 rounded-lg bg-white/[0.04] border border-white/10">
              <button
                type="button"
                onClick={() => { setAuthTab('login'); setAuthMsg(null); }}
                className={`px-3 py-1.5 rounded-md text-xs cursor-pointer ${
                  authTab === 'login' ? 'bg-[#0B6B3A]/55 text-white' : 'text-[#FFF3E6]/60'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setAuthTab('register'); setAuthMsg(null); }}
                className={`px-3 py-1.5 rounded-md text-xs cursor-pointer ${
                  authTab === 'register' ? 'bg-[#0B6B3A]/55 text-white' : 'text-[#FFF3E6]/60'
                }`}
              >
                Register
              </button>
            </div>
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-3 max-w-lg">
            {authTab === 'register' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Full name"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  className="h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
                />
                <input
                  type="tel"
                  placeholder="Phone (optional)"
                  value={authPhone}
                  onChange={(e) => setAuthPhone(e.target.value)}
                  className="h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
                />
              </div>
            )}
            <input
              type="text"
              required
              placeholder={authTab === 'login' ? 'Email address' : 'Email address'}
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                required
                placeholder="Password (8+ chars, letter & number)"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className="w-full h-11 pl-3 pr-11 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
              />
              <button
                type="button"
                aria-label={showPw ? 'Hide password' : 'Show password'}
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#FFF3E6]/55 hover:text-white cursor-pointer"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {authTab === 'register' && authPassword && (
              <div className="space-y-1">
                <div className="grid grid-cols-4 gap-1 h-1.5">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`rounded-full ${pwStrength.score >= step ? pwStrength.color : 'bg-white/10'}`}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-[#FFF3E6]/60">
                  Password strength: <span className="text-[#FFF3E6]">{pwStrength.label}</span>
                </p>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={authBusy}
                className="min-h-[42px] px-5 rounded-xl gold-cta text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {authBusy ? 'Please wait...' : authTab === 'register' ? 'Create Account' : 'Sign In'}
              </button>
              {authTab === 'login' && (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await sendPasswordReset(authEmail);
                    setAuthMsg({ ok: res.ok, text: res.message });
                  }}
                  className="text-xs text-[#E5BC4F] hover:underline px-2 cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            {authMsg && (
              <p
                className={`text-xs rounded-xl p-3 border ${
                  authMsg.ok
                    ? 'bg-[#0B6B3A]/20 border-[#1FA34A]/40 text-[#1FA34A]'
                    : 'bg-rose-500/10 border-rose-400/35 text-rose-200'
                }`}
              >
                {authMsg.text}
              </p>
            )}
            <p className="text-[11px] text-[#FFF3E6]/45">
              Passwords are handled securely by Firebase Authentication — never stored in plaintext. If Email/Password sign-in is disabled in Firebase Console, use Google Sign-In above.
            </p>
          </form>
        </Card>
      )}

      {/* Personal Details Form */}
      <Card>
        <h3 className="font-display text-2xl font-semibold text-[#FFF3E6] mb-4">
          Personal Details
        </h3>
        <form onSubmit={handleSave} className="space-y-4 max-w-lg">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Display Name</span>
              <input
                type="text"
                required
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Occupation</span>
              <input
                type="text"
                maxLength={80}
                placeholder="e.g. Entrepreneur, Student..."
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Phone</span>
              <input
                type="text"
                maxLength={40}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Location</span>
              <input
                type="text"
                maxLength={100}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Member Since</span>
              <input
                type="text"
                maxLength={32}
                value={memberSince}
                onChange={(e) => setMemberSince(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Bio</span>
            <textarea
              rows={2}
              maxLength={280}
              placeholder="A short note about your financial goals..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
          </label>
          <button
            type="submit"
            className="min-h-[42px] px-5 rounded-xl gold-cta text-sm font-semibold cursor-pointer"
          >
            Save Profile
          </button>
        </form>
      </Card>

      {/* Neutral Founder Info Card */}
      <Card className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.18em] text-[#D4A017]">
            FOUNDER &amp; CEO · KAROMO LABS
          </p>
          <p className="font-display text-xl font-semibold text-white mt-0.5">William Karomo</p>
          <p className="text-xs text-[#FFF3E6]/55">Est. 2025 · INVEST. GROW. LEAD.</p>
        </div>
      </Card>

      <ProfileAvatarModal
        open={avatarOpen}
        currentAvatar={avatarDataUrl}
        fallbackLetter={(profile?.displayName?.trim()?.[0] || 'K').toUpperCase()}
        onSave={setAvatar}
        onClose={() => setAvatarOpen(false)}
      />
    </div>
  );
}

export function SecurityView() {
  const {
    authMode,
    profile,
    funds,
    transactions,
    investments,
    goals,
    budgets,
    auditLogs,
    backups,
    updateProfile,
    changeUserPassword,
    deleteUserAccount,
    recordBackup,
    restoreFromJson,
    pushToast,
  } = useFinance();

  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [restoreMsg, setRestoreMsg] = useState('');

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePw, setDeletePw] = useState('');
  const [deleteMsg, setDeleteMsg] = useState('');

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPin.trim()) || newPin !== confirmPin) {
      pushToast({ title: 'Invalid PIN', detail: 'Enter matching 4-digit numeric PINs.', tone: 'warning' });
      return;
    }
    const pinHash = await sha256Hex(newPin.trim());
    await updateProfile({ pinHash });
    setNewPin('');
    setConfirmPin('');
    pushToast({
      title: 'App & Lock PIN updated',
      detail: 'Used on app launch, 2-minute auto-lock, and Protected Lock overrides.',
      tone: 'success',
    });
  };

  const handleDisablePin = async () => {
    await updateProfile({ pinHash: '' });
    pushToast({ title: 'PIN disabled', detail: 'You can re-enable a 4-digit PIN anytime.', tone: 'info' });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await changeUserPassword(curPw, newPw);
    setPwMsg(res.message);
    if (res.ok) {
      setCurPw('');
      setNewPw('');
    }
  };

  const handleExportBackup = async () => {
    const core = { funds, transactions, investments, goals, budgets };
    const checksum = await sha256Hex(JSON.stringify({ funds, transactions, goals }));
    const payload = {
      app: 'KAROMO LABS Tracker',
      version: '2.0.0',
      exportedAt: new Date().toISOString(),
      checksum,
      ...core,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `karomo_labs_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    await recordBackup(
      `JSON Backup (${funds.length} funds, ${transactions.length} tx, ${investments.length} inv)`,
      'json',
      funds.length + transactions.length + investments.length + goals.length,
      checksum
    );
    pushToast({ title: 'Backup exported', detail: `Checksum: ${checksum.slice(0, 12)}...`, tone: 'success' });
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = await restoreFromJson(text);
    setRestoreMsg(res.message);
    pushToast({ title: res.ok ? 'Backup restored' : 'Restore check', detail: res.message, tone: res.ok ? 'success' : 'warning' });
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="DATA PROTECTION & SECURITY"
        title="Security"
        emphasis="Centre"
        subtitle="4-digit app PIN, 2-minute inactivity lock, persistent failed-attempt lockout, SHA-256 backups, and audit logs."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 4-Digit PIN & Biometrics */}
        <Card accent="emerald" className="space-y-4">
          <div className="flex items-center gap-2 text-[#D4A017]">
            <KeyRound className="w-5 h-5" />
            <h2 className="font-display text-2xl font-semibold text-[#FFF3E6]">
              4-Digit App &amp; Lock PIN
            </h2>
          </div>
          <p className="text-xs text-[#FFF3E6]/65">
            {profile?.pinHash
              ? 'Active: Locks on open and after 2 minutes idle. 3 failed tries → 30s wait; 5+ tries → 5m wait.'
              : 'No PIN set yet. Enable a 4-digit PIN to protect app access and Protected Lock funds.'}
          </p>
          <form onSubmit={handleSetPin} className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="New 4-digit PIN"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm tracking-[0.4em]"
            />
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="Confirm 4-digit PIN"
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm tracking-[0.4em]"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="min-h-[42px] px-5 rounded-xl gold-cta text-sm font-semibold cursor-pointer"
              >
                {profile?.pinHash ? 'Change PIN' : 'Enable PIN'}
              </button>
              {profile?.pinHash && (
                <button
                  type="button"
                  onClick={handleDisablePin}
                  className="min-h-[42px] px-4 rounded-xl border border-white/15 text-xs text-[#FFF3E6]/75 cursor-pointer"
                >
                  Disable PIN
                </button>
              )}
            </div>
          </form>

          <label className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-3 cursor-pointer">
            <span className="flex items-center gap-2 text-xs text-[#FFF3E6]/80">
              <Fingerprint className="w-4 h-4 text-[#1FA34A]" />
              Allow Fingerprint / Biometric unlock (PIN fallback)
            </span>
            <input
              type="checkbox"
              checked={Boolean(profile?.biometricEnabled)}
              onChange={(e) => updateProfile({ biometricEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#1FA34A]"
            />
          </label>
        </Card>

        {/* Backup & Integrity Verification */}
        <Card accent="gold" className="space-y-4">
          <div className="flex items-center gap-2 text-[#D4A017]">
            <ShieldCheck className="w-5 h-5" />
            <h2 className="font-display text-2xl font-semibold text-[#FFF3E6]">
              Backup &amp; Integrity Verification
            </h2>
          </div>
          <p className="text-xs text-[#FFF3E6]/65">
            Every JSON export includes your funds, transactions, investments, goals, budgets, and a SHA-256 integrity checksum.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={handleExportBackup}
              className="min-h-[42px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" /> Export Verified JSON
            </button>
            <label className="min-h-[42px] px-4 rounded-xl border border-white/20 text-xs font-medium text-[#FFF3E6] flex items-center gap-1.5 cursor-pointer hover:bg-white/5">
              <Upload className="w-4 h-4" /> Verify / Restore File
              <input type="file" accept="application/json" onChange={handleRestoreFile} className="hidden" />
            </label>
          </div>
          {restoreMsg && (
            <p className="text-xs text-[#E5BC4F] bg-[#D4A017]/10 border border-[#D4A017]/30 rounded-xl p-3">
              {restoreMsg}
            </p>
          )}
          {backups.length > 0 && (
            <div className="pt-2 border-t border-white/[0.08] space-y-2">
              <p className="text-[11px] text-[#FFF3E6]/50">RECENT BACKUP RECORDS</p>
              {backups.slice(0, 4).map((b) => (
                <div key={b.id} className="text-xs flex items-center justify-between gap-2 text-[#FFF3E6]/80">
                  <span className="truncate">{b.label}</span>
                  <span className="font-mono-num text-[11px] text-[#1FA34A] shrink-0">
                    {b.checksum.slice(0, 10)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Password Change & Delete Account */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="space-y-3">
          <h3 className="font-display text-2xl font-semibold text-[#FFF3E6]">Change Password</h3>
          <p className="text-xs text-[#FFF3E6]/60">
            Applies to Email/Password Firebase accounts. Google accounts manage passwords via Google Security.
          </p>
          <form onSubmit={handleChangePassword} className="space-y-2.5">
            <input
              type="password"
              placeholder="Current password"
              value={curPw}
              onChange={(e) => setCurPw(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
            <input
              type="password"
              placeholder="New password (8+ chars, letter & number)"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
            <button type="submit" className="min-h-[40px] px-4 rounded-xl border border-white/20 text-xs font-semibold text-[#FFF3E6] hover:bg-white/5 cursor-pointer">
              Update Password
            </button>
          </form>
          {pwMsg && <p className="text-xs text-[#E5BC4F]">{pwMsg}</p>}
        </Card>

        <Card className="space-y-3 border-rose-500/25">
          <h3 className="font-display text-2xl font-semibold text-rose-200">Delete Account</h3>
          <p className="text-xs text-[#FFF3E6]/65">
            {authMode === 'guest'
              ? 'Clears your local guest profile, photo, and custom categories from this device.'
              : 'Removes your Firebase authentication login permanently. Export a JSON backup first.'}
          </p>
          <button
            type="button"
            onClick={() => { setDeleteMsg(''); setDeletePw(''); setDeleteOpen(true); }}
            className="min-h-[42px] px-4 rounded-xl bg-rose-500/15 border border-rose-400/40 text-xs font-semibold text-rose-200 cursor-pointer"
          >
            Delete {authMode === 'guest' ? 'Local Profile' : 'Account'}
          </button>
        </Card>
      </div>

      <Card>
        <h3 className="font-display text-2xl font-semibold text-[#FFF3E6] mb-1">
          Immutable Audit Log
        </h3>
        <p className="text-xs text-[#FFF3E6]/55 mb-4">
          Append-only record of financial edits, deletions, lock overrides, and backup actions.
        </p>
        {auditLogs.length === 0 ? (
          <p className="text-sm text-[#FFF3E6]/55 py-6">No audit entries yet.</p>
        ) : (
          <div className="divide-y divide-white/[0.06] max-h-96 overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                <div>
                  <span className="font-mono-num text-[#E5BC4F] font-medium">{log.action}</span>
                  <p className="text-[#FFF3E6]/80 mt-0.5">{log.summary}</p>
                </div>
                <span className="font-mono-num text-[11px] text-[#FFF3E6]/45 shrink-0">
                  {log.timestampIso ? formatShortDate(log.timestampIso) : 'Recorded'}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ModalSheet
        open={deleteOpen}
        title="Confirm Account Deletion"
        subtitle="Please export a backup before proceeding. This cannot be undone."
        onClose={() => setDeleteOpen(false)}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          {authMode === 'authenticated' && (
            <input
              type="password"
              placeholder="Current password (if email login)"
              value={deletePw}
              onChange={(e) => setDeletePw(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
          )}
          {deleteMsg && <p className="text-xs text-rose-300">{deleteMsg}</p>}
          <div className="flex justify-end gap-2">
            <button onClick={() => setDeleteOpen(false)} className="min-h-[42px] px-4 rounded-xl border border-white/15 text-xs text-[#FFF3E6]/80 cursor-pointer">
              Cancel
            </button>
            <button
              onClick={async () => {
                const res = await deleteUserAccount(deletePw || undefined);
                if (!res.ok) setDeleteMsg(res.message);
                else setDeleteOpen(false);
              }}
              className="min-h-[42px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      </ModalSheet>
    </div>
  );
}

export function SettingsView({
  onRestartTutorial,
  onOpenAppearance,
}: {
  onRestartTutorial?: () => void;
  onOpenAppearance?: () => void;
}) {
  const {
    authMode,
    profile,
    exchangeRates,
    updateProfile,
    toggleSurvivalMode,
    upsertExchangeRate,
    deleteExchangeRate,
    clearAllData,
    signOutUser,
  } = useFinance();
  const {
    state: wealthState,
    setThemeVariant,
    setLearningLevel,
  } = useWealth();

  const [fromCur, setFromCur] = useState<CurrencyCode>('USD');
  const [toCur, setToCur] = useState<CurrencyCode>('KES');
  const [rateVal, setRateVal] = useState('');
  const [sourceVal, setSourceVal] = useState('Central Bank / Custom');
  const [clearOpen, setClearOpen] = useState(false);

  const handleAddRate = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(rateVal);
    if (!Number.isFinite(num) || num <= 0 || fromCur === toCur) return;
    await upsertExchangeRate({
      id: generateSafeId('fx'),
      fromCurrency: fromCur,
      toCurrency: toCur,
      rate: num,
      source: sourceVal.trim().slice(0, 80) || 'Manual Rate',
      effectiveDate: new Date().toISOString().slice(0, 10),
    });
    setRateVal('');
  };

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="PREFERENCES & MULTI-CURRENCY"
        title="Settings"
        subtitle="Configure theme, learning level, tutorials, reporting currency, Survival Mode, and exchange rates."
      />

      {/* Appearance, Learning Level & Tutorial Controls */}
      <Card accent="emerald" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#FFF3E6]">
              Experience &amp; Tutorials
            </h2>
            <p className="text-xs text-[#FFF3E6]/60">
              Choose a comfortable dark theme variant and adapt explanations to your knowledge level.
            </p>
          </div>
          {onRestartTutorial && (
            <button
              type="button"
              onClick={onRestartTutorial}
              className="min-h-[40px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <PlayCircle className="w-4 h-4" /> Restart 12-Step Tutorial
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-[#FFF3E6]/65">Themes, Light/Dark &amp; Backgrounds</p>
              {onOpenAppearance && (
                <button
                  type="button"
                  onClick={onOpenAppearance}
                  className="text-xs font-semibold text-[#D4A017] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5" /> Open Full Centre
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['obsidian', 'Midnight', '#050505'],
                  ['emerald', 'Emerald', '#04140D'],
                  ['charcoal', 'Minimal', '#121417'],
                ] as [ThemeVariant, string, string][]
              ).map(([id, label, swatch]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setThemeVariant(id)}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer flex items-center gap-2 ${
                    wealthState.themeVariant === id
                      ? 'border-[#D4A017] bg-[#D4A017]/15 text-[#FFF3E6]'
                      : 'border-white/10 bg-[#050505] text-[#FFF3E6]/65 hover:text-white'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-white/25 shrink-0"
                    style={{ backgroundColor: swatch }}
                  />
                  <span className="text-xs font-medium truncate">{label}</span>
                </button>
              ))}
            </div>
            {onOpenAppearance && (
              <button
                type="button"
                onClick={onOpenAppearance}
                className="w-full min-h-[38px] px-4 rounded-xl border border-[#D4A017]/40 bg-[#D4A017]/10 text-xs font-semibold text-[#D4A017] flex items-center justify-center gap-2 cursor-pointer hover:bg-[#D4A017]/15"
              >
                <Palette className="w-3.5 h-3.5" /> Browse 10 Themes, Light Mode &amp; City Backgrounds
              </button>
            )}
          </div>

          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-2">Personalised Knowledge Level</span>
            <select
              value={wealthState.learningLevel}
              onChange={(e) => setLearningLevel(e.target.value as typeof wealthState.learningLevel)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] gold-border text-white text-sm"
            >
              {LEARNING_LEVELS.map((lv) => (
                <option key={lv.id} value={lv.id}>
                  Level {lv.num}: {lv.label} — {lv.shortDesc}
                </option>
              ))}
            </select>
          </label>
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-2xl font-semibold text-[#FFF3E6] mb-4">
          Reporting &amp; Alert Preferences
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Primary Reporting Currency</span>
            <select
              value={profile?.reportingCurrency || 'KES'}
              onChange={(e) => updateProfile({ reportingCurrency: e.target.value as CurrencyCode })}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] gold-border text-white text-sm"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.label} ({c.symbol})
                </option>
              ))}
            </select>
          </label>
          <div className="space-y-3 pt-1">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm text-[#E5BC4F]">Survival Mode (essentials focus)</span>
              <input
                type="checkbox"
                checked={Boolean(profile?.survivalMode)}
                onChange={toggleSurvivalMode}
                className="w-4 h-4 accent-[#D4A017]"
              />
            </label>
            {[
              { key: 'notificationsEnabled', label: 'Transaction & account notifications' },
              { key: 'goalAlertsEnabled', label: 'Budget & goal progress alerts' },
              { key: 'quietModeEnabled', label: 'Quiet mode (10 PM – 7 AM)' },
            ].map((item) => {
              const k = item.key as 'notificationsEnabled' | 'goalAlertsEnabled' | 'quietModeEnabled';
              return (
                <label key={k} className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-sm text-[#FFF3E6]/85">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(profile?.[k])}
                    onChange={(e) => updateProfile({ [k]: e.target.checked })}
                    className="w-4 h-4 accent-[#1FA34A]"
                  />
                </label>
              );
            })}
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-2xl font-semibold text-[#FFF3E6] mb-1">
          Historical Exchange Rates
        </h2>
        <p className="text-xs text-[#FFF3E6]/55 mb-4">
          Custom rates override the {BASELINE_RATE_SOURCE} ({BASELINE_RATE_DATE}). Every rate stores its source and effective date.
        </p>

        <form onSubmit={handleAddRate} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 mb-5">
          <select value={fromCur} onChange={(e) => setFromCur(e.target.value as CurrencyCode)} className="h-10 px-2.5 rounded-xl bg-[#050505] border border-white/15 text-xs text-white">
            {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
          </select>
          <select value={toCur} onChange={(e) => setToCur(e.target.value as CurrencyCode)} className="h-10 px-2.5 rounded-xl bg-[#050505] border border-white/15 text-xs text-white">
            {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
          </select>
          <input
            type="number"
            step="any"
            min="0.0001"
            required
            placeholder="Rate"
            value={rateVal}
            onChange={(e) => setRateVal(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[#050505] gold-border font-mono-num text-xs text-white"
          />
          <input
            type="text"
            maxLength={80}
            placeholder="Source"
            value={sourceVal}
            onChange={(e) => setSourceVal(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[#050505] border border-white/15 text-xs text-white"
          />
          <button type="submit" className="h-10 px-4 rounded-xl gold-cta text-xs font-semibold cursor-pointer">
            Save Rate
          </button>
        </form>

        {exchangeRates.length === 0 ? (
          <p className="text-xs text-[#FFF3E6]/50">Using baseline reference rates only.</p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {exchangeRates.map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-mono-num text-sm text-[#FFF3E6] font-medium">
                    1 {r.fromCurrency} = {r.rate} {r.toCurrency}
                  </span>
                  <p className="text-[#FFF3E6]/50">
                    {r.source} · {r.effectiveDate}
                  </p>
                </div>
                <button
                  onClick={() => deleteExchangeRate(r.id)}
                  aria-label="Remove exchange rate"
                  className="text-[#FFF3E6]/45 hover:text-rose-300 cursor-pointer p-2"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Data Controls & Sign Out */}
      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-rose-500/20">
        <div>
          <h3 className="font-display text-2xl font-semibold text-[#FFF3E6]">Data Management</h3>
          <p className="text-xs text-[#FFF3E6]/60">
            Clear all transactions, funds, investments, goals, and budgets with confirmation. Audit history is preserved.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setClearOpen(true)}
            className="min-h-[42px] px-4 rounded-xl bg-rose-500/15 border border-rose-400/40 text-xs font-semibold text-rose-200 cursor-pointer"
          >
            Clear All Data
          </button>
          {authMode === 'authenticated' && (
            <button
              onClick={signOutUser}
              className="min-h-[42px] px-4 rounded-xl border border-white/15 text-xs font-medium text-[#FFF3E6] cursor-pointer flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          )}
        </div>
      </Card>

      <ModalSheet
        open={clearOpen}
        title="Clear All Financial Data?"
        subtitle="Export a verified JSON backup first if you may need these records again."
        onClose={() => setClearOpen(false)}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#FFF3E6]/75">
            This will permanently remove your funds, transactions, investments, goals, budgets, and notifications from this workspace.
          </p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setClearOpen(false)} className="min-h-[42px] px-4 rounded-xl border border-white/15 text-xs text-[#FFF3E6]/80 cursor-pointer">
              Cancel
            </button>
            <button
              onClick={async () => {
                await clearAllData();
                setClearOpen(false);
              }}
              className="min-h-[42px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
            >
              Yes, Clear All Data
            </button>
          </div>
        </div>
      </ModalSheet>
    </div>
  );
}
