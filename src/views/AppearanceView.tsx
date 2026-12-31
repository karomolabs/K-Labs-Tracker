import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Eye,
  Globe,
  Heart,
  Image as ImageIcon,
  Layers,
  Loader2,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Search,
  Shuffle,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useWealth } from '../context/WealthContext';
import { useFinance } from '../context/FinanceContext';
import { ASSETS } from '../lib/demoData';
import {
  ACCENT_OPTIONS,
  BACKGROUND_GALLERY,
  DEFAULT_APPEARANCE,
  THEME_PRESETS,
  compressImageFileToDataUrl,
  getFallbackWallpaperSrc,
  getResolvedBackgroundUrl,
  getResolvedPalette,
  resolveEffectiveMode,
  type BackgroundCategory,
} from '../lib/appearance';
import {
  ONLINE_WALLPAPER_CATEGORIES,
  fetchOnlineWallpapers,
  loadFavoriteWallpapers,
  saveFavoriteWallpapers,
  type FavoriteWallpaper,
  type OnlineWallpaper,
} from '../lib/wallpapers';
import type {
  AnimationMode,
  AppearanceSettings,
  CardStyle,
  CornerStyle,
  DensityMode,
  ThemeMode,
} from '../types/finance';
import { Card, PageHeading, SafeImage } from '../components/ui/Primitives';

type GalleryFilter = 'Online Explorer' | 'Favorites' | 'All Offline' | 'None' | BackgroundCategory;

const GALLERY_FILTERS: GalleryFilter[] = [
  'Online Explorer',
  'Favorites',
  'Cities',
  'Architecture',
  'Nature & Mountains',
  'Abstract',
  'All Offline',
  'Gradients',
  'Solids',
  'None',
];

function settingsEqual(a: AppearanceSettings, b: AppearanceSettings): boolean {
  return (
    a.mode === b.mode &&
    a.preset === b.preset &&
    a.accent === b.accent &&
    a.cardStyle === b.cardStyle &&
    a.corners === b.corners &&
    a.density === b.density &&
    a.motion === b.motion &&
    a.backgroundKind === b.backgroundKind &&
    a.backgroundId === b.backgroundId &&
    a.customBackgroundDataUrl === b.customBackgroundDataUrl &&
    a.remoteBackgroundUrl === b.remoteBackgroundUrl &&
    a.bgBrightness === b.bgBrightness &&
    a.bgBlur === b.bgBlur &&
    a.bgOverlay === b.bgOverlay
  );
}

export function AppearanceView() {
  const {
    state: wealthState,
    setAppearance,
    resetAppearance,
    setPreviewAppearance,
  } = useWealth();
  const { pushToast } = useFinance();

  const saved = wealthState.appearance;
  const [draft, setDraft] = useState<AppearanceSettings>(saved);
  const [galleryFilter, setGalleryFilter] = useState<GalleryFilter>('Cities');
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Online Wallpaper Explorer state (keyless Wikimedia Commons API)
  const [onlineCategoryId, setOnlineCategoryId] = useState<string>(ONLINE_WALLPAPER_CATEGORIES[0].id);
  const [onlineQueryInput, setOnlineQueryInput] = useState('');
  const [activeOnlineQuery, setActiveOnlineQuery] = useState('');
  const [onlineItems, setOnlineItems] = useState<OnlineWallpaper[]>([]);
  const [onlineOffset, setOnlineOffset] = useState<number | null>(null);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [onlineError, setOnlineError] = useState('');
  const [onlineLoadedOnce, setOnlineLoadedOnce] = useState(false);
  const [favorites, setFavorites] = useState<FavoriteWallpaper[]>(() => loadFavoriteWallpapers());
  const onlineAbortRef = useRef<AbortController | null>(null);

  const loadOnlineWallpapers = useCallback(
    async (opts: { categoryId: string; query: string; offset: number; append: boolean }) => {
      onlineAbortRef.current?.abort();
      const ctrl = new AbortController();
      onlineAbortRef.current = ctrl;
      setOnlineLoading(true);
      setOnlineError('');
      try {
        const res = await fetchOnlineWallpapers({
          categoryId: opts.categoryId,
          query: opts.query,
          offset: opts.offset,
          limit: 16,
          signal: ctrl.signal,
        });
        setOnlineItems((prev) => {
          if (!opts.append) return res.items;
          const seen = new Set(prev.map((x) => x.fullUrl));
          return [...prev, ...res.items.filter((x) => !seen.has(x.fullUrl))];
        });
        setOnlineOffset(res.nextOffset);
        setOnlineLoadedOnce(true);
        if (res.items.length === 0 && !opts.append) {
          setOnlineError('No wide-screen photos matched that search. Try a broader word like "sunset", "skyline", or "ocean".');
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setOnlineError('Could not load online photos right now. You may be offline — all 16 bundled Offline HD wallpapers remain ready.');
      } finally {
        if (!ctrl.signal.aborted) {
          setOnlineLoading(false);
        }
      }
    },
    [],
  );

  // Lazy-fetch online wallpapers when user opens the Online Explorer tab
  useEffect(() => {
    if (galleryFilter === 'Online Explorer' && !onlineLoadedOnce && !onlineLoading) {
      loadOnlineWallpapers({
        categoryId: onlineCategoryId,
        query: activeOnlineQuery,
        offset: 0,
        append: false,
      });
    }
  }, [galleryFilter, onlineLoadedOnce, onlineLoading, onlineCategoryId, activeOnlineQuery, loadOnlineWallpapers]);

  useEffect(() => {
    return () => {
      onlineAbortRef.current?.abort();
    };
  }, []);

  const toggleFavorite = (fav: FavoriteWallpaper) => {
    setFavorites((prev) => {
      const exists = prev.some((x) => x.id === fav.id);
      const next = exists ? prev.filter((x) => x.id !== fav.id) : [fav, ...prev];
      saveFavoriteWallpapers(next);
      return next;
    });
  };

  const handleSurpriseMe = () => {
    if (galleryFilter === 'Online Explorer' && onlineItems.length > 0) {
      const pick = onlineItems[Math.floor(Math.random() * onlineItems.length)];
      updateDraft({
        backgroundKind: 'remote',
        remoteBackgroundUrl: pick.fullUrl,
        remoteBackgroundTitle: pick.title,
        remoteBackgroundCredit: pick.credit,
        bgOverlay: Math.min(draft.bgOverlay, 34),
        cardStyle: 'glass',
      });
      return;
    }
    const localPhotos = BACKGROUND_GALLERY.filter((b) => b.kind === 'image');
    const pool = localPhotos.filter((b) => b.id !== draft.backgroundId);
    const pick = (pool.length ? pool : localPhotos)[Math.floor(Math.random() * (pool.length || localPhotos.length))];
    updateDraft({
      backgroundKind: 'image',
      backgroundId: pick.id,
      bgOverlay: Math.min(draft.bgOverlay, 34),
      cardStyle: 'glass',
    });
  };

  // Sync draft when profile switches or external reset occurs
  useEffect(() => {
    setDraft(saved);
  }, [saved]);

  // Broadcast live preview across the entire app while user adjusts controls
  const isDirty = useMemo(() => !settingsEqual(draft, saved), [draft, saved]);

  useEffect(() => {
    if (isDirty) {
      setPreviewAppearance(draft);
    } else {
      setPreviewAppearance(null);
    }
  }, [draft, isDirty, setPreviewAppearance]);

  // Revert unsaved preview if user leaves without clicking Apply
  useEffect(() => {
    return () => {
      setPreviewAppearance(null);
    };
  }, [setPreviewAppearance]);

  const systemDetected = useMemo(() => resolveEffectiveMode('system'), []);
  const { effectiveMode, preset: activePreset, palette: activePalette } = useMemo(
    () => getResolvedPalette(draft),
    [draft],
  );
  const previewBg = useMemo(() => getResolvedBackgroundUrl(draft), [draft]);

  const filteredGallery = useMemo(() => {
    if (galleryFilter === 'All Offline') return BACKGROUND_GALLERY;
    if (galleryFilter === 'None' || galleryFilter === 'Online Explorer' || galleryFilter === 'Favorites') return [];
    return BACKGROUND_GALLERY.filter((item) => item.category === galleryFilter);
  }, [galleryFilter]);

  const updateDraft = (patch: Partial<AppearanceSettings>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleApply = () => {
    setAppearance(draft);
    setPreviewAppearance(null);
    pushToast({
      title: 'Appearance saved',
      detail: `${activePreset.name} (${effectiveMode === 'light' ? 'Light' : 'Dark'}) applied to your profile.`,
      tone: 'success',
    });
  };

  const handleApplyPresetNow = (presetId: AppearanceSettings['preset'], modeOverride?: ThemeMode) => {
    const presetObj = THEME_PRESETS.find((t) => t.id === presetId);
    const next: AppearanceSettings = {
      ...draft,
      preset: presetId,
      mode: modeOverride ?? (presetObj?.defaultMode ?? draft.mode),
    };
    setDraft(next);
    setAppearance(next);
    setPreviewAppearance(null);
    pushToast({
      title: `Theme applied: ${presetObj?.name || presetId}`,
      detail: `Switched to ${resolveEffectiveMode(next.mode) === 'light' ? 'Light' : 'Dark'} mode.`,
      tone: 'success',
    });
  };

  const handleDiscard = () => {
    setDraft(saved);
    setPreviewAppearance(null);
  };

  const handleResetAll = () => {
    resetAppearance();
    setDraft({ ...DEFAULT_APPEARANCE });
    setPreviewAppearance(null);
    setConfirmReset(false);
    pushToast({
      title: 'Appearance reset',
      detail: 'Restored Midnight Elite dark theme and default layout settings.',
      tone: 'info',
    });
  };

  const handleResetBackground = () => {
    updateDraft({
      backgroundKind: 'none',
      backgroundId: 'city_nairobi',
      customBackgroundDataUrl: undefined,
      remoteBackgroundUrl: undefined,
      remoteBackgroundTitle: undefined,
      remoteBackgroundCredit: undefined,
      bgBrightness: DEFAULT_APPEARANCE.bgBrightness,
      bgBlur: DEFAULT_APPEARANCE.bgBlur,
      bgOverlay: DEFAULT_APPEARANCE.bgOverlay,
    });
  };

  const handleApplyVividPreset = () => {
    updateDraft({
      backgroundKind: draft.backgroundKind === 'none' ? 'image' : draft.backgroundKind,
      backgroundId: draft.backgroundId || 'city_nairobi',
      cardStyle: 'glass',
      bgBrightness: 100,
      bgBlur: 0,
      bgOverlay: 28,
    });
    pushToast({
      title: 'Vivid Glass preview active',
      detail: 'Click Apply Changes to make your wallpaper shine across every screen.',
      tone: 'info',
    });
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError('');
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid JPG, PNG, or WebP image file.');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setUploadError('Image is larger than 12 MB. Please choose a smaller photo.');
      return;
    }
    setUploadBusy(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1280, 0.78);
      if (dataUrl.length > 2_400_000) {
        const smaller = await compressImageFileToDataUrl(file, 960, 0.65);
        updateDraft({ backgroundKind: 'upload', customBackgroundDataUrl: smaller });
      } else {
        updateDraft({ backgroundKind: 'upload', customBackgroundDataUrl: dataUrl });
      }
      pushToast({
        title: 'Custom photo loaded',
        detail: 'Previewing your image offline. Click Apply Changes to keep it.',
        tone: 'info',
      });
    } catch {
      setUploadError('Could not process that image. Try another JPG or PNG photo.');
    } finally {
      setUploadBusy(false);
    }
  };

  const hasPreviewBg = previewBg.kind !== 'none' && Boolean(previewBg.value);

  return (
    <div className="space-y-6 pb-8">
      <PageHeading
        kicker="APPEARANCE & PERSONALISATION CENTRE"
        title="Make It"
        emphasis="Yours"
        subtitle="Crafted dual-mode Light & Dark themes, 10 premium colour collections, offline-ready city & nature backgrounds, and comfort controls — persisted to your profile without changing KAROMO LABS branding."
        action={
          <div className="flex items-center gap-2">
            {isDirty ? (
              <>
                <button
                  type="button"
                  onClick={handleDiscard}
                  className="min-h-[40px] px-4 rounded-xl border border-white/15 text-xs font-medium text-[#FFF3E6] hover:bg-white/5 cursor-pointer"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  className="min-h-[40px] px-5 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" /> Apply Changes
                </button>
              </>
            ) : (
              <span className="min-h-[38px] px-3.5 rounded-xl border border-[#1FA34A]/40 bg-[#0B6B3A]/20 text-xs font-medium text-[#1FA34A] inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" /> Saved
              </span>
            )}
          </div>
        }
      />

      {/* Sticky Preview Notice Bar when unsaved changes exist */}
      {isDirty && (
        <div className="sticky top-16 z-20 kl-card gold-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-2.5 text-xs">
            <Eye className="w-4 h-4 text-[#D4A017] shrink-0" />
            <span className="text-[#FFF3E6]">
              <strong>Live Preview active:</strong> {activePreset.name} ·{' '}
              {draft.mode === 'system' ? `System (${effectiveMode})` : effectiveMode} mode
              {draft.backgroundKind !== 'none' ? ' · Custom background' : ''}. Nothing is saved until you click Apply.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDiscard}
              className="min-h-[36px] px-3.5 rounded-lg border border-white/15 text-xs text-[#FFF3E6]/80 hover:text-white cursor-pointer"
            >
              Discard Preview
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="min-h-[36px] px-4 rounded-lg gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" /> Apply Changes
            </button>
          </div>
        </div>
      )}

      {/* 1. Live Interactive Preview Panel */}
      <Card accent="gold" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#FFF3E6] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#D4A017]" /> Live Workspace Preview
            </h2>
            <p className="text-xs text-[#FFF3E6]/60">
              See how your figures, charts, cards, and buttons read before saving. Sample figures shown below.
            </p>
          </div>
          <span className="text-[11px] font-medium px-3 py-1 rounded-lg border border-white/10 bg-white/[0.04] text-[#D4A017]">
            {activePreset.name} · {effectiveMode === 'light' ? 'Light' : 'Dark'}
          </span>
        </div>

        {/* Mini App Mockup */}
        <div
          className="relative overflow-hidden rounded-2xl border p-4 sm:p-5"
          style={{
            backgroundColor: activePalette.bg,
            borderColor: activePalette.border,
          }}
        >
          {hasPreviewBg && (previewBg.kind === 'image' || previewBg.kind === 'upload' || previewBg.kind === 'remote') && (
            <img
              src={previewBg.value}
              alt="Background preview"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const fallback = getFallbackWallpaperSrc();
                if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
              }}
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              style={{
                filter: `brightness(${draft.bgBrightness}%) saturate(1.08) blur(${draft.bgBlur}px)`,
                transform: draft.bgBlur > 0 ? 'scale(1.06)' : undefined,
              }}
            />
          )}
          {hasPreviewBg && (previewBg.kind === 'gradient' || previewBg.kind === 'solid') && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: previewBg.value,
                filter: `brightness(${draft.bgBrightness}%) blur(${draft.bgBlur}px)`,
                transform: draft.bgBlur > 0 ? 'scale(1.06)' : undefined,
              }}
            />
          )}
          {hasPreviewBg && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundColor: `rgba(${activePalette.overlayRgb}, ${draft.bgOverlay / 100})`,
              }}
            />
          )}

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {/* Mock brand + balance */}
            <div
              className="md:col-span-2 p-4 border"
              style={{
                backgroundColor: `rgba(${activePalette.surfaceRgb}, ${
                  draft.cardStyle === 'glass'
                    ? hasPreviewBg
                      ? effectiveMode === 'light'
                        ? 0.62
                        : 0.50
                      : effectiveMode === 'light'
                      ? 0.92
                      : 0.88
                    : hasPreviewBg
                    ? effectiveMode === 'light'
                      ? 0.82
                      : 0.74
                    : 1
                })`,
                borderColor: activePalette.border,
                borderRadius: draft.corners === 'standard' ? '0.625rem' : '1rem',
                backdropFilter: draft.cardStyle === 'glass' ? 'blur(12px)' : undefined,
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5">
                  <SafeImage
                    src={ASSETS.logo}
                    alt="KAROMO LABS"
                    className="w-8 h-8 rounded-lg object-cover border"
                  />
                  <div>
                    <p
                      className="font-display text-sm font-bold leading-none"
                      style={{ color: activePalette.textHeading }}
                    >
                      KAROMO LABS
                    </p>
                    <p
                      className="text-[9px] font-semibold tracking-[0.16em] mt-0.5"
                      style={{ color: activePalette.accent }}
                    >
                      INVEST. GROW. LEAD.
                    </p>
                  </div>
                </div>
                <span
                  className="text-[10px] font-medium px-2 py-0.5 rounded-md border"
                  style={{
                    color: activePalette.textMuted,
                    borderColor: activePalette.border,
                  }}
                >
                  Sample Preview
                </span>
              </div>

              <p className="text-[11px]" style={{ color: activePalette.textMuted }}>
                Total Balance (KES)
              </p>
              <p
                className="font-mono-num text-2xl sm:text-3xl font-semibold mt-0.5"
                style={{ color: activePalette.textHeading }}
              >
                KSh 248,750
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <span
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold"
                  style={{
                    background: `linear-gradient(135deg, ${activePalette.accentSoft}, ${activePalette.accent})`,
                    color: activePalette.accentContrast,
                  }}
                >
                  + Add Income
                </span>
                <span
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
                  style={{
                    background: `linear-gradient(135deg, ${activePalette.positive}, ${activePalette.accentDeep})`,
                  }}
                >
                  Save Goal
                </span>
              </div>
            </div>

            {/* Mock metrics & bars */}
            <div
              className="p-4 border flex flex-col justify-between gap-3"
              style={{
                backgroundColor: `rgba(${activePalette.surfaceRgb}, ${
                  draft.cardStyle === 'glass'
                    ? hasPreviewBg
                      ? effectiveMode === 'light'
                        ? 0.62
                        : 0.50
                      : effectiveMode === 'light'
                      ? 0.92
                      : 0.88
                    : hasPreviewBg
                    ? effectiveMode === 'light'
                      ? 0.82
                      : 0.74
                    : 1
                })`,
                borderColor: activePalette.border,
                borderRadius: draft.corners === 'standard' ? '0.625rem' : '1rem',
                backdropFilter: draft.cardStyle === 'glass' ? 'blur(12px)' : undefined,
              }}
            >
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span style={{ color: activePalette.textMuted }}>Income</span>
                  <span className="font-mono-num font-semibold" style={{ color: activePalette.positive }}>
                    +KSh 120,000
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span style={{ color: activePalette.textMuted }}>Expenses</span>
                  <span className="font-mono-num font-semibold" style={{ color: activePalette.negative }}>
                    -KSh 48,500
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span style={{ color: activePalette.textMuted }}>Invested</span>
                  <span className="font-mono-num font-semibold" style={{ color: activePalette.accent }}>
                    KSh 35,000
                  </span>
                </div>
              </div>
              <div className="flex items-end gap-1.5 h-12 pt-1">
                {[42, 68, 54, 88, 72, 95].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t-md"
                    style={{
                      height: `${h}%`,
                      backgroundColor: i % 2 === 0 ? activePalette.positive : activePalette.accent,
                      opacity: i === 5 ? 1 : 0.78,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* 2. Light / Dark / System Mode Selector */}
      <Card className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#FFF3E6]">
            Appearance Mode
          </h2>
          <p className="text-xs text-[#FFF3E6]/60">
            Both Light and Dark modes are carefully designed for readability — never simply inverted.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              {
                id: 'dark' as ThemeMode,
                label: 'Dark Mode',
                desc: 'Calm, high-contrast surfaces for evening & OLED screens.',
                icon: <Moon className="w-5 h-5" />,
              },
              {
                id: 'light' as ThemeMode,
                label: 'Light Mode',
                desc: 'Crisp, warm ivory & white surfaces with deep ink contrast.',
                icon: <Sun className="w-5 h-5" />,
              },
              {
                id: 'system' as ThemeMode,
                label: 'System Default',
                desc: `Automatically matches your device (currently ${systemDetected}).`,
                icon: <Monitor className="w-5 h-5" />,
              },
            ]
          ).map((opt) => {
            const selected = draft.mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateDraft({ mode: opt.id })}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
                  selected
                    ? 'border-[#D4A017] bg-[#D4A017]/15'
                    : 'border-white/10 bg-[#050505]/40 hover:bg-white/[0.04]'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    selected
                      ? 'bg-[#D4A017]/20 text-[#D4A017]'
                      : 'bg-white/[0.05] text-[#FFF3E6]/65'
                  }`}
                >
                  {opt.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#FFF3E6] flex items-center gap-1.5">
                    {opt.label}
                    {selected && <Check className="w-3.5 h-3.5 text-[#D4A017]" />}
                  </p>
                  <p className="text-xs text-[#FFF3E6]/60 mt-0.5 leading-snug">{opt.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* 3. 10 Colourful Premium Themes Gallery */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#FFF3E6] flex items-center gap-2">
              <Palette className="w-5 h-5 text-[#D4A017]" /> Theme Gallery ({THEME_PRESETS.length})
            </h2>
            <p className="text-xs text-[#FFF3E6]/60">
              Tap Preview to try any theme across the entire app, or Apply to save it straight away.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {THEME_PRESETS.map((theme) => {
            const isSelected = draft.preset === theme.id;
            const isSaved = saved.preset === theme.id;
            const samplePal = effectiveMode === 'light' ? theme.light : theme.dark;

            return (
              <div
                key={theme.id}
                className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition-all ${
                  isSelected
                    ? 'border-[#D4A017] ring-1 ring-[#D4A017]/50'
                    : 'border-white/10 hover:border-white/25'
                }`}
              >
                {/* Mini Theme Card Visual */}
                <button
                  type="button"
                  onClick={() => updateDraft({ preset: theme.id })}
                  className="p-3 text-left cursor-pointer w-full"
                  style={{ backgroundColor: samplePal.bg }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1">
                      {theme.swatches.map((hex, idx) => (
                        <span
                          key={idx}
                          className="w-3.5 h-3.5 rounded-full border border-black/20"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <span
                      className="text-[9px] uppercase tracking-wider font-semibold"
                      style={{ color: samplePal.textMuted }}
                    >
                      {theme.defaultMode}
                    </span>
                  </div>

                  <div
                    className="rounded-lg p-2 border space-y-1.5"
                    style={{
                      backgroundColor: samplePal.surface,
                      borderColor: samplePal.border,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="text-[10px] font-semibold truncate"
                        style={{ color: samplePal.textHeading }}
                      >
                        Balance
                      </span>
                      <span
                        className="text-[10px] font-mono-num font-bold"
                        style={{ color: samplePal.accent }}
                      >
                        +12%
                      </span>
                    </div>
                    <div
                      className="h-1.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: samplePal.border }}
                    >
                      <div
                        className="h-full rounded-full w-3/4"
                        style={{ backgroundColor: samplePal.positive }}
                      />
                    </div>
                  </div>
                </button>

                {/* Theme Footer Info & Actions */}
                <div className="p-3 bg-[#0C0F0D] border-t border-white/[0.08] space-y-2">
                  <div>
                    <p className="text-xs font-semibold text-[#FFF3E6] flex items-center justify-between gap-1">
                      <span className="truncate">{theme.name}</span>
                      {isSaved && (
                        <span className="text-[10px] text-[#1FA34A] font-medium shrink-0">
                          Active
                        </span>
                      )}
                    </p>
                    <p className="text-[10px] text-[#FFF3E6]/55 mt-0.5 line-clamp-1">
                      {theme.summary}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateDraft({ preset: theme.id })}
                      className="min-h-[30px] rounded-lg border border-white/12 text-[11px] font-medium text-[#FFF3E6]/85 hover:bg-white/5 cursor-pointer"
                    >
                      {isSelected && !isSaved ? 'Previewing' : 'Preview'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyPresetNow(theme.id)}
                      className="min-h-[30px] rounded-lg gold-cta text-[11px] font-semibold cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 4. Background Gallery (16 Offline HD + Live Online Explorer via Wikimedia Commons + Favorites + Upload) */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#FFF3E6] flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[#D4A017]" /> Background Wallpaper Library
            </h2>
            <p className="text-xs text-[#FFF3E6]/65 max-w-2xl">
              16 built-in HD wallpapers work 100% offline inside your app. Open <strong className="text-[#E5BC4F]">Online Explorer</strong> to search thousands of freely-licensed scenic photographs live from Wikimedia Commons.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadPhoto}
              className="hidden"
            />
            <button
              type="button"
              onClick={handleApplyVividPreset}
              className="min-h-[38px] px-3.5 rounded-xl border border-[#D4A017]/50 bg-[#D4A017]/15 text-xs font-medium text-[#E5BC4F] hover:bg-[#D4A017]/25 flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" /> Vivid Glass
            </button>
            <button
              type="button"
              onClick={handleSurpriseMe}
              className="min-h-[38px] px-3.5 rounded-xl border border-white/15 text-xs font-medium text-[#FFF3E6]/85 hover:bg-white/[0.06] flex items-center gap-1.5 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5 text-[#D4A017]" /> Surprise Me
            </button>
            <button
              type="button"
              disabled={uploadBusy}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[38px] px-4 rounded-xl emerald-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              {uploadBusy ? 'Optimising...' : 'Upload Photo'}
            </button>
            <button
              type="button"
              onClick={handleResetBackground}
              className="min-h-[38px] px-3.5 rounded-xl border border-white/12 text-xs text-[#FFF3E6]/80 hover:bg-white/5 cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>

        {uploadError && (
          <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-400/35 rounded-xl p-3">
            {uploadError}
          </p>
        )}

        {/* Active Remote Wallpaper Summary Banner */}
        {draft.backgroundKind === 'remote' && draft.remoteBackgroundUrl && (
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#D4A017]/35 bg-[#D4A017]/10">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={draft.remoteBackgroundUrl}
                alt={draft.remoteBackgroundTitle || 'Selected online wallpaper'}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const fallback = getFallbackWallpaperSrc();
                  if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
                }}
                className="w-16 h-10 rounded-lg object-cover border border-white/15 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#FFF3E6] truncate">
                  {draft.remoteBackgroundTitle || 'Selected Online Wallpaper'}
                </p>
                <p className="text-[11px] text-[#FFF3E6]/65 truncate">
                  Online HD · {draft.remoteBackgroundCredit || 'Wikimedia Commons'}
                </p>
              </div>
            </div>
            <span className="text-[11px] font-medium text-[#E5BC4F] shrink-0">Active</span>
          </div>
        )}

        {/* Custom Uploaded Photo Preview Slot */}
        {draft.customBackgroundDataUrl && (
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#D4A017]/35 bg-[#D4A017]/10">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={draft.customBackgroundDataUrl}
                alt="Custom uploaded background"
                className="w-16 h-10 rounded-lg object-cover border border-white/15 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#FFF3E6]">Custom Uploaded Photo</p>
                <p className="text-[11px] text-[#FFF3E6]/60 truncate">
                  Compressed and saved locally for offline access.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => updateDraft({ backgroundKind: 'upload' })}
                className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                  draft.backgroundKind === 'upload'
                    ? 'gold-cta'
                    : 'border border-white/15 text-[#FFF3E6]'
                }`}
              >
                {draft.backgroundKind === 'upload' ? 'Selected' : 'Use'}
              </button>
              <button
                type="button"
                aria-label="Delete custom photo"
                onClick={() =>
                  updateDraft({
                    backgroundKind: draft.backgroundKind === 'upload' ? 'none' : draft.backgroundKind,
                    customBackgroundDataUrl: undefined,
                  })
                }
                className="min-w-[38px] min-h-[38px] rounded-lg border border-white/12 flex items-center justify-center text-[#FFF3E6]/60 hover:text-rose-300 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Collection Filter Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {GALLERY_FILTERS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setGalleryFilter(cat)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-medium border cursor-pointer transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                galleryFilter === cat
                  ? 'border-[#D4A017] bg-[#D4A017]/15 text-[#E5BC4F]'
                  : 'border-white/10 text-[#FFF3E6]/70 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              {cat === 'Online Explorer' && <Globe className="w-3.5 h-3.5" />}
              {cat === 'Favorites' && <Heart className="w-3.5 h-3.5" />}
              <span>
                {cat === 'Favorites' && favorites.length > 0 ? `Favorites (${favorites.length})` : cat}
              </span>
            </button>
          ))}
        </div>

        {galleryFilter === 'Online Explorer' ? (
          <div className="space-y-4">
            {/* Online Search Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setActiveOnlineQuery(onlineQueryInput.trim());
                loadOnlineWallpapers({
                  categoryId: onlineCategoryId,
                  query: onlineQueryInput.trim(),
                  offset: 0,
                  append: false,
                });
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[#FFF3E6]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={onlineQueryInput}
                  onChange={(e) => setOnlineQueryInput(e.target.value)}
                  placeholder="Search millions of real HD photos: aurora, Nairobi, ocean, supercar, mountains..."
                  className="w-full min-h-[42px] pl-10 pr-3 rounded-xl border border-white/15 bg-white/[0.04] text-xs sm:text-sm text-[#FFF3E6] placeholder:text-[#FFF3E6]/40"
                />
              </div>
              <button
                type="submit"
                disabled={onlineLoading}
                className="min-h-[42px] px-5 rounded-xl gold-cta text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                Search
              </button>
            </form>

            {/* 14 Rich Online Mood Categories */}
            <div className="flex overflow-x-auto gap-1.5 pb-1">
              {ONLINE_WALLPAPER_CATEGORIES.map((cat) => {
                const active = !activeOnlineQuery && onlineCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setOnlineCategoryId(cat.id);
                      setOnlineQueryInput('');
                      setActiveOnlineQuery('');
                      loadOnlineWallpapers({
                        categoryId: cat.id,
                        query: '',
                        offset: 0,
                        append: false,
                      });
                    }}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'border-[#1FA34A]/65 bg-[#0B6B3A]/30 text-[#FFF3E6]'
                        : 'border-white/10 text-[#FFF3E6]/65 hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {onlineError && (
              <div className="p-4 rounded-xl border border-amber-400/35 bg-amber-500/10 text-xs text-amber-200">
                {onlineError}
              </div>
            )}

            {onlineLoading && onlineItems.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-[#FFF3E6]/65">
                <Loader2 className="w-6 h-6 animate-spin text-[#D4A017]" />
                Searching live freely-licensed HD photography...
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {onlineItems.map((item) => {
                    const selected =
                      draft.backgroundKind === 'remote' && draft.remoteBackgroundUrl === item.fullUrl;
                    const isFav = favorites.some((f) => f.id === item.id);
                    return (
                      <div
                        key={item.id}
                        className={`group rounded-xl overflow-hidden border transition-all ${
                          selected
                            ? 'border-[#D4A017] ring-1 ring-[#D4A017]/50'
                            : 'border-white/10 hover:border-white/30'
                        }`}
                      >
                        <div className="relative aspect-[16/10] bg-black/35 overflow-hidden">
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft({
                                backgroundKind: 'remote',
                                remoteBackgroundUrl: item.fullUrl,
                                remoteBackgroundTitle: item.title,
                                remoteBackgroundCredit: item.credit,
                                cardStyle: 'glass',
                                bgOverlay: draft.bgOverlay > 45 ? 32 : draft.bgOverlay,
                              })
                            }
                            className="w-full h-full block cursor-pointer"
                            aria-label={`Preview ${item.title}`}
                          >
                            <img
                              src={item.thumbUrl}
                              alt={item.title}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </button>
                          <button
                            type="button"
                            aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
                            onClick={() =>
                              toggleFavorite({
                                id: item.id,
                                kind: 'remote',
                                label: item.title,
                                src: item.fullUrl,
                                thumbUrl: item.thumbUrl,
                                credit: item.credit,
                                category: item.category,
                              })
                            }
                            className={`absolute top-2 left-2 w-7 h-7 rounded-full flex items-center justify-center border cursor-pointer transition-colors ${
                              isFav
                                ? 'bg-rose-600/90 border-rose-400 text-white'
                                : 'bg-black/55 border-white/20 text-white/80 hover:text-white'
                            }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                          </button>
                          {selected && (
                            <span className="absolute top-2 right-2 w-6 h-6 rounded-full gold-cta flex items-center justify-center shadow pointer-events-none">
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                        <div className="p-2.5 bg-white/[0.03]">
                          <p className="text-xs font-medium text-[#FFF3E6] truncate">{item.title}</p>
                          <p className="text-[10px] text-[#FFF3E6]/55 truncate">
                            Online HD · {item.width}×{item.height}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {onlineOffset !== null && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2">
                    <p className="text-[11px] text-[#FFF3E6]/50">
                      Source: Wikimedia Commons (freely-licensed photography) · Loaded {onlineItems.length} photos
                    </p>
                    <button
                      type="button"
                      disabled={onlineLoading}
                      onClick={() =>
                        loadOnlineWallpapers({
                          categoryId: onlineCategoryId,
                          query: activeOnlineQuery,
                          offset: onlineOffset,
                          append: true,
                        })
                      }
                      className="min-h-[40px] px-5 rounded-xl border border-[#D4A017]/50 bg-[#D4A017]/15 text-xs font-semibold text-[#E5BC4F] hover:bg-[#D4A017]/25 inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {onlineLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Load More Photos
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        ) : galleryFilter === 'Favorites' ? (
          favorites.length === 0 ? (
            <div className="p-8 rounded-xl border border-white/10 bg-white/[0.02] text-center space-y-2">
              <Heart className="w-7 h-7 text-[#D4A017] mx-auto" />
              <p className="text-sm font-medium text-[#FFF3E6]">No favorite wallpapers saved yet</p>
              <p className="text-xs text-[#FFF3E6]/60 max-w-md mx-auto">
                Tap the heart icon on any Offline HD photo or Online Explorer wallpaper to bookmark it here for quick switching.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {favorites.map((fav) => {
                const selected =
                  fav.kind === 'remote'
                    ? draft.backgroundKind === 'remote' && draft.remoteBackgroundUrl === fav.src
                    : draft.backgroundKind === 'image' && draft.backgroundId === fav.id;
                return (
                  <div
                    key={fav.id}
                    className={`group rounded-xl overflow-hidden border transition-all ${
                      selected
                        ? 'border-[#D4A017] ring-1 ring-[#D4A017]/50'
                        : 'border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="relative aspect-[16/10] bg-black/30 overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          fav.kind === 'remote'
                            ? updateDraft({
                                backgroundKind: 'remote',
                                remoteBackgroundUrl: fav.src,
                                remoteBackgroundTitle: fav.label,
                                remoteBackgroundCredit: fav.credit,
                              })
                            : updateDraft({ backgroundKind: 'image', backgroundId: fav.id })
                        }
                        className="w-full h-full block cursor-pointer"
                      >
                        <img
                          src={fav.thumbUrl}
                          alt={fav.label}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove favorite"
                        onClick={() => toggleFavorite(fav)}
                        className="absolute top-2 left-2 w-7 h-7 rounded-full bg-rose-600/90 border border-rose-400 text-white flex items-center justify-center cursor-pointer"
                      >
                        <Heart className="w-3.5 h-3.5 fill-current" />
                      </button>
                      {selected && (
                        <span className="absolute top-2 right-2 w-6 h-6 rounded-full gold-cta flex items-center justify-center shadow pointer-events-none">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="p-2.5 bg-white/[0.03]">
                      <p className="text-xs font-medium text-[#FFF3E6] truncate">{fav.label}</p>
                      <p className="text-[10px] text-[#FFF3E6]/55 truncate">
                        {fav.kind === 'remote' ? 'Online HD' : 'Offline HD'} · {fav.category}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : galleryFilter === 'None' ? (
          <div className="p-6 rounded-xl border border-white/10 bg-[#050505]/30 text-center space-y-2">
            <p className="text-sm font-medium text-[#FFF3E6]">Solid Theme Surface (No Photo Background)</p>
            <p className="text-xs text-[#FFF3E6]/60">
              Fastest rendering for low-end Android phones and maximum reading focus.
            </p>
            <button
              type="button"
              onClick={() => updateDraft({ backgroundKind: 'none' })}
              className={`mt-2 min-h-[38px] px-5 rounded-xl text-xs font-semibold cursor-pointer ${
                draft.backgroundKind === 'none'
                  ? 'border border-[#1FA34A]/50 bg-[#0B6B3A]/25 text-[#1FA34A]'
                  : 'gold-cta'
              }`}
            >
              {draft.backgroundKind === 'none' ? 'Selected' : 'Use Clean Theme Background'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {filteredGallery.map((bg) => {
              const selected =
                draft.backgroundKind === bg.kind && draft.backgroundId === bg.id;
              const isFav = favorites.some((f) => f.id === bg.id);
              return (
                <div
                  key={bg.id}
                  className={`group rounded-xl overflow-hidden border text-left transition-all ${
                    selected
                      ? 'border-[#D4A017] ring-1 ring-[#D4A017]/50'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="relative aspect-[16/10] bg-black/30 overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft({
                          backgroundKind: bg.kind,
                          backgroundId: bg.id,
                          cardStyle: bg.kind === 'image' ? 'glass' : draft.cardStyle,
                          bgOverlay: bg.kind === 'image' && draft.bgOverlay > 48 ? 30 : draft.bgOverlay,
                        })
                      }
                      className="w-full h-full block cursor-pointer"
                      aria-label={`Preview ${bg.label}`}
                    >
                      {bg.kind === 'image' ? (
                        <img
                          src={bg.src}
                          alt={bg.label}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full" style={{ background: bg.src }} />
                      )}
                    </button>
                    {bg.kind === 'image' && (
                      <button
                        type="button"
                        aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
                        onClick={() =>
                          toggleFavorite({
                            id: bg.id,
                            kind: 'image',
                            label: bg.label,
                            src: bg.src,
                            thumbUrl: bg.src,
                            credit: bg.credit,
                            category: bg.category,
                          })
                        }
                        className={`absolute top-2 left-2 w-7 h-7 rounded-full flex items-center justify-center border cursor-pointer transition-colors ${
                          isFav
                            ? 'bg-rose-600/90 border-rose-400 text-white'
                            : 'bg-black/50 border-white/20 text-white/80 hover:text-white'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                    )}
                    {selected && (
                      <span className="absolute top-2 right-2 w-6 h-6 rounded-full gold-cta flex items-center justify-center shadow pointer-events-none">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                  <div className="p-2.5 bg-white/[0.03]">
                    <p className="text-xs font-medium text-[#FFF3E6] truncate">{bg.label}</p>
                    <p className="text-[10px] text-[#FFF3E6]/55 truncate">
                      {bg.kind === 'image' ? 'Offline HD · ' : ''}
                      {bg.category}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Background Adjustment Sliders */}
        <div className="pt-4 border-t border-white/[0.08] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#FFF3E6] flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#D4A017]" /> Background Adjustments
            </h3>
            {draft.backgroundKind !== 'none' && draft.bgOverlay > 55 && (
              <span className="text-[11px] text-[#E5BC4F]">
                Tip: Lower overlay tint to 20%–35% to make your wallpaper stand out vividly.
              </span>
            )}
            {draft.backgroundKind !== 'none' && draft.bgOverlay < 15 && (
              <span className="text-[11px] text-amber-300">
                Tip: Keeping overlay around 20%–35% balances vivid photos with crisp text contrast.
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#FFF3E6]/75">Brightness</span>
                <span className="font-mono-num text-[#D4A017]">{draft.bgBrightness}%</span>
              </div>
              <input
                type="range"
                min={35}
                max={130}
                value={draft.bgBrightness}
                onChange={(e) => updateDraft({ bgBrightness: Number(e.target.value) })}
                className="w-full accent-[#D4A017]"
              />
            </label>

            <label className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#FFF3E6]/75">Soft Blur</span>
                <span className="font-mono-num text-[#D4A017]">{draft.bgBlur}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                value={draft.bgBlur}
                onChange={(e) => updateDraft({ bgBlur: Number(e.target.value) })}
                className="w-full accent-[#D4A017]"
              />
            </label>

            <label className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#FFF3E6]/75">Readability Overlay Tint</span>
                <span className="font-mono-num text-[#D4A017]">{draft.bgOverlay}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={95}
                value={draft.bgOverlay}
                onChange={(e) => updateDraft({ bgOverlay: Number(e.target.value) })}
                className="w-full accent-[#1FA34A]"
              />
            </label>
          </div>
        </div>
      </Card>

      {/* 5. Personalisation Controls: Accent, Cards, Corners, Density, Animations */}
      <Card className="space-y-5">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#FFF3E6] flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#D4A017]" /> Interface Personalisation
          </h2>
          <p className="text-xs text-[#FFF3E6]/60">
            Fine-tune highlights, card surfaces, spacing, and motion comfort for your device.
          </p>
        </div>

        {/* Accent Swatches */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#FFF3E6]/75">Accent Colour Override</p>
          <div className="flex flex-wrap gap-2">
            {ACCENT_OPTIONS.map((opt) => {
              const selected = draft.accent === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateDraft({ accent: opt.id })}
                  className={`min-h-[38px] px-3 rounded-xl border text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors ${
                    selected
                      ? 'border-[#D4A017] bg-[#D4A017]/15 text-[#FFF3E6]'
                      : 'border-white/10 text-[#FFF3E6]/70 hover:bg-white/[0.04]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                    style={{ background: opt.swatch }}
                  />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card Style */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#FFF3E6]/75">Card Appearance</p>
            <div className="grid grid-cols-1 gap-1.5">
              {(
                [
                  ['solid', 'Solid & Crisp'],
                  ['glass', 'Frosted Glass'],
                  ['bordered', 'Minimal Bordered'],
                ] as [CardStyle, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateDraft({ cardStyle: id })}
                  className={`min-h-[38px] px-3 rounded-xl border text-xs font-medium text-left flex items-center justify-between cursor-pointer ${
                    draft.cardStyle === id
                      ? 'border-[#D4A017] bg-[#D4A017]/15 text-[#FFF3E6]'
                      : 'border-white/10 text-[#FFF3E6]/70 hover:bg-white/[0.04]'
                  }`}
                >
                  <span>{label}</span>
                  {draft.cardStyle === id && <Check className="w-3.5 h-3.5 text-[#D4A017]" />}
                </button>
              ))}
            </div>
          </div>

          {/* Corners */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#FFF3E6]/75">Corner Style</p>
            <div className="grid grid-cols-1 gap-1.5">
              {(
                [
                  ['rounded', 'Rounded Corners'],
                  ['standard', 'Standard Clean Corners'],
                ] as [CornerStyle, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateDraft({ corners: id })}
                  className={`min-h-[38px] px-3 rounded-xl border text-xs font-medium text-left flex items-center justify-between cursor-pointer ${
                    draft.corners === id
                      ? 'border-[#D4A017] bg-[#D4A017]/15 text-[#FFF3E6]'
                      : 'border-white/10 text-[#FFF3E6]/70 hover:bg-white/[0.04]'
                  }`}
                >
                  <span>{label}</span>
                  {draft.corners === id && <Check className="w-3.5 h-3.5 text-[#D4A017]" />}
                </button>
              ))}
            </div>
          </div>

          {/* Layout Density */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#FFF3E6]/75">Layout Spacing</p>
            <div className="grid grid-cols-1 gap-1.5">
              {(
                [
                  ['comfortable', 'Comfortable'],
                  ['compact', 'Compact (More Data)'],
                ] as [DensityMode, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateDraft({ density: id })}
                  className={`min-h-[38px] px-3 rounded-xl border text-xs font-medium text-left flex items-center justify-between cursor-pointer ${
                    draft.density === id
                      ? 'border-[#D4A017] bg-[#D4A017]/15 text-[#FFF3E6]'
                      : 'border-white/10 text-[#FFF3E6]/70 hover:bg-white/[0.04]'
                  }`}
                >
                  <span>{label}</span>
                  {draft.density === id && <Check className="w-3.5 h-3.5 text-[#D4A017]" />}
                </button>
              ))}
            </div>
          </div>

          {/* Motion */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#FFF3E6]/75">Animation Preference</p>
            <div className="grid grid-cols-1 gap-1.5">
              {(
                [
                  ['standard', 'Standard Smooth'],
                  ['reduced', 'Reduced (Battery Saver)'],
                ] as [AnimationMode, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateDraft({ motion: id })}
                  className={`min-h-[38px] px-3 rounded-xl border text-xs font-medium text-left flex items-center justify-between cursor-pointer ${
                    draft.motion === id
                      ? 'border-[#D4A017] bg-[#D4A017]/15 text-[#FFF3E6]'
                      : 'border-white/10 text-[#FFF3E6]/70 hover:bg-white/[0.04]'
                  }`}
                >
                  <span>{label}</span>
                  {draft.motion === id && <Check className="w-3.5 h-3.5 text-[#D4A017]" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* 6. Reset Appearance & Save Bar */}
      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#FFF3E6]">
            Reset Appearance to Default
          </h3>
          <p className="text-xs text-[#FFF3E6]/60">
            Restores KAROMO LABS Midnight Elite (Dark Mode) with Nairobi Skyline wallpaper, frosted glass cards, and standard spacing. Your financial data is never affected.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[40px] px-4 rounded-xl border border-white/15 text-xs font-medium text-[#FFF3E6]/85 hover:bg-white/5 flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Appearance
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] px-3.5 rounded-xl border border-white/15 text-xs text-[#FFF3E6]/70 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetAll}
                className="min-h-[40px] px-4 rounded-xl bg-rose-600 text-xs font-semibold text-white cursor-pointer"
              >
                Confirm Reset
              </button>
            </>
          )}

          {isDirty && (
            <button
              type="button"
              onClick={handleApply}
              className="min-h-[40px] px-5 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" /> Apply Changes
            </button>
          )}
        </div>
      </Card>
    </div>
  );
}
