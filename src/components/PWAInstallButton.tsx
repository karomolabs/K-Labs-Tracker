import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({
  variant = 'sidebar',
}: {
  variant?: 'sidebar' | 'settings' | 'compact';
}) {
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'settings') {
      return (
        <div className="rounded-xl border border-[#1FA34A]/40 bg-[#0B6B3A]/20 px-4 py-3 text-xs text-[#FFF3E6]">
          K Labs Tracker is installed on this device and ready for standalone launch.
        </div>
      );
    }
    return null;
  }

  if (!canInstall && !isIOS) {
    if (variant === 'settings') {
      return (
        <div className="rounded-xl border border-white/10 bg-[#050505] px-4 py-3 text-xs text-[#FFF3E6]/70 leading-relaxed">
          To install K Labs Tracker on Android Chrome, open the browser menu (<span className="text-[#E5BC4F] font-semibold">⋮</span>) and choose <span className="text-white font-medium">Install app</span> or <span className="text-white font-medium">Add to Home screen</span>.
        </div>
      );
    }
    return null;
  }

  const handleClick = async () => {
    if (canInstall) {
      await promptInstall();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  if (variant === 'compact') {
    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          aria-label="Install K Labs Tracker"
          title="Install K Labs Tracker"
          className="min-w-[40px] min-h-[40px] rounded-xl border border-[#D4A017]/40 bg-[#D4A017]/10 flex items-center justify-center text-[#E5BC4F] hover:bg-[#D4A017]/20 cursor-pointer shrink-0"
        >
          <Download className="w-4 h-4" />
        </button>
        {showIOSGuide && <IOSInstallHint onClose={() => setShowIOSGuide(false)} />}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`w-full min-h-[42px] px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98] ${
          variant === 'settings'
            ? 'gold-cta'
            : 'border border-[#D4A017]/45 bg-[#D4A017]/12 text-[#E5BC4F] hover:bg-[#D4A017]/20'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        Install K Labs App
      </button>
      {showIOSGuide && <IOSInstallHint onClose={() => setShowIOSGuide(false)} />}
    </>
  );
}

function IOSInstallHint({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-2xl bg-[#0C0F0D] gold-border p-5 space-y-3 text-left shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-xl font-semibold text-[#FFF3E6]">Install on iPhone or iPad</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install guide"
            className="min-w-[36px] min-h-[36px] rounded-lg border border-white/10 flex items-center justify-center text-[#FFF3E6]/70 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <ol className="text-xs text-[#FFF3E6]/80 space-y-2 list-decimal list-inside leading-relaxed">
          <li>
            Tap the <Share className="inline w-3.5 h-3.5 text-[#E5BC4F] mx-0.5" /> <strong className="text-white">Share</strong> button in Safari.
          </li>
          <li>
            Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
          </li>
          <li>
            Tap <strong className="text-[#E5BC4F]">Add</strong> to launch K Labs Tracker like an app.
          </li>
        </ol>
      </div>
    </div>
  );
}
