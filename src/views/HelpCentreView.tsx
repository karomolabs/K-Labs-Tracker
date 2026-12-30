import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  HelpCircle,
  PlayCircle,
  Search,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useWealth } from '../context/WealthContext';
import { GLOSSARY_TERMS, LEARNING_LEVELS } from '../lib/glossary';
import type { NavSection } from '../types/finance';
import { Card, PageHeading } from '../components/ui/Primitives';

interface Props {
  onRestartTutorial: () => void;
  onNavigate: (s: NavSection) => void;
}

const QUICK_GUIDES: { title: string; target: NavSection; body: string }[] = [
  {
    title: 'Record Income, Spending & Transfers',
    target: 'tracker',
    body: 'Tap the gold + button anytime. Transfers move money between your own accounts without inflating income or net worth.',
  },
  {
    title: 'Understand Net Worth',
    target: 'net_worth',
    body: 'Assets minus liabilities in one reporting currency. Save snapshots periodically to track lifetime growth honestly.',
  },
  {
    title: 'Compare Kenya Fixed Income',
    target: 'kenya_invest',
    body: 'Track T-bills, T-bonds, SACCO share capital vs deposits, and CMA-licensed MMFs manually with clear tax notes.',
  },
  {
    title: 'Explore Market News & Briefings',
    target: 'markets',
    body: 'Filter Kenya-first and global news across 11 categories. Every card links to the original source and flags facts vs opinions.',
  },
  {
    title: 'Run Calculations Before Deciding',
    target: 'calculator',
    body: 'Use the G.O.A.T Calculator for compound growth, inflation, loan repayments, and 70/10/10/10 income splits.',
  },
  {
    title: 'Protect Your Account & Vault',
    target: 'security',
    body: 'Enable a 4-digit PIN with auto-lock, export verified JSON backups, and encrypt estate notes locally in the Vault.',
  },
];

export function HelpCentreView({ onRestartTutorial, onNavigate }: Props) {
  const { state, setLearningLevel } = useWealth();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const categories = ['All', 'Core', 'Kenya Investments', 'Markets & Wealth', 'Safety & Offline'];

  const filteredTerms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((t) => {
      const catOk = category === 'All' || t.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        t.term.toLowerCase().includes(q) ||
        t.simple.toLowerCase().includes(q) ||
        t.advanced.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const toggleExpand = (id: string) =>
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className="space-y-6 klabs-fade-in">
      <PageHeading
        kicker="HELP CENTRE & GLOSSARY"
        title="Learn at Your"
        emphasis="Own Pace"
        subtitle="Plain-English answers first, optional deeper detail whenever you are ready—available even offline."
        action={
          <button
            type="button"
            onClick={onRestartTutorial}
            className="min-h-[42px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <PlayCircle className="w-4 h-4" /> Restart 12-Step Tutorial
          </button>
        }
      />

      {/* Personalised Knowledge Level Selector */}
      <Card accent="emerald" className="space-y-3">
        <div className="flex items-center gap-2">
          <GraduationCap className="w-4 h-4 text-[#D4A017]" />
          <h2 className="font-display text-xl font-semibold text-[#FFF3E6]">
            Your Knowledge Level
          </h2>
        </div>
        <p className="text-xs text-[#FFF3E6]/65">
          AI explanations, dashboard tips, and Academy recommendations adapt automatically to your comfort level. No question is too basic.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {LEARNING_LEVELS.map((lv) => {
            const active = state.learningLevel === lv.id;
            return (
              <button
                key={lv.id}
                type="button"
                onClick={() => setLearningLevel(lv.id)}
                className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0B6B3A]/45 border-[#1FA34A]/70 text-[#FFF3E6]'
                    : 'bg-[#050505] border-white/10 text-[#FFF3E6]/65 hover:text-white hover:border-white/25'
                }`}
              >
                <p className="text-[10px] font-mono-num text-[#D4A017]">L{lv.num}</p>
                <p className="text-xs font-semibold leading-tight mt-0.5">{lv.label}</p>
                <p className="text-[10px] text-[#FFF3E6]/50 mt-1 leading-snug line-clamp-2">
                  {lv.shortDesc}
                </p>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Offline vs Internet Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="space-y-2.5">
          <div className="flex items-center gap-2 text-[#1FA34A]">
            <WifiOff className="w-4 h-4" />
            <h3 className="font-display text-lg font-semibold text-[#FFF3E6]">Works Offline Anytime</h3>
          </div>
          <ul className="text-xs text-[#FFF3E6]/75 space-y-1.5 list-disc pl-4">
            <li>Recording income, expenses, savings, funds &amp; transfers locally</li>
            <li>First-time tutorial, searchable Help Centre &amp; Financial Glossary</li>
            <li>G.O.A.T Calculator, Future Simulator, Debt &amp; Emergency Planners</li>
            <li>6-Level Academy lessons, quizzes, Net Worth snapshots &amp; Vault</li>
          </ul>
        </Card>
        <Card className="space-y-2.5">
          <div className="flex items-center gap-2 text-[#E5BC4F]">
            <Wifi className="w-4 h-4" />
            <h3 className="font-display text-lg font-semibold text-[#FFF3E6]">Requires Internet</h3>
          </div>
          <ul className="text-xs text-[#FFF3E6]/75 space-y-1.5 list-disc pl-4">
            <li>Fetching live financial news headlines from approved sources</li>
            <li>AI news explanations, AI Wealth Intelligence &amp; Event Classroom</li>
            <li>Private cloud backup sync with Firebase Authentication</li>
            <li>Optional delayed stock quotes (when licensed feed key is configured)</li>
          </ul>
        </Card>
      </div>

      {/* Quick Feature Guides */}
      <div className="space-y-3">
        <h2 className="font-display text-2xl font-semibold text-[#FFF3E6]">Quick Walkthroughs</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {QUICK_GUIDES.map((g) => (
            <button
              key={g.title}
              type="button"
              onClick={() => onNavigate(g.target)}
              className="text-left p-4 rounded-2xl bg-[#0C0F0D] border border-white/[0.09] klabs-card-hover space-y-1.5 cursor-pointer"
            >
              <div className="flex items-center gap-2 text-[#E5BC4F]">
                <BookOpen className="w-4 h-4 shrink-0" />
                <span className="text-sm font-semibold text-[#FFF3E6]">{g.title}</span>
              </div>
              <p className="text-xs text-[#FFF3E6]/65 leading-relaxed">{g.body}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Searchable Financial Glossary */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[#D4A017]" />
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#FFF3E6]">
                Financial Glossary
              </h2>
              <p className="text-xs text-[#FFF3E6]/55">
                {filteredTerms.length} term{filteredTerms.length === 1 ? '' : 's'} · Simple English first
              </p>
            </div>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#FFF3E6]/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search T-bill, SACCO, inflation..."
              aria-label="Search financial glossary"
              className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-[#050505] border border-white/15 text-xs text-[#FFF3E6]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[32px] px-3 rounded-lg text-xs border cursor-pointer ${
                category === cat
                  ? 'bg-[#0B6B3A]/45 border-[#1FA34A]/60 text-[#FFF3E6]'
                  : 'border-white/10 text-[#FFF3E6]/60 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filteredTerms.length === 0 ? (
          <p className="text-sm text-[#FFF3E6]/55 py-6 text-center">
            No glossary term matches &ldquo;{query}&rdquo;. Try another keyword.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.07]">
            {filteredTerms.map((item) => {
              const isOpen = Boolean(expandedIds[item.id]);
              return (
                <div key={item.id} className="py-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-[#FFF3E6]">{item.term}</h3>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D4A017]">
                          {item.category}
                        </span>
                      </div>
                      <p className="text-xs text-[#FFF3E6]/80 mt-1 leading-relaxed">{item.simple}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleExpand(item.id)}
                      className="shrink-0 min-h-[32px] px-2.5 rounded-lg border border-white/10 text-[11px] text-[#E5BC4F] flex items-center gap-1 cursor-pointer hover:bg-white/[0.04]"
                    >
                      {isOpen ? 'Less' : 'More'}
                      {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  {isOpen && (
                    <div className="p-3 rounded-xl bg-[#050505] border border-white/[0.08] space-y-1.5 text-xs text-[#FFF3E6]/75 leading-relaxed">
                      {item.example && (
                        <p>
                          <strong className="text-[#1FA34A]">Example:</strong> {item.example}
                        </p>
                      )}
                      <p>
                        <strong className="text-[#E5BC4F]">Advanced note:</strong> {item.advanced}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
