import React, { useEffect, useState } from 'react';
import { Fingerprint, Lock, LogOut, ShieldAlert } from 'lucide-react';
import { ASSETS } from '../lib/demoData';
import { checkBiometricCapability, verifyBiometric } from '../lib/biometrics';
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

const SPLASH_PARTICLES = [
  { left: '16%', top: '62%', delay: '0.2s', size: 3 },
  { left: '28%', top: '70%', delay: '0.8s', size: 4 },
  { left: '41%', top: '66%', delay: '1.3s', size: 2.5 },
  { left: '54%', top: '73%', delay: '0.5s', size: 3.5 },
  { left: '66%', top: '64%', delay: '1.1s', size: 3 },
  { left: '78%', top: '69%', delay: '1.7s', size: 4 },
  { left: '22%', top: '34%', delay: '1.5s', size: 2.5 },
  { left: '76%', top: '32%', delay: '0.9s', size: 3 },
];

export function SplashScreen({
  ready,
  exiting,
  stalled,
  onSkip,
  onRetry,
  onGuestFallback,
}: {
  ready: boolean;
  exiting?: boolean;
  stalled?: boolean;
  onSkip?: () => void;
  onRetry?: () => void;
  onGuestFallback?: () => void;
}) {
  const [phase, setPhase] = useState<'company' | 'product'>('company');

  useEffect(() => {
    const t = window.setTimeout(() => setPhase('product'), 1850);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 min-h-[100dvh] bg-[#050805] flex flex-col items-center justify-center px-4 sm:px-6 py-8 text-center overflow-y-auto overflow-x-hidden select-none ${
        exiting ? 'kl-splash-exit' : ''
      }`}
    >
      {/* Stage 1: Emerald ambient depth glow */}
      <div
        className="kl-splash-glow absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(11,107,58,0.34) 0%, rgba(11,79,46,0.16) 34%, rgba(5,8,5,0) 68%)',
        }}
      />

      {/* Stage 3: Faint world-map grid motif behind emblem */}
      <svg
        aria-hidden="true"
        viewBox="0 0 800 400"
        className="kl-splash-world absolute w-[min(92vw,760px)] h-auto top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none text-[#1FA34A]"
        fill="none"
      >
        <ellipse cx="400" cy="200" rx="340" ry="165" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
        <ellipse cx="400" cy="200" rx="220" ry="165" stroke="currentColor" strokeOpacity="0.24" strokeWidth="1" />
        <ellipse cx="400" cy="200" rx="100" ry="165" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1" />
        <line x1="60" y1="200" x2="740" y2="200" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" />
        <line x1="90" y1="125" x2="710" y2="125" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" />
        <line x1="90" y1="275" x2="710" y2="275" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" />
        <line x1="400" y1="35" x2="400" y2="365" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1" />
      </svg>

      {/* Stage 3: Restrained golden particles (fixed CSS elements, zero JS loops) */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        {SPLASH_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="kl-splash-particle absolute rounded-full bg-[#F4C542]"
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: p.delay,
              boxShadow: '0 0 8px rgba(244, 197, 66, 0.7)',
            }}
          />
        ))}
      </div>

      {/* Stage 2: Exact extracted original K-gear-orbital-swoosh emblem as the animation centerpiece */}
      <div className="relative flex flex-col items-center max-w-sm w-full">
        <div className="relative w-52 h-52 sm:w-60 sm:h-60 flex items-center justify-center mb-4">
          {/* Subtle rotating metallic-gold conic shimmer halo */}
          <div
            aria-hidden="true"
            className="kl-splash-sweep absolute inset-4 rounded-full opacity-55"
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(212,160,23,0.45) 48deg, transparent 110deg, rgba(31,163,74,0.35) 210deg, transparent 290deg)',
              WebkitMaskImage:
                'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px), #000 100%)',
              maskImage:
                'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px), #000 100%)',
            }}
          />

          {/* Smooth emerald-and-gold orbital light trail */}
          <div
            aria-hidden="true"
            className="kl-splash-orbit absolute w-[108%] h-[42%] rounded-full border border-[#1FA34A]/30 shadow-[0_0_24px_rgba(31,163,74,0.18)]"
          />

          {/* Exact original uploaded emblem — NOT AI-generated, NOT redrawn */}
          <img
            src={ASSETS.logoTransparent}
            alt="KAROMO LABS official emblem"
            className="kl-splash-emblem relative z-10 w-44 h-44 sm:w-52 sm:h-52 object-contain drop-shadow-[0_0_28px_rgba(11,107,58,0.55)]"
            draggable={false}
          />
        </div>

        {/* Stage 4: Company identity -> cross-fade to Product identity */}
        <div className="relative h-20 w-full flex items-center justify-center">
          <div
            className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-500 ${
              phase === 'company' ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'
            }`}
          >
            <h1 className="font-display text-4xl sm:text-[42px] font-semibold tracking-[0.08em] text-[#FFF3E6] leading-none">
              KAROMO <span className="text-[#F4C542]">LABS</span>
            </h1>
            <p className="text-[11px] font-semibold tracking-[0.26em] text-[#1FA34A] mt-2.5">
              INNOVATE • EMPOWER • TRANSFORM
            </p>
          </div>
          <div
            className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-500 ${
              phase === 'product' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
            }`}
          >
            <h1 className="font-display text-3xl sm:text-[42px] font-semibold tracking-[0.06em] text-[#FFF3E6] leading-none">
              K Labs <span className="text-[#F4C542]">Tracker</span>
            </h1>
            <p className="text-[9px] sm:text-[11px] font-semibold tracking-[0.1em] sm:tracking-[0.22em] text-[#1FA34A] mt-2.5 leading-snug max-w-full">
              INCOME • SPENDING • INVESTMENT • BALANCE
            </p>
          </div>
        </div>

        {/* Stage 5: Subtle progress bar & status */}
        <div className="w-40 h-1 rounded-full bg-white/10 mt-6 overflow-hidden">
          <div className="kl-splash-progress h-full w-full wealth-gradient-bar rounded-full" />
        </div>

        {!stalled ? (
          <div className="mt-5 flex flex-col items-center gap-2 min-h-[40px]">
            {!ready && (
              <p className="text-[11px] text-[#FFF3E6]/55">
                Preparing your private workspace...
              </p>
            )}
            {onSkip && (
              <button
                type="button"
                onClick={onSkip}
                className="px-4 py-1.5 rounded-full border border-white/12 text-[11px] font-medium text-[#FFF3E6]/70 hover:text-white hover:border-[#D4A017]/45 transition-colors cursor-pointer"
              >
                {ready ? 'Enter Dashboard' : 'Skip'}
              </button>
            )}
          </div>
        ) : (
          <div className="mt-6 w-full rounded-2xl bg-[#0C0F0D]/95 border border-amber-400/35 p-4 space-y-3 text-center shadow-2xl">
            <p className="text-xs font-medium text-amber-200">
              Startup is taking longer than expected.
            </p>
            <p className="text-[11px] text-[#FFF3E6]/65 leading-relaxed">
              Your connection may be slow or offline. You can retry loading or continue locally in Guest Mode.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="flex-1 min-h-[40px] rounded-xl gold-cta text-xs font-semibold cursor-pointer"
                >
                  Retry
                </button>
              )}
              {onGuestFallback && (
                <button
                  type="button"
                  onClick={onGuestFallback}
                  className="flex-1 min-h-[40px] rounded-xl border border-white/15 text-xs text-[#FFF3E6] hover:bg-white/5 cursor-pointer"
                >
                  Continue as Guest
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <footer className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] text-[11px] text-[#FFF3E6]/45">
        KAROMO LABS · Est. 2026 · Founder &amp; CEO William Karomo
      </footer>
    </div>
  );
}

interface PinLockProps {
  userId: string;
  userName: string;
  biometricEnabled?: boolean;
  verifyPin: (pin: string) => Promise<boolean>;
  onUnlock: () => void;
  onRecoverWithSignOut: () => void;
}

export function PinLockScreen({
  userId,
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
  const [biometricReady, setBiometricReady] = useState(false);
  const [bioChecking, setBioChecking] = useState(false);
  const [bioHint, setBioHint] = useState('');
  const autoPromptedRef = React.useRef(false);

  useEffect(() => {
    let alive = true;
    if (!biometricEnabled) {
      setBiometricReady(false);
      setBioHint('');
      return;
    }
    checkBiometricCapability(userId).then((cap) => {
      if (!alive) return;
      if (cap.available && cap.hasEnrolledCredential) {
        setBiometricReady(true);
        setBioHint('Tap fingerprint or use your 4-digit PIN.');
      } else {
        setBiometricReady(false);
        setBioHint(
          !cap.available
            ? cap.reason || ''
            : 'Biometrics not enrolled yet on this device. Unlock with PIN and enroll in Security Centre.'
        );
      }
    });
    return () => {
      alive = false;
    };
  }, [biometricEnabled, userId]);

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
    if (!biometricReady || secondsLeft > 0 || bioChecking) return;
    setBioChecking(true);
    setError('');
    try {
      const res = await verifyBiometric(userId);
      if (res.ok) {
        clearPinLockout();
        setLockout({ attempts: 0, lockedUntil: 0 });
        setDigits('');
        onUnlock();
      } else {
        setError(res.error || 'Biometric verification failed. Please enter your 4-digit PIN.');
      }
    } finally {
      setBioChecking(false);
    }
  };

  // Trigger biometric prompt cleanly once on lock screen open if enrolled & not locked out
  useEffect(() => {
    if (biometricReady && secondsLeft === 0 && !autoPromptedRef.current) {
      autoPromptedRef.current = true;
      const t = window.setTimeout(() => {
        void handleBiometric();
      }, 280);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [biometricReady, secondsLeft]);

  const formatCountdown = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return mins > 0 ? `${mins}m ${String(secs).padStart(2, '0')}s` : `${secs}s`;
  };

  return (
    <div className="min-h-[100dvh] bg-[#050805] text-white flex items-center justify-center p-4 sm:p-5 overflow-y-auto">
      <div className="max-w-sm w-full my-auto bg-[#0C0F0D] gold-border rounded-3xl p-5 sm:p-6 text-center space-y-5">
        <div className="mx-auto w-16 h-16 rounded-2xl overflow-hidden border border-[#D4A017]/50 bg-[#050805] p-1">
          <SafeImage
            src={ASSETS.logo}
            alt="KAROMO LABS"
            className="w-full h-full object-contain"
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

        {bioHint && secondsLeft === 0 && !error && (
          <p className="text-[11px] text-[#FFF3E6]/55 leading-snug">{bioHint}</p>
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
            disabled={!biometricReady || secondsLeft > 0 || bioChecking}
            onClick={handleBiometric}
            aria-label="Unlock with fingerprint or face biometrics"
            title={biometricReady ? 'Unlock with biometrics' : 'Enroll biometrics in Security Centre'}
            className={`h-14 rounded-2xl bg-[#050505] border flex items-center justify-center transition-colors disabled:opacity-25 cursor-pointer ${
              biometricReady ? 'border-[#1FA34A]/50 text-[#1FA34A] hover:bg-[#0B6B3A]/20' : 'border-white/12 text-[#1FA34A]'
            }`}
          >
            <Fingerprint className={`w-6 h-6 ${bioChecking ? 'animate-pulse' : ''}`} />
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
