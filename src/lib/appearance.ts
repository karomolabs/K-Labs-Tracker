import bgNairobi from '../assets/images/bg_nairobi_skyline_1798646047571.jpg';
import bgMombasa from '../assets/images/bg_mombasa_coast_1798646049266.jpg';
import bgDubai from '../assets/images/bg_dubai_night_1798646047836.jpg';
import bgNewYork from '../assets/images/bg_newyork_skyline_1798646047069.jpg';
import bgLondon from '../assets/images/bg_london_skyline_1798646075519.jpg';
import bgSingapore from '../assets/images/bg_singapore_marina_1798646075144.jpg';
import bgTokyo from '../assets/images/bg_tokyo_night_1798646074559.jpg';
import bgParis from '../assets/images/bg_paris_dusk_1798646075724.jpg';
import bgCapeTown from '../assets/images/bg_capetown_coast_1798646075885.jpg';
import bgModernArch from '../assets/images/bg_modern_arch_1798646095017.jpg';
import bgMountains from '../assets/images/bg_mountains_sunrise_1798646094551.jpg';
import bgAbstractLuxury from '../assets/images/bg_abstract_luxury_1798646093976.jpg';
import bgForestNature from '../assets/images/bg_forest_nature_1798646093919.jpg';
import heroDiani from '../assets/images/hero_diani_travel_1798633572249.jpg';
import heroDreamHouse from '../assets/images/hero_dream_house_1798633573000.jpg';
import heroWealthBanner from '../assets/images/hero_wealth_banner_1798633572604.jpg';

import type {
  AccentId,
  AppearanceSettings,
  ThemeMode,
  ThemePresetId,
} from '../types/finance';

export interface ThemePalette {
  bg: string;
  shell: string;
  surface: string;
  surfaceAlt: string;
  inputBg: string;
  text: string;
  textHeading: string;
  textMuted: string;
  border: string;
  accent: string;
  accentSoft: string;
  accentDeep: string;
  accentContrast: string;
  positive: string;
  negative: string;
  overlayRgb: string; // e.g. "5, 5, 5"
  surfaceRgb: string; // e.g. "12, 15, 13"
}

export interface ThemePreset {
  id: ThemePresetId;
  name: string;
  summary: string;
  defaultMode: 'dark' | 'light';
  swatches: [string, string, string];
  dark: ThemePalette;
  light: ThemePalette;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'midnight_elite',
    name: 'Midnight Elite',
    summary: 'Black, emerald green and metallic gold.',
    defaultMode: 'dark',
    swatches: ['#050505', '#1FA34A', '#D4A017'],
    dark: {
      bg: '#050505',
      shell: '#080B09',
      surface: '#0C0F0D',
      surfaceAlt: '#121714',
      inputBg: '#050505',
      text: '#FFF3E6',
      textHeading: '#FFFFFF',
      textMuted: 'rgba(255, 243, 230, 0.64)',
      border: 'rgba(255, 255, 255, 0.09)',
      accent: '#D4A017',
      accentSoft: '#E5BC4F',
      accentDeep: '#0B6B3A',
      accentContrast: '#050505',
      positive: '#1FA34A',
      negative: '#F06A78',
      overlayRgb: '5, 5, 5',
      surfaceRgb: '12, 15, 13',
    },
    light: {
      bg: '#F4F3EE',
      shell: '#ECEAE3',
      surface: '#FFFFFF',
      surfaceAlt: '#F8F7F3',
      inputBg: '#FFFFFF',
      text: '#1B211E',
      textHeading: '#0B120E',
      textMuted: '#535D57',
      border: 'rgba(11, 18, 14, 0.12)',
      accent: '#A4780B',
      accentSoft: '#8A6305',
      accentDeep: '#0B6B3A',
      accentContrast: '#FFFFFF',
      positive: '#0B6B3A',
      negative: '#C22F42',
      overlayRgb: '244, 243, 238',
      surfaceRgb: '255, 255, 255',
    },
  },
  {
    id: 'elegant_light',
    name: 'Elegant Light',
    summary: 'Ivory, white, emerald and gold.',
    defaultMode: 'light',
    swatches: ['#FAF7F0', '#0B6B3A', '#B88912'],
    dark: {
      bg: '#0E1210',
      shell: '#121815',
      surface: '#171E1B',
      surfaceAlt: '#1E2723',
      inputBg: '#0E1210',
      text: '#FAF7F0',
      textHeading: '#FFFFFF',
      textMuted: 'rgba(250, 247, 240, 0.66)',
      border: 'rgba(250, 247, 240, 0.1)',
      accent: '#D4A017',
      accentSoft: '#ECC763',
      accentDeep: '#0F7B43',
      accentContrast: '#0B120E',
      positive: '#27B858',
      negative: '#F0717F',
      overlayRgb: '14, 18, 16',
      surfaceRgb: '23, 30, 27',
    },
    light: {
      bg: '#FAF7F0',
      shell: '#F2EDE2',
      surface: '#FFFFFF',
      surfaceAlt: '#FBF9F4',
      inputBg: '#FFFFFF',
      text: '#1C221F',
      textHeading: '#0E1511',
      textMuted: '#58605A',
      border: 'rgba(28, 34, 31, 0.12)',
      accent: '#9F740B',
      accentSoft: '#8A6305',
      accentDeep: '#0B6B3A',
      accentContrast: '#FFFFFF',
      positive: '#0B6B3A',
      negative: '#BD2E3E',
      overlayRgb: '250, 247, 240',
      surfaceRgb: '255, 255, 255',
    },
  },
  {
    id: 'royal_blue',
    name: 'Royal Blue',
    summary: 'Deep navy, sapphire blue and silver.',
    defaultMode: 'dark',
    swatches: ['#091224', '#2563EB', '#CBD5E1'],
    dark: {
      bg: '#070E1D',
      shell: '#0A1428',
      surface: '#0F1B33',
      surfaceAlt: '#152442',
      inputBg: '#070E1D',
      text: '#E6EEF8',
      textHeading: '#FFFFFF',
      textMuted: 'rgba(203, 213, 225, 0.68)',
      border: 'rgba(148, 163, 184, 0.16)',
      accent: '#60A5FA',
      accentSoft: '#93C5FD',
      accentDeep: '#1D4ED8',
      accentContrast: '#070E1D',
      positive: '#22C55E',
      negative: '#F87171',
      overlayRgb: '7, 14, 29',
      surfaceRgb: '15, 27, 51',
    },
    light: {
      bg: '#F1F5FB',
      shell: '#E4ECF7',
      surface: '#FFFFFF',
      surfaceAlt: '#F7FAFE',
      inputBg: '#FFFFFF',
      text: '#162338',
      textHeading: '#0B1628',
      textMuted: '#4E5E76',
      border: 'rgba(22, 35, 56, 0.12)',
      accent: '#1D4ED8',
      accentSoft: '#1E40AF',
      accentDeep: '#1E3A8A',
      accentContrast: '#FFFFFF',
      positive: '#15803D',
      negative: '#B91C1C',
      overlayRgb: '241, 245, 251',
      surfaceRgb: '255, 255, 255',
    },
  },
  {
    id: 'emerald_luxury',
    name: 'Emerald Luxury',
    summary: 'Deep green, bright emerald and gold.',
    defaultMode: 'dark',
    swatches: ['#051A11', '#1FA34A', '#E5BC4F'],
    dark: {
      bg: '#04140D',
      shell: '#061D13',
      surface: '#092619',
      surfaceAlt: '#0E3323',
      inputBg: '#04140D',
      text: '#EEF8F2',
      textHeading: '#FFFFFF',
      textMuted: 'rgba(214, 239, 224, 0.68)',
      border: 'rgba(52, 211, 153, 0.16)',
      accent: '#E5BC4F',
      accentSoft: '#F2D27A',
      accentDeep: '#0B6B3A',
      accentContrast: '#04140D',
      positive: '#34D399',
      negative: '#F87171',
      overlayRgb: '4, 20, 13',
      surfaceRgb: '9, 38, 25',
    },
    light: {
      bg: '#EEF7F2',
      shell: '#E0EFE6',
      surface: '#FFFFFF',
      surfaceAlt: '#F5FBF7',
      inputBg: '#FFFFFF',
      text: '#102A1D',
      textHeading: '#071D12',
      textMuted: '#466153',
      border: 'rgba(16, 42, 29, 0.12)',
      accent: '#0B6B3A',
      accentSoft: '#9D7309',
      accentDeep: '#07542D',
      accentContrast: '#FFFFFF',
      positive: '#0B6B3A',
      negative: '#BE2B3B',
      overlayRgb: '238, 247, 242',
      surfaceRgb: '255, 255, 255',
    },
  },
  {
    id: 'sunset',
    name: 'Sunset',
    summary: 'Warm orange, coral and twilight purple.',
    defaultMode: 'dark',
    swatches: ['#1F1124', '#F97316', '#FB7185'],
    dark: {
      bg: '#160C1B',
      shell: '#1E1125',
      surface: '#261630',
      surfaceAlt: '#311D3D',
      inputBg: '#160C1B',
      text: '#FFF2EA',
      textHeading: '#FFFFFF',
      textMuted: 'rgba(255, 224, 210, 0.68)',
      border: 'rgba(251, 146, 60, 0.18)',
      accent: '#FB923C',
      accentSoft: '#FDBA74',
      accentDeep: '#9D174D',
      accentContrast: '#160C1B',
      positive: '#34D399',
      negative: '#FB7185',
      overlayRgb: '22, 12, 27',
      surfaceRgb: '38, 22, 48',
    },
    light: {
      bg: '#FFF6F1',
      shell: '#FCEAE0',
      surface: '#FFFFFF',
      surfaceAlt: '#FFF9F5',
      inputBg: '#FFFFFF',
      text: '#2B1826',
      textHeading: '#1B0E18',
      textMuted: '#6A4E5B',
      border: 'rgba(43, 24, 38, 0.12)',
      accent: '#C2410C',
      accentSoft: '#9D174D',
      accentDeep: '#7C2D12',
      accentContrast: '#FFFFFF',
      positive: '#15803D',
      negative: '#BE123C',
      overlayRgb: '255, 246, 241',
      surfaceRgb: '255, 255, 255',
    },
  },
  {
    id: 'ocean',
    name: 'Ocean',
    summary: 'Turquoise, deep ocean blue and crisp white.',
    defaultMode: 'dark',
    swatches: ['#061A26', '#06B6D4', '#E0F2FE'],
    dark: {
      bg: '#04141E',
      shell: '#071E2C',
      surface: '#0B2738',
      surfaceAlt: '#113347',
      inputBg: '#04141E',
      text: '#E6F7FB',
      textHeading: '#FFFFFF',
      textMuted: 'rgba(186, 230, 253, 0.68)',
      border: 'rgba(34, 211, 238, 0.16)',
      accent: '#22D3EE',
      accentSoft: '#67E8F9',
      accentDeep: '#0E7490',
      accentContrast: '#04141E',
      positive: '#34D399',
      negative: '#FB7185',
      overlayRgb: '4, 20, 30',
      surfaceRgb: '11, 39, 56',
    },
    light: {
      bg: '#F0F9FC',
      shell: '#E0F2F7',
      surface: '#FFFFFF',
      surfaceAlt: '#F5FCFE',
      inputBg: '#FFFFFF',
      text: '#0E2A36',
      textHeading: '#071C26',
      textMuted: '#426170',
      border: 'rgba(14, 42, 54, 0.12)',
      accent: '#0E7490',
      accentSoft: '#155E75',
      accentDeep: '#0369A1',
      accentContrast: '#FFFFFF',
      positive: '#0F766E',
      negative: '#BE123C',
      overlayRgb: '240, 249, 252',
      surfaceRgb: '255, 255, 255',
    },
  },
  {
    id: 'lavender',
    name: 'Lavender',
    summary: 'Soft purple, deep violet and warm cream.',
    defaultMode: 'light',
    swatches: ['#F6F2FC', '#7C3AED', '#FFF7ED'],
    dark: {
      bg: '#130E1D',
      shell: '#1A1328',
      surface: '#221934',
      surfaceAlt: '#2C2142',
      inputBg: '#130E1D',
      text: '#F5EEFF',
      textHeading: '#FFFFFF',
      textMuted: 'rgba(221, 214, 254, 0.68)',
      border: 'rgba(167, 139, 250, 0.18)',
      accent: '#C4B5FD',
      accentSoft: '#DDD6FE',
      accentDeep: '#6D28D9',
      accentContrast: '#130E1D',
      positive: '#34D399',
      negative: '#FB7185',
      overlayRgb: '19, 14, 29',
      surfaceRgb: '34, 25, 52',
    },
    light: {
      bg: '#F6F2FC',
      shell: '#EDE5F7',
      surface: '#FFFFFF',
      surfaceAlt: '#FAF7FE',
      inputBg: '#FFFFFF',
      text: '#231936',
      textHeading: '#171026',
      textMuted: '#5B4E73',
      border: 'rgba(35, 25, 54, 0.12)',
      accent: '#6D28D9',
      accentSoft: '#5B21B6',
      accentDeep: '#4C1D95',
      accentContrast: '#FFFFFF',
      positive: '#15803D',
      negative: '#BE123C',
      overlayRgb: '246, 242, 252',
      surfaceRgb: '255, 255, 255',
    },
  },
  {
    id: 'rose_gold',
    name: 'Rose Gold',
    summary: 'Soft blush, metallic rose gold and charcoal.',
    defaultMode: 'dark',
    swatches: ['#1A1618', '#E09F9D', '#FBEAE7'],
    dark: {
      bg: '#131012',
      shell: '#191417',
      surface: '#211B1E',
      surfaceAlt: '#2B2327',
      inputBg: '#131012',
      text: '#FBEAE7',
      textHeading: '#FFFFFF',
      textMuted: 'rgba(251, 234, 231, 0.66)',
      border: 'rgba(224, 159, 157, 0.2)',
      accent: '#E0A39A',
      accentSoft: '#F1C6BE',
      accentDeep: '#8D5452',
      accentContrast: '#131012',
      positive: '#4ADE80',
      negative: '#FB7185',
      overlayRgb: '19, 16, 18',
      surfaceRgb: '33, 27, 30',
    },
    light: {
      bg: '#FBF4F3',
      shell: '#F5E7E5',
      surface: '#FFFFFF',
      surfaceAlt: '#FDF9F8',
      inputBg: '#FFFFFF',
      text: '#2B2123',
      textHeading: '#1C1416',
      textMuted: '#6A5659',
      border: 'rgba(43, 33, 35, 0.12)',
      accent: '#9E5650',
      accentSoft: '#83433E',
      accentDeep: '#7A3E3A',
      accentContrast: '#FFFFFF',
      positive: '#15803D',
      negative: '#B91C1C',
      overlayRgb: '251, 244, 243',
      surfaceRgb: '255, 255, 255',
    },
  },
  {
    id: 'nature',
    name: 'Nature',
    summary: 'Forest green, calming sage and warm ivory.',
    defaultMode: 'light',
    swatches: ['#F3F5EF', '#2D5A3D', '#8FA68B'],
    dark: {
      bg: '#0C140E',
      shell: '#111C14',
      surface: '#162419',
      surfaceAlt: '#1E3022',
      inputBg: '#0C140E',
      text: '#F2F4EC',
      textHeading: '#FFFFFF',
      textMuted: 'rgba(218, 229, 212, 0.68)',
      border: 'rgba(143, 166, 139, 0.2)',
      accent: '#8FC49A',
      accentSoft: '#B2D9BA',
      accentDeep: '#2D5A3D',
      accentContrast: '#0C140E',
      positive: '#4ADE80',
      negative: '#F87171',
      overlayRgb: '12, 20, 14',
      surfaceRgb: '22, 36, 25',
    },
    light: {
      bg: '#F3F5EF',
      shell: '#E8EDE1',
      surface: '#FFFFFF',
      surfaceAlt: '#F8FAF5',
      inputBg: '#FFFFFF',
      text: '#1B281E',
      textHeading: '#101A13',
      textMuted: '#516053',
      border: 'rgba(27, 40, 30, 0.12)',
      accent: '#2D5A3D',
      accentSoft: '#22472F',
      accentDeep: '#1E462C',
      accentContrast: '#FFFFFF',
      positive: '#1E6B3A',
      negative: '#B91C1C',
      overlayRgb: '243, 245, 239',
      surfaceRgb: '255, 255, 255',
    },
  },
  {
    id: 'minimal_grey',
    name: 'Minimal Grey',
    summary: 'Clean charcoal, crisp silver and white.',
    defaultMode: 'dark',
    swatches: ['#121417', '#94A3B8', '#F8FAFC'],
    dark: {
      bg: '#0D0F12',
      shell: '#121519',
      surface: '#171B20',
      surfaceAlt: '#1F242B',
      inputBg: '#0D0F12',
      text: '#F1F5F9',
      textHeading: '#FFFFFF',
      textMuted: 'rgba(203, 213, 225, 0.65)',
      border: 'rgba(255, 255, 255, 0.11)',
      accent: '#CBD5E1',
      accentSoft: '#E2E8F0',
      accentDeep: '#334155',
      accentContrast: '#0D0F12',
      positive: '#22C55E',
      negative: '#F87171',
      overlayRgb: '13, 15, 18',
      surfaceRgb: '23, 27, 32',
    },
    light: {
      bg: '#F4F5F7',
      shell: '#EAECEF',
      surface: '#FFFFFF',
      surfaceAlt: '#F8F9FA',
      inputBg: '#FFFFFF',
      text: '#181C22',
      textHeading: '#0B0E12',
      textMuted: '#57606A',
      border: 'rgba(24, 28, 34, 0.12)',
      accent: '#334155',
      accentSoft: '#1E293B',
      accentDeep: '#0F172A',
      accentContrast: '#FFFFFF',
      positive: '#15803D',
      negative: '#B91C1C',
      overlayRgb: '244, 245, 247',
      surfaceRgb: '255, 255, 255',
    },
  },
];

export const ACCENT_OPTIONS: {
  id: AccentId;
  label: string;
  swatch: string;
  darkAccent?: string;
  darkSoft?: string;
  lightAccent?: string;
}[] = [
  { id: 'theme', label: 'Theme Default', swatch: 'linear-gradient(135deg,#1FA34A,#D4A017)' },
  { id: 'gold', label: 'Gold', swatch: '#D4A017', darkAccent: '#D4A017', darkSoft: '#E5BC4F', lightAccent: '#9F740B' },
  { id: 'emerald', label: 'Emerald', swatch: '#1FA34A', darkAccent: '#22C55E', darkSoft: '#4ADE80', lightAccent: '#0B6B3A' },
  { id: 'sapphire', label: 'Sapphire', swatch: '#3B82F6', darkAccent: '#60A5FA', darkSoft: '#93C5FD', lightAccent: '#1D4ED8' },
  { id: 'coral', label: 'Coral', swatch: '#F97316', darkAccent: '#FB923C', darkSoft: '#FDBA74', lightAccent: '#C2410C' },
  { id: 'turquoise', label: 'Turquoise', swatch: '#06B6D4', darkAccent: '#22D3EE', darkSoft: '#67E8F9', lightAccent: '#0E7490' },
  { id: 'violet', label: 'Violet', swatch: '#8B5CF6', darkAccent: '#A78BFA', darkSoft: '#C4B5FD', lightAccent: '#6D28D9' },
  { id: 'rose_gold', label: 'Rose Gold', swatch: '#E0A39A', darkAccent: '#E0A39A', darkSoft: '#F1C6BE', lightAccent: '#9E5650' },
  { id: 'sage', label: 'Sage', swatch: '#7FA085', darkAccent: '#8FC49A', darkSoft: '#B2D9BA', lightAccent: '#2D5A3D' },
  { id: 'silver', label: 'Silver', swatch: '#94A3B8', darkAccent: '#CBD5E1', darkSoft: '#E2E8F0', lightAccent: '#334155' },
];

export type BackgroundCategory =
  | 'Cities'
  | 'Architecture'
  | 'Nature & Mountains'
  | 'Abstract'
  | 'Gradients'
  | 'Solids';

export interface BackgroundAsset {
  id: string;
  label: string;
  category: BackgroundCategory;
  kind: 'image' | 'gradient' | 'solid';
  src: string; // URL for image, CSS background for gradient/solid
  credit: string;
}

export const BACKGROUND_GALLERY: BackgroundAsset[] = [
  // Cities (all 9 requested, 100% locally bundled for offline use)
  { id: 'city_nairobi', label: 'Nairobi Skyline', category: 'Cities', kind: 'image', src: bgNairobi, credit: 'Karomo Labs Studio · Local' },
  { id: 'city_mombasa', label: 'Mombasa Coast', category: 'Cities', kind: 'image', src: bgMombasa, credit: 'Karomo Labs Studio · Local' },
  { id: 'city_dubai', label: 'Dubai Marina Night', category: 'Cities', kind: 'image', src: bgDubai, credit: 'Karomo Labs Studio · Local' },
  { id: 'city_newyork', label: 'New York Twilight', category: 'Cities', kind: 'image', src: bgNewYork, credit: 'Karomo Labs Studio · Local' },
  { id: 'city_london', label: 'London Canary Wharf', category: 'Cities', kind: 'image', src: bgLondon, credit: 'Karomo Labs Studio · Local' },
  { id: 'city_singapore', label: 'Singapore Marina Bay', category: 'Cities', kind: 'image', src: bgSingapore, credit: 'Karomo Labs Studio · Local' },
  { id: 'city_tokyo', label: 'Tokyo & Mt. Fuji', category: 'Cities', kind: 'image', src: bgTokyo, credit: 'Karomo Labs Studio · Local' },
  { id: 'city_paris', label: 'Paris Dusk', category: 'Cities', kind: 'image', src: bgParis, credit: 'Karomo Labs Studio · Local' },
  { id: 'city_capetown', label: 'Cape Town Sunset', category: 'Cities', kind: 'image', src: bgCapeTown, credit: 'Karomo Labs Studio · Local' },

  // Architecture & Skylines
  { id: 'arch_atrium', label: 'Modern Glass Atrium', category: 'Architecture', kind: 'image', src: bgModernArch, credit: 'Karomo Labs Studio · Local' },
  { id: 'arch_residence', label: 'Luxury Residence', category: 'Architecture', kind: 'image', src: heroDreamHouse, credit: 'Karomo Labs Studio · Local' },
  { id: 'arch_wealth_sky', label: 'Gold Horizon Skyline', category: 'Architecture', kind: 'image', src: heroWealthBanner, credit: 'Karomo Labs Studio · Local' },

  // Nature, Sunrise & Mountains
  { id: 'nat_mountains', label: 'Alpine Sunrise', category: 'Nature & Mountains', kind: 'image', src: bgMountains, credit: 'Karomo Labs Studio · Local' },
  { id: 'nat_forest', label: 'Misty Evergreen', category: 'Nature & Mountains', kind: 'image', src: bgForestNature, credit: 'Karomo Labs Studio · Local' },
  { id: 'nat_diani', label: 'Diani Tropical Escape', category: 'Nature & Mountains', kind: 'image', src: heroDiani, credit: 'Karomo Labs Studio · Local' },

  // Abstract Luxury
  { id: 'abs_silk', label: 'Obsidian Emerald Silk', category: 'Abstract', kind: 'image', src: bgAbstractLuxury, credit: 'Karomo Labs Studio · Local' },

  // Minimal Gradients
  { id: 'grad_midnight', label: 'Obsidian → Emerald', category: 'Gradients', kind: 'gradient', src: 'linear-gradient(135deg, #050505 0%, #072015 55%, #0B3A24 100%)', credit: 'Built-in' },
  { id: 'grad_sapphire', label: 'Sapphire Twilight', category: 'Gradients', kind: 'gradient', src: 'linear-gradient(135deg, #070E1D 0%, #10244D 55%, #1E3A8A 100%)', credit: 'Built-in' },
  { id: 'grad_sunset', label: 'Warm Sunset Horizon', category: 'Gradients', kind: 'gradient', src: 'linear-gradient(135deg, #24102B 0%, #5B1E3D 55%, #9A3412 100%)', credit: 'Built-in' },
  { id: 'grad_ocean', label: 'Oceanic Teal', category: 'Gradients', kind: 'gradient', src: 'linear-gradient(135deg, #04151F 0%, #0A374C 55%, #0E7490 100%)', credit: 'Built-in' },
  { id: 'grad_ivory', label: 'Soft Ivory Mist', category: 'Gradients', kind: 'gradient', src: 'linear-gradient(135deg, #FAF7F0 0%, #EFECE3 55%, #E3ECE5 100%)', credit: 'Built-in' },
  { id: 'grad_lavender', label: 'Lavender Cream', category: 'Gradients', kind: 'gradient', src: 'linear-gradient(135deg, #F8F4FF 0%, #EDE5F9 55%, #FDF2F8 100%)', credit: 'Built-in' },

  // Solid Colours
  { id: 'solid_obsidian', label: 'Deep Obsidian', category: 'Solids', kind: 'solid', src: '#050505', credit: 'Built-in' },
  { id: 'solid_emerald', label: 'Forest Emerald', category: 'Solids', kind: 'solid', src: '#062015', credit: 'Built-in' },
  { id: 'solid_navy', label: 'Midnight Navy', category: 'Solids', kind: 'solid', src: '#081224', credit: 'Built-in' },
  { id: 'solid_charcoal', label: 'Minimal Charcoal', category: 'Solids', kind: 'solid', src: '#16191D', credit: 'Built-in' },
  { id: 'solid_ivory', label: 'Warm Ivory', category: 'Solids', kind: 'solid', src: '#FAF7F0', credit: 'Built-in' },
  { id: 'solid_pearl', label: 'Pearl White', category: 'Solids', kind: 'solid', src: '#F3F5F7', credit: 'Built-in' },
];

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  mode: 'dark',
  preset: 'midnight_elite',
  accent: 'theme',
  cardStyle: 'glass',
  corners: 'rounded',
  density: 'comfortable',
  motion: 'standard',
  backgroundKind: 'image',
  backgroundId: 'city_nairobi',
  bgBrightness: 100,
  bgBlur: 0,
  bgOverlay: 30,
};

export const VIVID_GLASS_DEFAULT_ID = 'city_nairobi';

export function resolveEffectiveMode(mode: ThemeMode): 'dark' | 'light' {
  if (mode === 'light') return 'light';
  if (mode === 'dark') return 'dark';
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  return 'dark';
}

export function getResolvedPalette(settings: AppearanceSettings): {
  effectiveMode: 'dark' | 'light';
  preset: ThemePreset;
  palette: ThemePalette;
} {
  const effectiveMode = resolveEffectiveMode(settings.mode);
  const preset = THEME_PRESETS.find((t) => t.id === settings.preset) || THEME_PRESETS[0];
  const base = effectiveMode === 'light' ? preset.light : preset.dark;
  const accentOpt = ACCENT_OPTIONS.find((a) => a.id === settings.accent);

  if (!accentOpt || accentOpt.id === 'theme') {
    return { effectiveMode, preset, palette: base };
  }

  const accent =
    effectiveMode === 'light'
      ? accentOpt.lightAccent || base.accent
      : accentOpt.darkAccent || base.accent;
  const accentSoft =
    effectiveMode === 'light'
      ? accentOpt.lightAccent || base.accentSoft
      : accentOpt.darkSoft || accent;

  return {
    effectiveMode,
    preset,
    palette: {
      ...base,
      accent,
      accentSoft,
      accentContrast: effectiveMode === 'light' ? '#FFFFFF' : '#060A08',
    },
  };
}

export function getFallbackWallpaperSrc(): string {
  return bgNairobi;
}

export function getResolvedBackgroundUrl(settings: AppearanceSettings): {
  kind: AppearanceSettings['backgroundKind'];
  value: string;
} {
  if (settings.backgroundKind === 'none') return { kind: 'none', value: '' };
  if (settings.backgroundKind === 'upload' && settings.customBackgroundDataUrl) {
    return { kind: 'upload', value: settings.customBackgroundDataUrl };
  }
  if (settings.backgroundKind === 'remote' && settings.remoteBackgroundUrl) {
    return { kind: 'remote', value: settings.remoteBackgroundUrl };
  }
  const found = BACKGROUND_GALLERY.find((b) => b.id === settings.backgroundId);
  if (!found) return { kind: 'none', value: '' };
  return { kind: found.kind, value: found.src };
}

export function applyAppearanceToDom(settings: AppearanceSettings) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const { effectiveMode, palette } = getResolvedPalette(settings);
  const hasBg = settings.backgroundKind !== 'none';

  root.setAttribute('data-mode', effectiveMode);
  root.setAttribute('data-theme-preset', settings.preset);
  root.setAttribute('data-card-style', settings.cardStyle);
  root.setAttribute('data-corners', settings.corners);
  root.setAttribute('data-density', settings.density);
  root.setAttribute('data-motion', settings.motion);
  root.setAttribute('data-has-bg', hasBg ? '1' : '0');
  root.classList.toggle('dark', effectiveMode === 'dark');

  const cardBgAlpha =
    settings.cardStyle === 'glass'
      ? hasBg
        ? effectiveMode === 'light'
          ? 0.62
          : 0.50
        : effectiveMode === 'light'
        ? 0.92
        : 0.88
      : hasBg
      ? effectiveMode === 'light'
        ? 0.82
        : 0.74
      : 1;

  const inputBg = hasBg
    ? `color-mix(in srgb, ${palette.inputBg} ${effectiveMode === 'light' ? '74%' : '56%'}, transparent)`
    : palette.inputBg;

  const style = root.style;
  style.setProperty('--kl-bg', palette.bg);
  style.setProperty('--kl-shell', palette.shell);
  style.setProperty('--kl-surface', `rgba(${palette.surfaceRgb}, ${cardBgAlpha})`);
  style.setProperty('--kl-surface-solid', palette.surface);
  style.setProperty('--kl-surface-alt', palette.surfaceAlt);
  style.setProperty('--kl-input-bg', inputBg);
  style.setProperty('--kl-text', palette.text);
  style.setProperty('--kl-text-heading', palette.textHeading);
  style.setProperty('--kl-text-muted', palette.textMuted);
  style.setProperty('--kl-border', palette.border);
  style.setProperty('--kl-accent', palette.accent);
  style.setProperty('--kl-accent-soft', palette.accentSoft);
  style.setProperty('--kl-accent-deep', palette.accentDeep);
  style.setProperty('--kl-accent-contrast', palette.accentContrast);
  style.setProperty('--kl-positive', palette.positive);
  style.setProperty('--kl-negative', palette.negative);
  style.setProperty('--kl-overlay-rgb', palette.overlayRgb);
  style.setProperty('--kl-card-radius', settings.corners === 'standard' ? '0.625rem' : '1rem');
  style.setProperty('--kl-card-pad', settings.density === 'compact' ? '0.9rem' : '1.25rem');
  style.setProperty(
    '--kl-card-blur',
    settings.cardStyle === 'glass' ? '12px' : settings.cardStyle === 'bordered' && hasBg ? '8px' : '0px',
  );
  style.setProperty('--kl-has-bg', hasBg ? '1' : '0');
}

/**
 * Compresses a user-uploaded image to max 1280px JPEG in the browser
 * so custom backgrounds persist cleanly offline in localStorage on Android.
 */
export function compressImageFileToDataUrl(file: File, maxDim = 1280, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
