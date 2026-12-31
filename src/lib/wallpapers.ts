import { apiUrl, hasReachableApiOrigin } from './runtime';

export interface OnlineWallpaper {
  id: string;
  title: string;
  thumbUrl: string;
  fullUrl: string;
  width: number;
  height: number;
  category: string;
  credit: string;
  pageUrl: string;
}

export interface WallpaperCategoryDef {
  id: string;
  label: string;
  query: string;
  description: string;
}

export const ONLINE_WALLPAPER_CATEGORIES: WallpaperCategoryDef[] = [
  { id: 'featured', label: 'Trending', query: 'dramatic landscape sunset nature photography', description: 'Curated scenic horizons & golden light' },
  { id: 'skylines', label: 'Global Cities', query: 'city skyline night twilight architecture', description: 'World capitals, towers & reflections' },
  { id: 'africa', label: 'African Gems', query: 'Kenya Nairobi Mombasa savanna Mount Kilimanjaro sunset', description: 'East & Southern Africa beauty' },
  { id: 'mountains', label: 'Mountains', query: 'alpine mountain peak sunrise lake reflection', description: 'Snowy summits & crisp ridges' },
  { id: 'ocean', label: 'Ocean & Beaches', query: 'tropical beach turquoise ocean coast aerial', description: 'Islands, coves & coastal waves' },
  { id: 'aurora', label: 'Space & Aurora', query: 'aurora borealis milky way night sky stars', description: 'Northern lights & deep cosmos' },
  { id: 'architecture', label: 'Architecture', query: 'modern glass skyscraper atrium luxury architecture', description: 'Contemporary geometry & interiors' },
  { id: 'wildlife', label: 'Wildlife', query: 'African lion elephant giraffe wildlife safari', description: 'Majestic wild encounters' },
  { id: 'sunsets', label: 'Sunsets & Skies', query: 'colorful sunset clouds horizon dramatic sky', description: 'Warm dusk & golden hour skies' },
  { id: 'waterfalls', label: 'Forests & Falls', query: 'waterfall misty evergreen forest canyon nature', description: 'Emerald canopies & rushing water' },
  { id: 'luxury_cars', label: 'Supercars', query: 'luxury sports car supercar exterior photography', description: 'Sleek automotive engineering' },
  { id: 'interiors', label: 'Luxury Spaces', query: 'luxury modern hotel pool villa architecture night', description: 'Dream homes, pools & lounges' },
  { id: 'night', label: 'Night Lights', query: 'tokyo paris london night city lights reflection', description: 'Evening boulevards & city glow' },
  { id: 'minimal', label: 'Minimal & Zen', query: 'desert sand dunes minimalist mist lake calm', description: 'Quiet tones for focused reading' },
];

export interface WallpaperSearchResult {
  items: OnlineWallpaper[];
  nextOffset: number | null;
  source: 'Wikimedia Commons';
  usedDirectFallback?: boolean;
}

const EXCLUDED_TITLE_RE =
  /\b(map|locator|coat of arms|flag of|logo|icon|seal|diagram|chart|graph|blueprint|floor ?plan|stamp|coin|banknote|currency|signature|portrait of|mugshot|newspaper|book|manuscript|poster|pamphlet|document|screenshot|plaque|grave|cemetery|war|battle|soldier|wreck|accident|protest|sketch|drawing|svg|vector)\b/i;

function cleanCommonsTitle(rawTitle: string): string {
  return rawTitle
    .replace(/^File:/i, '')
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s*\([^)]{1,40}\)\s*$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 64);
}

interface CommonsPage {
  pageid?: number;
  title?: string;
  index?: number;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    width?: number;
    height?: number;
    mime?: string;
    descriptionurl?: string;
    extmetadata?: {
      Artist?: { value?: string };
      LicenseShortName?: { value?: string };
    };
  }>;
}

function stripHtml(value?: string): string {
  if (!value) return '';
  return value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function parseCommonsResponse(
  payload: { query?: { pages?: Record<string, CommonsPage> }; continue?: { gsroffset?: number } },
  categoryLabel: string,
): WallpaperSearchResult {
  const pages = Object.values(payload?.query?.pages || {});
  pages.sort((a, b) => (a.index ?? 0) - (b.index ?? 0));

  const items: OnlineWallpaper[] = [];
  const seen = new Set<string>();

  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info || !page.title) continue;
    const mime = info.mime || '';
    if (!/^image\/(jpeg|webp|png)$/i.test(mime)) continue;
    if (EXCLUDED_TITLE_RE.test(page.title)) continue;

    const w = info.width || 0;
    const h = info.height || 0;
    if (w < 960 || h < 540) continue;
    const ratio = w / h;
    // Prefer landscape / wide-screen friendly wallpapers
    if (ratio < 1.1 || ratio > 2.6) continue;

    const fullUrl = info.thumburl || info.url || '';
    if (!fullUrl || !/^https:\/\//i.test(fullUrl)) continue;
    if (seen.has(fullUrl)) continue;
    seen.add(fullUrl);

    const thumbUrl = fullUrl.replace(/\/\d+px-/, '/640px-');
    const artist = stripHtml(info.extmetadata?.Artist?.value).slice(0, 40);
    const license = stripHtml(info.extmetadata?.LicenseShortName?.value).slice(0, 24);
    const creditParts = [artist || 'Wikimedia Commons', license].filter(Boolean);

    items.push({
      id: `wm_${page.pageid ?? items.length}`,
      title: cleanCommonsTitle(page.title) || categoryLabel,
      thumbUrl: thumbUrl || fullUrl,
      fullUrl,
      width: w,
      height: h,
      category: categoryLabel,
      credit: creditParts.join(' · '),
      pageUrl: info.descriptionurl || 'https://commons.wikimedia.org',
    });
  }

  return {
    items,
    nextOffset: typeof payload?.continue?.gsroffset === 'number' ? payload.continue.gsroffset : null,
    source: 'Wikimedia Commons',
  };
}

async function fetchDirectFromCommons(
  searchQuery: string,
  categoryLabel: string,
  offset: number,
  limit: number,
  signal?: AbortSignal,
): Promise<WallpaperSearchResult> {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: String(Math.min(40, Math.max(12, limit * 2))),
    gsroffset: String(Math.max(0, offset)),
    gsrsearch: `${searchQuery} filetype:bitmap`,
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '1280',
  });

  const resp = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
    signal,
  });
  if (!resp.ok) {
    throw new Error(`Photo library returned HTTP ${resp.status}.`);
  }
  const json = await resp.json();
  const parsed = parseCommonsResponse(json, categoryLabel);
  return { ...parsed, usedDirectFallback: true };
}

export async function fetchOnlineWallpapers({
  query,
  categoryId,
  offset = 0,
  limit = 16,
  signal,
}: {
  query?: string;
  categoryId?: string;
  offset?: number;
  limit?: number;
  signal?: AbortSignal;
}): Promise<WallpaperSearchResult> {
  const cat = ONLINE_WALLPAPER_CATEGORIES.find((c) => c.id === categoryId) || ONLINE_WALLPAPER_CATEGORIES[0];
  const effectiveQuery = query && query.trim().length >= 2 ? query.trim() : cat.query;
  const label = query && query.trim().length >= 2 ? query.trim() : cat.label;

  // Prefer server proxy when reachable (caches results, keeps headers tidy)
  if (hasReachableApiOrigin()) {
    try {
      const qs = new URLSearchParams({
        q: effectiveQuery,
        category: label,
        offset: String(Math.max(0, offset)),
        limit: String(limit),
      });
      const resp = await fetch(apiUrl(`/api/wallpapers?${qs.toString()}`), { signal });
      if (resp.ok) {
        const data = (await resp.json()) as WallpaperSearchResult;
        if (Array.isArray(data.items) && data.items.length > 0) {
          return data;
        }
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') throw err;
      // Fall through to direct CORS Wikimedia Commons call
    }
  }

  return fetchDirectFromCommons(effectiveQuery, label, offset, limit, signal);
}

// ── Saved Wallpaper Favorites (localStorage) ──
export interface FavoriteWallpaper {
  id: string;
  kind: 'image' | 'remote';
  label: string;
  src: string;
  thumbUrl: string;
  credit: string;
  category: string;
}

const FAV_KEY = 'karomo_wallpaper_favorites_v1';

export function loadFavoriteWallpapers(): FavoriteWallpaper[] {
  try {
    const raw = window.localStorage.getItem(FAV_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => x && x.id && x.src) : [];
  } catch {
    return [];
  }
}

export function saveFavoriteWallpapers(list: FavoriteWallpaper[]): void {
  try {
    window.localStorage.setItem(FAV_KEY, JSON.stringify(list.slice(0, 120)));
  } catch {
    // Ignore storage quota issues gracefully
  }
}
