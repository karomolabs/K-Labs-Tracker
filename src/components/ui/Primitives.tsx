import React, { useState } from 'react';
import { X } from 'lucide-react';

export function ProgressRing({
  percent,
  size = 84,
  stroke = 7,
  label,
  sublabel,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  label?: string;
  sublabel?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (clamped / 100) * circ;
  const gradId = `klabsRing_${size}_${clamped}`;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--kl-positive, #1FA34A)" />
            <stop offset="100%" stopColor="var(--kl-accent, #D4A017)" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--kl-border, rgba(255,243,230,0.09))"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={stroke}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
        <span className="font-mono-num text-base font-semibold text-[#FFF3E6]">
          {label ?? `${clamped}%`}
        </span>
        {sublabel && (
          <span className="text-[10px] text-[#FFF3E6]/60 mt-0.5 max-w-[70%] truncate">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}

export function WealthBar({
  percent,
  height = 'h-2',
  tone = 'blend',
}: {
  percent: number;
  height?: string;
  tone?: 'blend' | 'emerald' | 'gold' | 'warning';
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const fillClass =
    tone === 'emerald'
      ? 'bg-[#1FA34A]'
      : tone === 'gold'
      ? 'bg-[#D4A017]'
      : tone === 'warning'
      ? 'bg-amber-500'
      : 'wealth-gradient-bar';

  return (
    <div className={`w-full ${height} rounded-full bg-white/[0.08] overflow-hidden`}>
      <div
        className={`h-full rounded-full ${fillClass} transition-[width] duration-300`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackIcon,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackIcon?: React.ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`bg-gradient-to-br from-[#0B6B3A]/40 via-[#0C0F0D] to-[#D4A017]/20 flex items-center justify-center text-[#D4A017] ${className}`}
      >
        {fallbackIcon}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function Card({
  children,
  className = '',
  accent = 'neutral',
}: {
  children: React.ReactNode;
  className?: string;
  accent?: 'neutral' | 'gold' | 'emerald';
}) {
  const borderClass =
    accent === 'gold'
      ? 'gold-border'
      : accent === 'emerald'
      ? 'emerald-border'
      : 'border border-white/[0.09]';

  return (
    <div className={`kl-card ${borderClass} ${className}`}>
      {children}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="kl-card border border-white/[0.09] p-8 text-center flex flex-col items-center justify-center gap-3">
      <div className="w-12 h-12 rounded-2xl bg-[#0B6B3A]/20 border border-[#1FA34A]/30 flex items-center justify-center text-[#D4A017]">
        {icon}
      </div>
      <h3 className="font-display text-xl font-semibold text-[#FFF3E6]">{title}</h3>
      <p className="text-sm text-[#FFF3E6]/65 max-w-md leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-2 px-5 py-2.5 rounded-xl gold-cta text-sm font-semibold cursor-pointer transition-transform active:scale-[0.98]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ModalSheet({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidth} max-h-[88dvh] sm:max-h-[90dvh] flex flex-col gold-border rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden`}
        style={{ backgroundColor: 'color-mix(in srgb, var(--kl-surface-solid) 94%, transparent)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)' }}
      >
        <div className="shrink-0 px-5 sm:px-6 pt-3 sm:pt-5 pb-3 border-b border-white/[0.07]">
          <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-3 sm:hidden" />
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-semibold text-[#FFF3E6] leading-tight">
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs text-[#FFF3E6]/60 mt-1 leading-snug">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="min-w-[40px] min-h-[40px] rounded-xl border border-white/10 flex items-center justify-center text-[#FFF3E6]/70 hover:text-white hover:bg-white/5 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          className={`flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-6 py-4 ${
            footer ? '' : 'pb-[max(1.25rem,env(safe-area-inset-bottom))]'
          }`}
        >
          {children}
        </div>

        {footer && (
          <div
            className="shrink-0 border-t border-white/[0.08] px-5 sm:px-6 pt-3 pb-[max(0.9rem,env(safe-area-inset-bottom))]"
            style={{ backgroundColor: 'var(--kl-surface-solid)' }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function PageHeading({
  kicker,
  title,
  emphasis,
  subtitle,
  action,
}: {
  kicker: string;
  title: string;
  emphasis?: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
      <div>
        <p className="text-xs font-medium text-[#D4A017] tracking-[0.14em] mb-1">
          {kicker}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white leading-tight text-balance">
          {title}{' '}
          {emphasis && (
            <span className="italic font-medium text-[#E5BC4F]">{emphasis}</span>
          )}
        </h1>
        {subtitle && (
          <p className="text-sm text-[#FFF3E6]/65 mt-1.5 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
