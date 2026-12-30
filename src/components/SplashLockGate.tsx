import React, { useEffect, useState } from 'react';
import { Fingerprint, Lock, LogOut, ShieldAlert } from 'lucide-react';
import { ASSETS } from '../lib/demoData';
import { SafeImage } from './ui/Primitives';

const LOCKOUT_KEY = 'karomo_labs_pin_lockout_v1';

interface LockoutState {
  attempts: number;
  lockedUntil: number; // epoch ms
}

function readLockout(): LockoutState {
  try {
    const raw = localStorage.getItem(LOCKOUT_KEY);
    if (!raw) return { attempts: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw);
    return {
      attempts: Number(parsed?.attempts) || 0,
      lockedUntil: Number(parsed?.lockedUntil) || 0,
    };
  } catch {
    return { attempts: 0, lockedUntil: 0 };
  }
}

function writeLockout(state: LockoutState) {
  try {
    localStorage.setItem(LOCKOUT_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function clearPinLockout() {
  try {
    localStorage.removeItem(LOCKOUT_KEY);
  } catch {
    // ignore
  }
}

export function SplashScreen({ onSkip }: { onSkip?: () => void }) {
  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-6 text-center relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(11,107,58,0.28),transparent_60%)] pointer-events-none" />
      <div className="relative space-y-5 max-w-sm">
        <div className="mx-auto w-24 h-24 rounded-2xl overflow-hidden border-2 border-[#D4A017]/60 shadow-2xl shadow-[#0B6B3A]/30">
          <SafeImage
            src={ASSETS.logo}
            alt="KAROMO LABS logo"
            className="w-full h-full object-cover"
            fallbackIcon={<span className="font-display text-4xl font-bold text-[#D4A017]">K</span>}
          />
        </div>
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-wide text-[#FFF3E6]">
            KAROMO <span className="text-[#E5BC4F]">LABS</span>
          </h1>
          <p className="text-xs font-semibold tracking-[0.26em] text-[#1FA34A] mt-1.5">
            INVEST. GROW. LEAD.
          </p>
        </div>
        <div className="w-10 h-1 rounded-full bg-white/10 mx-auto overflow-hidden">
          <div className="h-full w-2/3 wealth-gradient-bar rounded-full animate-pulse" />
        </div>
        {onSkip && (
          <button
            onClick={onSkip}
            className="text-xs text-[#FFF3E6]/60 hover:text-white cursor-pointer"
          >
            Enter workspace
          </button>
        )}
      </div>
      <footer className="absolute bottom-6 text-[11px] text-[#FFF3E6]/45 space-y-0.5">
        <p>Est. 2025 · Founder & CEO William Karomo</p>
      </footer>
    </div>
  );
}

interface PinLockProps {
  userName: string;
  biometricEnabled?: boolean;
  verifyPin: (pin: string) => Promise<boolean>;
  onUnlock: () => void;
  onRecoverWithSignOut: () => void;
}

export function PinLockScreen({
  userName,
  biometricEnabled,
  verifyPin,
  onUnlock,
  onRecoverWithSignOut,
}: PinLockProps) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');
  const [lockout, setLockout] = useState<LockoutState>(() => readLockout());
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [biometricSupported, setBiometricSupported] = useState(false);

  useEffect(() => {
    setBiometricSupported(
      Boolean(
        biometricEnabled &&
          typeof window !== 'undefined' &&
          'PublicKeyCredential' in window
      )
    );
  }, [biometricEnabled]);

  useEffect(() => {
    const tick = () => {
      const rem = Math.max(0, Math.ceil((lockout.lockedUntil - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    tick();
    if (lockout.lockedUntil > Date.now()) {
      const id = setInterval(tick, 500);
      return () => clearInterval(id);
    }
  }, [lockout.lockedUntil]);

  const tryVerify = async (code: string) => {
    if (lockout.lockedUntil > Date.now()) return;
    const ok = await verifyPin(code);
    if (ok) {
      clearPinLockout();
      setLockout({ attempts: 0, lockedUntil: 0 });
      setDigits('');
      setError('');
      onUnlock();
      return;
    }

    const nextAttempts = lockout.attempts + 1;
    let lockedUntil = 0;
    let msg = `Incorrect PIN. Attempt ${nextAttempts}.`;
    if (nextAttempts >= 5) {
      lockedUntil = Date.now() + 5 * 60 * 1000;
      msg = 'Too many wrong attempts (5). Locked for 5 minutes.';
    } else if (nextAttempts === 3) {
      lockedUntil = Date.now() + 30 * 1000;
      msg = '3 wrong attempts. Please wait 30 seconds before trying again.';
    }
    const nextState = { attempts: nextAttempts, lockedUntil };
    writeLockout(nextState);
    setLockout(nextState);
    setDigits('');
    setError(msg);
  };

  const pushDigit = (d: string) => {
    if (secondsLeft > 0 || digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    setError('');
    if (next.length === 4) {
      setTimeout(() => void tryVerify(next), 120);
    }
  };

  const handleBiometric = async () => {
    if (!biometricSupported) return;
    try {
      // Prompt platform authenticator check when available; fall back gracefully to PIN
      const challenge = new Uint8Array(16);
      crypto.getRandomValues(challenge);
      const res = await navigator.credentials.get({
        publicKey: {
          challenge,
          timeout: 30000,
          userVerification: 'preferred',
        },
      });
      if (res) {
        clearPinLockout();
        onUnlock();
      }
    } catch {
      setError('Fingerprint check cancelled or unavailable on this device. Please enter your 4-digit PIN.');
    }
  };

  const formatCountdown = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return mins > 0 ? `${mins}m ${String(secs).padStart(2, '0')}s` : `${secs}s`;
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center p-5">
      <div className="max-w-sm w-full bg-[#0C0F0D] gold-border rounded-3xl p-6 text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl overflow-hidden border border-[#D4A017]/50">
          <SafeImage
            src={ASSETS.logo}
            alt="KAROMO LABS"
            className="w-full h-full object-cover"
            fallbackIcon={<Lock className="w-6 h-6 text-[#D4A017]" />}
          />
        </div>
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#D4A017]">
            KAROMO LABS · INVEST. GROW. LEAD.
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#FFF3E6] mt-1">
            Welcome back, {userName.split(' ')[0]}
          </h1>
          <p className="text-xs text-[#FFF3E6]/60 mt-1">
            Enter your 4-digit PIN to unlock your finances
          </p>
        </div>

        {/* 4 PIN dots */}
        <div className="flex items-center justify-center gap-4 py-2">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`w-4 h-4 rounded-full border transition-colors ${
                i < digits.length
                  ? 'bg-[#1FA34A] border-[#1FA34A] shadow-[0_0_10px_rgba(31,163,74,0.65)]'
                  : 'border-[#D4A017]/50 bg-transparent'
              }`}
            />
          ))}
        </div>

        {secondsLeft > 0 && (
          <div className="flex items-center justify-center gap-2 text-xs text-amber-200 bg-amber-500/10 border border-amber-400/35 rounded-xl p-3">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            Locked out · Wait <span className="font-mono-num font-semibold">{formatCountdown(secondsLeft)}</span>
          </div>
        )}

        {error && secondsLeft === 0 && (
          <p className="text-xs text-rose-300">{error}</p>
        )}

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => (
            <button
              key={k}
              type="button"
              disabled={secondsLeft > 0}
              onClick={() => pushDigit(k)}
              className="h-14 rounded-2xl bg-[#050505] border border-white/12 font-mono-num text-xl font-semibold text-[#FFF3E6] hover:border-[#D4A017]/55 active:scale-95 transition-transform disabled:opacity-40 cursor-pointer"
            >
              {k}
            </button>
          ))}
          <button
            type="button"
            disabled={!biometricSupported || secondsLeft > 0}
            onClick={handleBiometric}
            aria-label="Unlock with fingerprint"
            className="h-14 rounded-2xl bg-[#050505] border border-white/12 flex items-center justify-center text-[#1FA34A] disabled:opacity-25 cursor-pointer"
          >
            <Fingerprint className="w-6 h-6" />
          </button>
          <button
            type="button"
            disabled={secondsLeft > 0}
            onClick={() => pushDigit('0')}
            className="h-14 rounded-2xl bg-[#050505] border border-white/12 font-mono-num text-xl font-semibold text-[#FFF3E6] hover:border-[#D4A017]/55 active:scale-95 transition-transform disabled:opacity-40 cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            disabled={secondsLeft > 0 || digits.length === 0}
            onClick={() => setDigits((d) => d.slice(0, -1))}
            className="h-14 rounded-2xl bg-[#050505] border border-white/12 text-xs font-medium text-[#FFF3E6]/75 disabled:opacity-40 cursor-pointer"
          >
            Delete
          </button>
        </div>

        <button
          type="button"
          onClick={onRecoverWithSignOut}
          className="inline-flex items-center gap-1.5 text-xs text-[#E5BC4F] hover:underline pt-1 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" /> Forgot PIN? Verify via account login
        </button>
      </div>
    </div>
  );
}
