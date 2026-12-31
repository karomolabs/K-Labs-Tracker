import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileCheck, Plus, Trash2, XCircle } from 'lucide-react';
import { useWealth } from '../context/WealthContext';
import { Card, ModalSheet, PageHeading } from '../components/ui/Primitives';
import type { KnowledgeClassification, KnowledgeEntry } from '../types/finance';

export function ResearchQcView() {
  const { state, upsertKnowledgeEntry, setKnowledgeStatus, deleteKnowledgeEntry } = useWealth();
  const [open, setOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Kenyan Markets');
  const [jurisdiction, setJurisdiction] = useState<KnowledgeEntry['jurisdiction']>('Kenya');
  const [sourceName, setSourceName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [pubDate, setPubDate] = useState(new Date().toISOString().slice(0, 10));
  const [classification, setClassification] = useState<KnowledgeClassification>('verified_fact');
  const [confidence, setConfidence] = useState<KnowledgeEntry['confidence']>('high');
  const [summary, setSummary] = useState('');
  const [contradiction, setContradiction] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'withdrawn'>('all');

  // Automated duplicate detection check
  const duplicateSet = useMemo(() => {
    const seen = new Map<string, number>();
    for (const e of state.knowledgeEntries) {
      const k = e.title.trim().toLowerCase();
      seen.set(k, (seen.get(k) || 0) + 1);
    }
    const dups = new Set<string>();
    for (const [k, c] of seen.entries()) {
      if (c > 1) dups.add(k);
    }
    return dups;
  }, [state.knowledgeEntries]);

  const visible = useMemo(
    () =>
      filterStatus === 'all'
        ? state.knowledgeEntries
        : state.knowledgeEntries.filter((e) => e.status === filterStatus),
    [state.knowledgeEntries, filterStatus],
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !sourceName.trim() || !summary.trim()) return;
    upsertKnowledgeEntry({
      title: title.trim(),
      category,
      jurisdiction,
      sourceName: sourceName.trim(),
      sourceUrl: sourceUrl.trim() || undefined,
      publishedDate: pubDate,
      collectedDate: new Date().toISOString().slice(0, 10),
      classification,
      confidence,
      status: 'pending',
      summary: summary.trim(),
      contradictionNote: contradiction.trim() || undefined,
    });
    setTitle('');
    setSourceName('');
    setSourceUrl('');
    setSummary('');
    setContradiction('');
    setOpen(false);
  };

  const approvedCount = state.knowledgeEntries.filter((e) => e.status === 'approved').length;
  const pendingCount = state.knowledgeEntries.filter((e) => e.status === 'pending').length;

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="KNOWLEDGE PIPELINE & QC"
        title="Daily Research &"
        emphasis="Quality Control"
        subtitle="Validate sources, track publication dates, flag duplicates or contradictions, classify facts vs opinions/forecasts, and approve or withdraw records before trusting them."
        action={
          <button type="button" onClick={() => setOpen(true)} className="min-h-[42px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
            <Plus className="w-4 h-4" /> Log Research Entry
          </button>
        }
      />

      <Card accent="gold" className="py-3 px-4 text-xs text-[#FFF3E6]/75 leading-relaxed">
        <strong className="text-[#E5BC4F]">Honesty Guarantee:</strong> Updating this knowledge base does <em>not</em> retrain the underlying AI model. Confidential personal financial records are never used to train public models.
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Card accent="emerald">
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Approved</p>
          <p className="font-mono-num text-2xl font-semibold text-[#1FA34A] mt-1">{approvedCount}</p>
        </Card>
        <Card>
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Pending Review</p>
          <p className="font-mono-num text-2xl font-semibold text-[#E5BC4F] mt-1">{pendingCount}</p>
        </Card>
        <Card>
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Duplicate Alerts</p>
          <p className={`font-mono-num text-2xl font-semibold mt-1 ${duplicateSet.size > 0 ? 'text-amber-400' : 'text-[#FFF3E6]'}`}>
            {duplicateSet.size}
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['all', 'pending', 'approved', 'withdrawn'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilterStatus(s)}
            className={`min-h-[34px] px-3 rounded-lg text-xs capitalize cursor-pointer border ${
              filterStatus === s ? 'bg-[#0B6B3A]/40 border-[#1FA34A]/60 text-[#FFF3E6]' : 'border-white/10 text-[#FFF3E6]/60'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <Card className="p-8 text-center space-y-2">
          <FileCheck className="w-6 h-6 text-[#D4A017] mx-auto" />
          <p className="font-display text-xl text-[#FFF3E6]">No research entries in this queue</p>
          <p className="text-xs text-[#FFF3E6]/60 max-w-md mx-auto">
            Add credible publications from CBK, CMA, SASRA, IRA, Kenya Law, or recognized research bodies. Every item enters as <strong>Pending</strong> until reviewed.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {visible.map((e) => {
            const isDup = duplicateSet.has(e.title.trim().toLowerCase());
            return (
              <Card key={e.id} className="space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-wider">
                      <span className="text-[#D4A017]">{e.jurisdiction} · {e.category}</span>
                      <span className="px-2 py-0.5 rounded bg-white/[0.06] text-[#FFF3E6]/80">
                        {e.classification.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[#FFF3E6]/50">Confidence: {e.confidence}</span>
                      {isDup && (
                        <span className="text-amber-300 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> Possible Duplicate
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#FFF3E6] mt-1">{e.title}</h3>
                    <p className="text-[11px] text-[#FFF3E6]/55">
                      Source: {e.sourceName} · Published {e.publishedDate} · Collected {e.collectedDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setKnowledgeStatus(e.id, 'approved')}
                      className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-medium border flex items-center gap-1 cursor-pointer ${
                        e.status === 'approved' ? 'bg-[#0B6B3A]/40 border-[#1FA34A]/60 text-[#1FA34A]' : 'border-white/10 text-[#FFF3E6]/65'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => setKnowledgeStatus(e.id, 'withdrawn')}
                      className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-medium border flex items-center gap-1 cursor-pointer ${
                        e.status === 'withdrawn' ? 'bg-rose-950/40 border-rose-500/50 text-rose-300' : 'border-white/10 text-[#FFF3E6]/65'
                      }`}
                    >
                      <XCircle className="w-3.5 h-3.5" /> Withdraw
                    </button>
                    <button type="button" onClick={() => deleteKnowledgeEntry(e.id)} className="text-[#FFF3E6]/40 hover:text-rose-400 cursor-pointer ml-1"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <p className="text-sm text-[#FFF3E6]/80 leading-relaxed">{e.summary}</p>
                {e.contradictionNote && (
                  <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-400/25 rounded-lg px-3 py-1.5">
                    Contradiction note: {e.contradictionNote}
                  </p>
                )}
                {e.sourceUrl && /^https?:\/\//i.test(e.sourceUrl) && (
                  <a href={e.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-[#E5BC4F] hover:underline inline-block">
                    Verify original source ↗
                  </a>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <ModalSheet open={open} title="Log Verified Research Entry" onClose={() => setOpen(false)}>
        <form onSubmit={handleSave} className="space-y-3">
          <input required placeholder="Headline / Topic title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <div className="grid grid-cols-2 gap-3">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              <option>Kenyan Markets</option>
              <option>Global Markets</option>
              <option>Banking &amp; CBK</option>
              <option>Taxation &amp; Regulation</option>
              <option>Trusts &amp; Estate Planning</option>
              <option>Insurance</option>
              <option>Property &amp; Ownership</option>
              <option>Economics</option>
            </select>
            <select value={jurisdiction} onChange={(e) => setJurisdiction(e.target.value as KnowledgeEntry['jurisdiction'])} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              <option value="Kenya">Kenya</option>
              <option value="East Africa">East Africa</option>
              <option value="Global">Global</option>
            </select>
            <input required placeholder="Source (e.g., CBK, CMA, KRA)" value={sourceName} onChange={(e) => setSourceName(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
            <input required type="date" value={pubDate} onChange={(e) => setPubDate(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
            <select value={classification} onChange={(e) => setClassification(e.target.value as KnowledgeClassification)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              <option value="verified_fact">Verified Fact</option>
              <option value="reported">Reported Information</option>
              <option value="expert_opinion">Expert Opinion</option>
              <option value="forecast">Forecast</option>
              <option value="speculation">Speculation</option>
            </select>
            <select value={confidence} onChange={(e) => setConfidence(e.target.value as KnowledgeEntry['confidence'])} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              <option value="high">High Confidence</option>
              <option value="medium">Medium Confidence</option>
              <option value="low">Low Confidence</option>
            </select>
          </div>
          <input placeholder="Source URL (optional, https://...)" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <textarea required rows={3} placeholder="Concise factual summary" value={summary} onChange={(e) => setSummary(e.target.value)} className="w-full p-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <input placeholder="Contradicting report note (if any)" value={contradiction} onChange={(e) => setContradiction(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl gold-cta text-sm font-semibold cursor-pointer">Submit for QC Review</button>
        </form>
      </ModalSheet>
    </div>
  );
}
