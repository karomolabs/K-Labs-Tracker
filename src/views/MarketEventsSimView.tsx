import React, { useMemo, useState } from 'react';
import { BookOpenCheck, ExternalLink, Loader2, PlayCircle, Trash2 } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useWealth } from '../context/WealthContext';
import { formatMoney } from '../lib/currency';
import { calculateInvestmentSim } from '../lib/financialEngine';
import { apiUrl } from '../lib/runtime';
import { Card, PageHeading } from '../components/ui/Primitives';

const EVENT_PRESETS = [
  'Central Bank interest rate hike impact on bonds & stocks',
  'Stock market crash vs bear market vs correction',
  'Banking liquidity failure & deposit protection lessons',
  'Kenyan Government Treasury bond auction & yield spikes',
  'Major corporate dividend cut or bankruptcy warning signs',
  'Currency depreciation effects on imports and investments',
];

export function MarketEventsSimView({
  initialTab = 'events',
  initialTopic = '',
}: {
  initialTab?: 'events' | 'simulator';
  initialTopic?: string;
}) {
  const { reportingCurrency } = useFinance();
  const { state, addSimTrade, deleteSimTrade } = useWealth();

  const [tab, setTab] = useState<'events' | 'simulator'>(initialTab);

  // Event Classroom state
  const [topic, setTopic] = useState(initialTopic);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    text: string;
    sources: { title: string; url: string }[];
    fetchedAt: string;
    grounded: boolean;
    notice?: string;
  } | null>(null);
  const [eventError, setEventError] = useState('');

  // Investment Decision Simulator state
  const [instrument, setInstrument] = useState('Sample Equity / ETF');
  const [assetType, setAssetType] = useState<'stock' | 'etf' | 'bond' | 'sacco' | 'mmf'>('stock');
  const [units, setUnits] = useState(100);
  const [entryPrice, setEntryPrice] = useState(100);
  const [exitPrice, setExitPrice] = useState(130);
  const [divPerUnit, setDivPerUnit] = useState(5);
  const [reinvest, setReinvest] = useState(true);
  const [entryFee, setEntryFee] = useState(1.5);
  const [exitFee, setExitFee] = useState(1.5);
  const [taxPct, setTaxPct] = useState(5);
  const [years, setYears] = useState(3);

  const simOut = useMemo(
    () =>
      calculateInvestmentSim({
        units,
        entryPrice,
        exitPrice,
        dividendsPerUnit: divPerUnit,
        reinvestDividends: reinvest,
        entryFeePct: entryFee,
        exitFeePct: exitFee,
        taxPctOnGain: taxPct,
        years,
      }),
    [units, entryPrice, exitPrice, divPerUnit, reinvest, entryFee, exitFee, taxPct, years],
  );

  const analyzeEvent = async (t: string) => {
    const clean = t.trim();
    if (!clean || loading) return;
    setTopic(clean);
    setLoading(true);
    setEventError('');
    try {
      const res = await fetch(apiUrl('/api/events/explain'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: clean }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEventError(data?.error || 'Could not analyze event right now.');
        setResult(null);
      } else {
        setResult(data);
      }
    } catch {
      setEventError('Network error contacting event classroom endpoint.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSim = () => {
    addSimTrade({
      instrument: instrument.trim() || 'Simulation',
      assetType,
      units,
      entryPrice,
      exitPrice,
      dividendsPerUnit: divPerUnit,
      entryFeePct: entryFee,
      exitFeePct: exitFee,
      taxPctOnGain: taxPct,
      years,
      netProfit: simOut.netProfit,
      netReturnPct: simOut.netReturnPct,
      createdDate: new Date().toISOString().slice(0, 10),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="ACTIVE LEARNING"
        title={tab === 'events' ? 'Market Event' : 'Investment Decision'}
        emphasis={tab === 'events' ? 'Classroom' : 'Simulator'}
        subtitle={
          tab === 'events'
            ? '10-point breakdowns of crashes, interest rate moves, bond auctions, bankruptcies, IPOs, and earnings announcements.'
            : 'Practice buying, holding, reinvesting dividends, fees, taxes, and losses safely with zero real money at risk.'
        }
      />

      <div className="inline-flex rounded-xl p-1 bg-[#0C0F0D] border border-white/10">
        <button
          type="button"
          onClick={() => setTab('events')}
          className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
            tab === 'events' ? 'bg-[#0B6B3A]/45 text-[#FFF3E6]' : 'text-[#FFF3E6]/60'
          }`}
        >
          <BookOpenCheck className="w-3.5 h-3.5" /> Event Classroom
        </button>
        <button
          type="button"
          onClick={() => setTab('simulator')}
          className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
            tab === 'simulator' ? 'bg-[#0B6B3A]/45 text-[#FFF3E6]' : 'text-[#FFF3E6]/60'
          }`}
        >
          <PlayCircle className="w-3.5 h-3.5" /> Decision Simulator
        </button>
      </div>

      {tab === 'events' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {EVENT_PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => analyzeEvent(p)}
                disabled={loading}
                className="text-left text-xs px-3 py-2 rounded-xl bg-[#0C0F0D] border border-white/10 text-[#FFF3E6]/80 hover:border-[#D4A017]/50 cursor-pointer disabled:opacity-50"
              >
                {p}
              </button>
            ))}
          </div>

          <Card className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                analyzeEvent(topic);
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Enter a market event (e.g., 2008 global financial crisis, bank earnings drop, bond auction)..."
                className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]"
              />
              <button
                type="submit"
                disabled={loading || !topic.trim()}
                className="min-h-[42px] px-5 rounded-xl gold-cta text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Analyze Event
              </button>
            </form>

            {eventError && (
              <p className="text-xs text-rose-200 bg-rose-950/30 border border-rose-500/35 p-3 rounded-xl">
                {eventError}
              </p>
            )}

            {result && (
              <div className="space-y-3 pt-2 border-t border-white/[0.08]">
                <div className="flex items-center justify-between text-[10px] text-[#FFF3E6]/50">
                  <span className="uppercase tracking-wider text-[#D4A017] font-semibold">
                    {result.grounded ? 'Grounded Classroom Analysis' : 'Educational Principles Mode'}
                  </span>
                  <span className="font-mono-num">{new Date(result.fetchedAt).toLocaleString()}</span>
                </div>
                {result.notice && (
                  <p className="text-[11px] text-amber-200/90 bg-amber-500/10 border border-amber-400/25 rounded-lg px-3 py-2">
                    {result.notice}
                  </p>
                )}
                <p className="text-sm text-[#FFF3E6]/88 whitespace-pre-wrap leading-relaxed">{result.text}</p>
                {result.sources.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-white/[0.07]">
                    {result.sources.map((s) => (
                      <a
                        key={s.url}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#E5BC4F] hover:underline bg-[#D4A017]/10 px-2.5 py-1 rounded-lg border border-[#D4A017]/25"
                      >
                        <span className="truncate max-w-[200px]">{s.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'simulator' && (
        <div className="space-y-4">
          <Card accent="gold" className="py-3 px-4 text-xs text-[#FFF3E6]/75">
            <strong className="text-[#E5BC4F]">Learning Sandbox Only:</strong> Hypothetical outcomes based on your assumptions. No real trades are executed and returns are never guaranteed.
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-[#FFF3E6]/70">Instrument Name
                  <input value={instrument} onChange={(e) => setInstrument(e.target.value)} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Asset Class
                  <select value={assetType} onChange={(e) => setAssetType(e.target.value as 'stock' | 'etf' | 'bond' | 'sacco' | 'mmf')} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
                    <option value="stock">Stock / Shares</option>
                    <option value="etf">ETF</option>
                    <option value="bond">Bond</option>
                    <option value="sacco">SACCO Deposit</option>
                    <option value="mmf">Money Market Fund</option>
                  </select>
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Units / Shares
                  <input type="number" value={units} onChange={(e) => setUnits(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Holding Years
                  <input type="number" step="0.5" value={years} onChange={(e) => setYears(Math.max(0.1, Number(e.target.value) || 1))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Entry Price ({reportingCurrency})
                  <input type="number" step="0.01" value={entryPrice} onChange={(e) => setEntryPrice(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Exit Price ({reportingCurrency})
                  <input type="number" step="0.01" value={exitPrice} onChange={(e) => setExitPrice(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Annual Div / Unit
                  <input type="number" step="0.1" value={divPerUnit} onChange={(e) => setDivPerUnit(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Tax on Gain (%)
                  <input type="number" step="0.5" value={taxPct} onChange={(e) => setTaxPct(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Entry Fee (%)
                  <input type="number" step="0.1" value={entryFee} onChange={(e) => setEntryFee(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Exit Fee (%)
                  <input type="number" step="0.1" value={exitFee} onChange={(e) => setExitFee(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#FFF3E6]/75 cursor-pointer">
                <input type="checkbox" checked={reinvest} onChange={(e) => setReinvest(e.target.checked)} className="accent-[#1FA34A]" />
                Reinvest dividends automatically (illustrative estimate)
              </label>
              <button type="button" onClick={handleSaveSim} className="w-full min-h-[42px] rounded-xl gold-cta text-xs font-semibold cursor-pointer">
                Log Hypothetical Decision
              </button>
            </Card>

            <Card accent="emerald" className="grid grid-cols-2 gap-3.5 content-center">
              <div><p className="text-[11px] text-[#FFF3E6]/55">Total Cost (incl. fee)</p><p className="font-mono-num text-lg font-semibold text-[#FFF3E6]">{formatMoney(simOut.grossCost, reportingCurrency)}</p></div>
              <div><p className="text-[11px] text-[#FFF3E6]/55">Net Proceeds</p><p className="font-mono-num text-lg font-semibold text-[#E5BC4F]">{formatMoney(simOut.grossProceeds, reportingCurrency)}</p></div>
              <div><p className="text-[11px] text-[#FFF3E6]/55">Fees Paid</p><p className="font-mono-num text-base font-semibold text-rose-400">-{formatMoney(simOut.totalFees, reportingCurrency)}</p></div>
              <div><p className="text-[11px] text-[#FFF3E6]/55">Est. Tax on Gain</p><p className="font-mono-num text-base font-semibold text-rose-400">-{formatMoney(simOut.estimatedTax, reportingCurrency)}</p></div>
              <div><p className="text-[11px] text-[#FFF3E6]/55">Dividends Earned</p><p className="font-mono-num text-base font-semibold text-[#1FA34A]">{formatMoney(simOut.totalDividends, reportingCurrency)}</p></div>
              <div><p className="text-[11px] text-[#FFF3E6]/55">Annualized Return</p><p className={`font-mono-num text-base font-semibold ${simOut.annualizedReturnPct >= 0 ? 'text-[#1FA34A]' : 'text-rose-400'}`}>{simOut.annualizedReturnPct.toFixed(1)}% / yr</p></div>
              <div className="col-span-2 pt-3 border-t border-white/[0.08] flex justify-between items-center">
                <span className="text-xs text-[#FFF3E6]/70">Net Profit / Loss ({simOut.netReturnPct.toFixed(1)}%)</span>
                <span className={`font-mono-num text-xl font-semibold ${simOut.netProfit >= 0 ? 'text-[#1FA34A]' : 'text-rose-400'}`}>
                  {formatMoney(simOut.netProfit, reportingCurrency)}
                </span>
              </div>
            </Card>
          </div>

          {state.simTrades.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-display text-lg font-semibold text-[#FFF3E6]">Saved Simulation Log</h3>
              {state.simTrades.map((t) => (
                <Card key={t.id} className="p-3.5 flex items-center justify-between text-xs gap-3">
                  <div>
                    <p className="font-medium text-[#FFF3E6]">{t.instrument} <span className="text-[#D4A017] uppercase ml-1">{t.assetType}</span></p>
                    <p className="text-[#FFF3E6]/55">{t.createdDate} · {t.units} units · {t.years}y</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`font-mono-num font-semibold ${t.netProfit >= 0 ? 'text-[#1FA34A]' : 'text-rose-400'}`}>
                      {formatMoney(t.netProfit, reportingCurrency)} ({t.netReturnPct.toFixed(1)}%)
                    </span>
                    <button type="button" onClick={() => deleteSimTrade(t.id)} className="text-[#FFF3E6]/45 hover:text-rose-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
