import React, { useMemo, useState } from 'react';
import { Lock, Plus, Shield, Trash2, Unlock } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useWealth } from '../context/WealthContext';
import { CURRENCIES, daysUntil, formatMoney } from '../lib/currency';
import { decryptVaultPayload, encryptVaultPayload } from '../lib/vaultCrypto';
import { Card, EmptyState, ModalSheet, PageHeading } from '../components/ui/Primitives';
import type { CurrencyCode, InsurancePolicy, VaultDocumentRecord } from '../types/finance';

export function InsuranceVaultView({ initialTab = 'insurance' }: { initialTab?: 'insurance' | 'vault' }) {
  const { reportingCurrency, hideBalances, convert, metrics } = useFinance();
  const {
    state,
    upsertInsurancePolicy,
    addInsuranceClaim,
    deleteInsurancePolicy,
    addVaultDocument,
    deleteVaultDocument,
  } = useWealth();

  const [tab, setTab] = useState<'insurance' | 'vault'>(initialTab);

  // Insurance Modal
  const [insOpen, setInsOpen] = useState(false);
  const [pType, setPType] = useState<InsurancePolicy['policyType']>('health');
  const [pProv, setPProv] = useState('');
  const [pNum, setPNum] = useState('');
  const [pCur, setPCur] = useState<CurrencyCode>(reportingCurrency);
  const [pCov, setPCov] = useState('');
  const [pPrem, setPPrem] = useState('');
  const [pFreq, setPFreq] = useState<InsurancePolicy['premiumFrequency']>('annual');
  const [pRenew, setPRenew] = useState(new Date().toISOString().slice(0, 10));
  const [pBenef, setPBenef] = useState('');
  const [pExcl, setPExcl] = useState('');

  // Claim log modal
  const [claimPolId, setClaimPolId] = useState<string | null>(null);
  const [claimAmt, setClaimAmt] = useState('');
  const [claimNote, setClaimNote] = useState('');

  // Vault state (AES-256-GCM encrypted locally)
  const [vOpen, setVOpen] = useState(false);
  const [vTitle, setVTitle] = useState('');
  const [vCat, setVCat] = useState<VaultDocumentRecord['category']>('will');
  const [vAccess, setVAccess] = useState<VaultDocumentRecord['accessLabel']>('private_only');
  const [vContent, setVContent] = useState('');
  const [vPass, setVPass] = useState('');
  const [vErr, setVErr] = useState('');

  const [unlockDoc, setUnlockDoc] = useState<VaultDocumentRecord | null>(null);
  const [unlockPass, setUnlockPass] = useState('');
  const [decryptedText, setDecryptedText] = useState('');
  const [unlockErr, setUnlockErr] = useState('');

  const fmt = (n: number, c: CurrencyCode = reportingCurrency) =>
    hideBalances ? '••••••' : formatMoney(n, c);

  const coverageGap = useMemo(() => {
    const annualIncome = Math.max(metrics.monthlyIncome * 12, 0);
    const recommendedLife = annualIncome * 10; // standard 10x income rule-of-thumb
    const actualLife = state.insurancePolicies
      .filter((p) => p.policyType === 'life')
      .reduce((s, p) => s + convert(p.coverageAmount, p.currency, reportingCurrency).convertedAmount, 0);
    const hasHealth = state.insurancePolicies.some((p) => p.policyType === 'health');
    const annualPremiums = state.insurancePolicies.reduce((s, p) => {
      const mult = p.premiumFrequency === 'monthly' ? 12 : p.premiumFrequency === 'quarterly' ? 4 : 1;
      return s + convert(p.premiumAmount * mult, p.currency, reportingCurrency).convertedAmount;
    }, 0);
    return { recommendedLife, actualLife, lifeGap: Math.max(0, recommendedLife - actualLife), hasHealth, annualPremiums };
  }, [state.insurancePolicies, metrics.monthlyIncome, convert, reportingCurrency]);

  const handleSavePolicy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pProv.trim()) return;
    upsertInsurancePolicy({
      policyType: pType,
      provider: pProv.trim(),
      policyNumber: pNum.trim() || 'PENDING',
      currency: pCur,
      coverageAmount: Number(pCov) || 0,
      premiumAmount: Number(pPrem) || 0,
      premiumFrequency: pFreq,
      renewalDate: pRenew,
      beneficiaries: pBenef.trim() || 'Unspecified',
      exclusions: pExcl.trim() || undefined,
    });
    setPProv('');
    setPNum('');
    setPCov('');
    setPPrem('');
    setPBenef('');
    setPExcl('');
    setInsOpen(false);
  };

  const handleSaveClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimPolId || !claimAmt) return;
    addInsuranceClaim(claimPolId, {
      date: new Date().toISOString().slice(0, 10),
      amount: Number(claimAmt) || 0,
      status: 'submitted',
      note: claimNote.trim() || undefined,
    });
    setClaimAmt('');
    setClaimNote('');
    setClaimPolId(null);
  };

  const handleEncryptDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    setVErr('');
    if (!vTitle.trim() || !vContent.trim() || vPass.length < 6) {
      setVErr('Provide a title, document notes/content, and a passphrase of at least 6 characters.');
      return;
    }
    try {
      const enc = await encryptVaultPayload(vContent, vPass);
      addVaultDocument({
        title: vTitle.trim(),
        category: vCat,
        createdAtIso: new Date().toISOString(),
        accessLabel: vAccess,
        ...enc,
      });
      setVTitle('');
      setVContent('');
      setVPass('');
      setVOpen(false);
    } catch {
      setVErr('Encryption failed in this browser environment.');
    }
  };

  const handleDecrypt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockDoc) return;
    setUnlockErr('');
    setDecryptedText('');
    try {
      const text = await decryptVaultPayload(
        unlockDoc.encryptedPayloadB64,
        unlockDoc.ivB64,
        unlockDoc.saltB64,
        unlockPass,
      );
      setDecryptedText(text);
    } catch {
      setUnlockErr('Wrong passphrase or corrupted document payload.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="RISK & SECURITY"
        title={tab === 'insurance' ? 'Insurance &' : 'Estate & Document'}
        emphasis={tab === 'insurance' ? 'Risk Portfolio' : 'Encrypted Vault'}
        subtitle={
          tab === 'insurance'
            ? 'Track policies, premiums, renewals, beneficiaries, exclusions, claims, and possible coverage gaps.'
            : 'AES-256-GCM encrypted on-device storage for wills, trust deeds, titles, share certificates, and POAs. Never sent to AI or other users.'
        }
        action={
          tab === 'insurance' ? (
            <button type="button" onClick={() => setInsOpen(true)} className="min-h-[40px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
              <Plus className="w-4 h-4" /> Add Policy
            </button>
          ) : (
            <button type="button" onClick={() => setVOpen(true)} className="min-h-[40px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
              <Lock className="w-4 h-4" /> Encrypt &amp; Store
            </button>
          )
        }
      />

      <div className="inline-flex rounded-xl p-1 bg-[#0C0F0D] border border-white/10">
        <button type="button" onClick={() => setTab('insurance')} className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${tab === 'insurance' ? 'bg-[#0B6B3A]/45 text-[#FFF3E6]' : 'text-[#FFF3E6]/60'}`}>
          <Shield className="w-3.5 h-3.5" /> Insurance Portfolio
        </button>
        <button type="button" onClick={() => setTab('vault')} className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${tab === 'vault' ? 'bg-[#0B6B3A]/45 text-[#FFF3E6]' : 'text-[#FFF3E6]/60'}`}>
          <Lock className="w-3.5 h-3.5" /> Encrypted Vault
        </button>
      </div>

      {tab === 'insurance' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card accent="emerald">
              <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Annual Premiums</p>
              <p className="font-mono-num text-xl font-semibold text-[#FFF3E6] mt-1">{fmt(coverageGap.annualPremiums)}</p>
            </Card>
            <Card accent="gold">
              <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Est. Life Cover Gap (10x rule)</p>
              <p className="font-mono-num text-xl font-semibold text-[#E5BC4F] mt-1">{fmt(coverageGap.lifeGap)}</p>
              <p className="text-[10px] text-[#FFF3E6]/50 mt-0.5">Illustrative heuristic — review with licensed broker</p>
            </Card>
            <Card>
              <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Health Cover Status</p>
              <p className={`text-base font-semibold mt-1 ${coverageGap.hasHealth ? 'text-[#1FA34A]' : 'text-amber-300'}`}>
                {coverageGap.hasHealth ? 'Active Policy Logged' : 'No Health Policy Logged'}
              </p>
            </Card>
          </div>

          {state.insurancePolicies.length === 0 ? (
            <EmptyState
              icon={<Shield className="w-5 h-5" />}
              title="No insurance policies logged"
              description="Record life, health, motor, property, fire, business, PI, or credit life policies and track renewals."
              actionLabel="Add Policy"
              onAction={() => setInsOpen(true)}
            />
          ) : (
            <div className="space-y-3">
              {state.insurancePolicies.map((p) => {
                const d = daysUntil(p.renewalDate);
                return (
                  <Card key={p.id} className="space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#FFF3E6] capitalize">
                          {p.provider} · {p.policyType.replace(/_/g, ' ')}
                        </p>
                        <p className="text-xs text-[#FFF3E6]/60">
                          Policy #{p.policyNumber} · Beneficiary: {p.beneficiaries} · Renews {p.renewalDate}
                          {d !== null && d <= 30 && <span className="text-amber-300 font-semibold"> ({d <= 0 ? 'Due' : `In ${d}d`})</span>}
                        </p>
                        {p.exclusions && <p className="text-[11px] text-[#FFF3E6]/50 mt-0.5">Exclusions: {p.exclusions}</p>}
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="text-right">
                          <p className="font-mono-num text-sm font-semibold text-[#1FA34A]">{fmt(p.coverageAmount, p.currency)}</p>
                          <p className="text-[11px] font-mono-num text-[#FFF3E6]/55">{fmt(p.premiumAmount, p.currency)} / {p.premiumFrequency}</p>
                        </div>
                        <button type="button" onClick={() => setClaimPolId(p.id)} className="min-h-[34px] px-2.5 rounded-lg border border-white/15 text-[11px] text-[#E5BC4F] cursor-pointer">Log Claim</button>
                        <button type="button" onClick={() => deleteInsurancePolicy(p.id)} className="text-[#FFF3E6]/45 hover:text-rose-400 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                    {p.claims.length > 0 && (
                      <div className="pt-2 border-t border-white/[0.06] space-y-1 text-xs text-[#FFF3E6]/70">
                        {p.claims.map((c) => (
                          <p key={c.id} className="flex justify-between">
                            <span>Claim {c.date} ({c.status}){c.note ? ` · ${c.note}` : ''}</span>
                            <span className="font-mono-num">{fmt(c.amount, p.currency)}</span>
                          </p>
                        ))}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'vault' && (
        <div className="space-y-4">
          <Card accent="emerald" className="py-3 px-4 flex items-start gap-2.5 text-xs text-[#FFF3E6]/75">
            <Lock className="w-4 h-4 text-[#1FA34A] shrink-0 mt-0.5" />
            <p>
              <strong className="text-[#FFF3E6]">Zero-Knowledge Client Encryption:</strong> Documents are encrypted inside your browser using <strong className="text-[#1FA34A]">PBKDF2 + AES-256-GCM</strong>. Your passphrase is never stored — if forgotten, encrypted notes cannot be recovered. Plaintext is never sent to AI or other users.
            </p>
          </Card>

          {state.vaultDocuments.length === 0 ? (
            <EmptyState
              icon={<Lock className="w-5 h-5" />}
              title="Your encrypted vault is empty"
              description="Securely store references, serial numbers, locations, and notes for wills, trusts, property titles, share certificates, and POAs."
              actionLabel="Encrypt & Store Document"
              onAction={() => setVOpen(true)}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.vaultDocuments.map((doc) => (
                <Card key={doc.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#FFF3E6] truncate">{doc.title}</p>
                    <p className="text-[11px] text-[#FFF3E6]/55 capitalize">
                      {doc.category.replace(/_/g, ' ')} · {doc.accessLabel.replace(/_/g, ' ')}
                    </p>
                    <p className="text-[10px] text-[#1FA34A] font-mono-num mt-0.5">
                      AES-256-GCM Encrypted · {doc.createdAtIso.slice(0, 10)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setUnlockDoc(doc);
                        setUnlockPass('');
                        setDecryptedText('');
                        setUnlockErr('');
                      }}
                      className="min-h-[36px] px-3 rounded-lg emerald-cta text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5" /> Open
                    </button>
                    <button type="button" onClick={() => deleteVaultDocument(doc.id)} className="text-[#FFF3E6]/45 hover:text-rose-400 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      <ModalSheet open={insOpen} title="Add Insurance Policy" onClose={() => setInsOpen(false)}>
        <form onSubmit={handleSavePolicy} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <select value={pType} onChange={(e) => setPType(e.target.value as InsurancePolicy['policyType'])} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              <option value="health">Health / Medical</option>
              <option value="life">Life Insurance</option>
              <option value="motor">Motor</option>
              <option value="property">Property / Home</option>
              <option value="fire">Fire</option>
              <option value="business">Business</option>
              <option value="professional_indemnity">Professional Indemnity</option>
              <option value="public_liability">Public Liability</option>
              <option value="directors_officers">Directors &amp; Officers</option>
              <option value="credit_life">Credit Life</option>
              <option value="income_protection">Income Protection</option>
            </select>
            <select value={pCur} onChange={(e) => setPCur(e.target.value as CurrencyCode)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
            </select>
          </div>
          <input required placeholder="Provider / Insurer" value={pProv} onChange={(e) => setPProv(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Policy Number" value={pNum} onChange={(e) => setPNum(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
            <input type="date" value={pRenew} onChange={(e) => setPRenew(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
            <input type="number" placeholder="Coverage Amount" value={pCov} onChange={(e) => setPCov(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            <input type="number" placeholder="Premium Amount" value={pPrem} onChange={(e) => setPPrem(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
          </div>
          <select value={pFreq} onChange={(e) => setPFreq(e.target.value as InsurancePolicy['premiumFrequency'])} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
            <option value="annual">Annual Premium</option>
            <option value="quarterly">Quarterly Premium</option>
            <option value="monthly">Monthly Premium</option>
          </select>
          <input placeholder="Beneficiaries" value={pBenef} onChange={(e) => setPBenef(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <input placeholder="Key Exclusions (optional)" value={pExcl} onChange={(e) => setPExcl(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl gold-cta text-sm font-semibold cursor-pointer">Save Policy</button>
        </form>
      </ModalSheet>

      <ModalSheet open={Boolean(claimPolId)} title="Log Insurance Claim" onClose={() => setClaimPolId(null)}>
        <form onSubmit={handleSaveClaim} className="space-y-3">
          <input required type="number" step="0.01" placeholder="Claim amount" value={claimAmt} onChange={(e) => setClaimAmt(e.target.value)} className="w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
          <input placeholder="Claim summary / reference" value={claimNote} onChange={(e) => setClaimNote(e.target.value)} className="w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl emerald-cta text-sm font-semibold cursor-pointer">Record Claim</button>
        </form>
      </ModalSheet>

      <ModalSheet open={vOpen} title="Encrypt Document Record" onClose={() => setVOpen(false)}>
        <form onSubmit={handleEncryptDoc} className="space-y-3">
          <input required placeholder="Document title (e.g., Land Title LR 1234/5, Original Will)" value={vTitle} onChange={(e) => setVTitle(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <div className="grid grid-cols-2 gap-3">
            <select value={vCat} onChange={(e) => setVCat(e.target.value as VaultDocumentRecord['category'])} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              <option value="will">Will</option>
              <option value="trust">Trust Deed</option>
              <option value="insurance">Insurance Policy</option>
              <option value="property">Property Title</option>
              <option value="share_certificate">Share Certificate</option>
              <option value="investment_statement">Investment Statement</option>
              <option value="business_ownership">Business Ownership</option>
              <option value="loan_agreement">Loan Agreement</option>
              <option value="power_of_attorney">Power of Attorney</option>
              <option value="other">Other</option>
            </select>
            <select value={vAccess} onChange={(e) => setVAccess(e.target.value as VaultDocumentRecord['accessLabel'])} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              <option value="private_only">Private Only</option>
              <option value="executor_designated">Executor Designated</option>
              <option value="family_restricted">Family Restricted</option>
            </select>
          </div>
          <textarea required rows={4} placeholder="Protected details, reference numbers, lawyer contact, storage location..." value={vContent} onChange={(e) => setVContent(e.target.value)} className="w-full p-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <input required type="password" minLength={6} placeholder="Vault passphrase (min 6 chars — never saved)" value={vPass} onChange={(e) => setVPass(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          {vErr && <p className="text-xs text-rose-400">{vErr}</p>}
          <button type="submit" className="w-full min-h-[44px] rounded-xl gold-cta text-sm font-semibold cursor-pointer">Encrypt &amp; Save Locally</button>
        </form>
      </ModalSheet>

      <ModalSheet open={Boolean(unlockDoc)} title={unlockDoc?.title || 'Decrypt Document'} onClose={() => setUnlockDoc(null)}>
        <form onSubmit={handleDecrypt} className="space-y-3">
          <input required type="password" placeholder="Enter passphrase to decrypt" value={unlockPass} onChange={(e) => setUnlockPass(e.target.value)} className="w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <button type="submit" className="w-full min-h-[42px] rounded-xl emerald-cta text-xs font-semibold cursor-pointer">Decrypt</button>
          {unlockErr && <p className="text-xs text-rose-400">{unlockErr}</p>}
          {decryptedText && (
            <div className="p-3.5 rounded-xl bg-[#050505] border border-[#1FA34A]/40 text-sm text-[#FFF3E6] whitespace-pre-wrap">
              {decryptedText}
            </div>
          )}
        </form>
      </ModalSheet>
    </div>
  );
}
