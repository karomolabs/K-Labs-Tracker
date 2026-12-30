import React, { useState } from 'react';
import { CheckSquare, ShieldAlert, Scale, Square } from 'lucide-react';
import { Card, PageHeading } from '../components/ui/Primitives';

type ProtTab = 'trusts' | 'poa' | 'property' | 'insurance' | 'wills' | 'rights' | 'asset_prot';

const TOPICS: Record<
  ProtTab,
  {
    title: string;
    jurisdiction: string;
    summary: string;
    points: string[];
    resources: string[];
  }
> = {
  trusts: {
    title: 'Trusts & Family Governance',
    jurisdiction: 'Kenya (Trustees Perpetual Succession Act & Tax Laws) · General Concepts',
    summary:
      'A trust separates legal ownership (held by trustees) from beneficial enjoyment (held for beneficiaries). Common legitimate structures include family trusts and charitable trusts, both revocable and irrevocable where legally applicable.',
    points: [
      'Key roles: Settlor (creates/funds trust), Trustee (manages assets under fiduciary duty), Beneficiary (receives defined benefits).',
      'Kenya establishment steps: draft Trust Deed with an Advocate, apply for stamp duty assessment, register under the Trustees (Perpetual Succession) Act or Registry of Documents, apply for KRA PIN & verify tax rules.',
      'Trustee duties: loyalty, prudence, keeping proper accounts, avoiding conflicts of interest, distributing strictly according to the trust deed.',
      'Always seek a qualified Kenyan advocate & tax advisor — trust taxation and reporting rules change via Finance Acts.',
    ],
    resources: ['Business Registration Service (BRS Kenya)', 'Kenya Law (kenyalaw.org)', 'Kenya Revenue Authority (KRA)', 'Law Society of Kenya (LSK)'],
  },
  poa: {
    title: 'Power of Attorney (POA)',
    jurisdiction: 'Kenya (Powers of Attorney Act / Land Act) · International Principles',
    summary:
      'A legal document authorizing a trusted person (the attorney/donee) to act on your behalf (the principal/donor) in specified financial, legal, or property matters.',
    points: [
      'Types: General POA (broad powers), Specific/Limited POA (one defined transaction or period), Enduring/Lasting structures where recognized by local law.',
      'Execution & Registration: properly signed, witnessed, stamped, and registered where land or property transfers are involved.',
      'Abuse prevention: limit scope and duration, forbid self-dealing without independent consent, require written accounting, and retain revocation documents.',
      'Always confirm revocation formalities directly with the land/documents registry if revoking a registered POA.',
    ],
    resources: ['Law Society of Kenya (LSK)', 'Ministry of Lands (Ardhisasa)', 'Official Registry of Documents'],
  },
  property: {
    title: 'Property, Land & Ownership Rights',
    jurisdiction: 'Kenya (Land Registration Act / Companies Act) · General Principles',
    summary:
      'Clear, verified legal title protects wealth against disputes, forgery, and fraudulent transfers across land, real estate, company shares, and intellectual property.',
    points: [
      'Land title verification: conduct official land registry searches (e.g., Ardhisasa in Kenya), inspect physical beacons, verify historical green card / ownership chain, and check cautions/encumbrances.',
      'Company ownership: maintain updated CR12 / beneficial ownership filings, share certificates, and shareholder agreements.',
      'Joint ownership: understand joint tenancy (right of survivorship) vs tenancy in common (defined inheritable shares).',
      'Intellectual property: register trademarks, patents, and copyrights with KIPI / relevant national IP office.',
    ],
    resources: ['Ministry of Lands — Ardhisasa', 'Business Registration Service (BRS)', 'Kenya Industrial Property Institute (KIPI)'],
  },
  insurance: {
    title: 'Insurance & Risk Transfer Education',
    jurisdiction: 'Kenya (IRA Regulated) · International Principles',
    summary:
      'Insurance transfers catastrophic low-probability financial risks (death, severe illness, fire, liability lawsuits) so one emergency cannot wipe out decades of savings.',
    points: [
      'Personal covers: Life, Health/Medical, Motor, Property/Home, Fire, Income Protection, and Credit Life.',
      'Business covers: Commercial Property, Public Liability, Professional Indemnity, Directors & Officers (D&O), and Business Interruption.',
      'Always read policy exclusions, waiting periods, deductibles/excess, claim deadlines, and named beneficiaries carefully.',
      'Verify the insurer and broker are licensed by the Insurance Regulatory Authority (IRA Kenya) before paying premiums.',
    ],
    resources: ['Insurance Regulatory Authority (IRA Kenya)', 'Policyholders Compensation Fund (PCF)'],
  },
  wills: {
    title: 'Wills, Probate & Estate Planning',
    jurisdiction: 'Kenya (Law of Succession Act) · General Principles',
    summary:
      'A valid will instructs how your assets are administered and distributed after death, helping families avoid protracted disputes and unintended intestacy rules.',
    points: [
      'Choose trustworthy executors (and alternates) capable of handling legal administration and impartial distribution.',
      'Keep an up-to-date estate inventory: bank accounts, SACCOs, MMFs, T-bills/bonds, shares, property titles, insurance policies, debts, and digital assets.',
      'Plan business succession early with buy-sell agreements and documented ownership records.',
      'Store original signed wills securely and record their location in your encrypted Estate & Document Vault.',
    ],
    resources: ['Judiciary of Kenya (Probate & Administration)', 'Kenya Law (Law of Succession Act)', 'Qualified Succession Advocate'],
  },
  rights: {
    title: 'Financial & Consumer Rights',
    jurisdiction: 'Kenya (CBK / CMA / IRA / ODPC / Constitution) · General Principles',
    summary:
      'Knowing your rights as a borrower, bank customer, shareholder, policyholder, and data subject gives you structured remedies when disputes arise.',
    points: [
      'Data protection: under Kenya’s Data Protection Act (ODPC), you have rights regarding lawful collection, accuracy, and consent for personal data.',
      'Borrower rights: right to clear disclosure of total loan cost, fees, and interest rates; regulated digital lenders fall under CBK oversight.',
      'Banking & insurance complaints: escalate formally first in writing to the provider, then to the relevant regulator (CBK, CMA, IRA, SASRA, or Competition Authority).',
      'Shareholder rights: access audited financial statements, attend AGMs, vote on major resolutions, and receive declared dividends.',
    ],
    resources: ['Central Bank of Kenya (CBK)', 'Capital Markets Authority (CMA)', 'Office of the Data Protection Commissioner (ODPC)', 'SASRA'],
  },
  asset_prot: {
    title: 'Asset Protection & Fraud Defense',
    jurisdiction: 'Kenya & Global · Lawful Defense Only',
    summary:
      'Lawful asset protection defends legitimate ownership against theft, forgery, identity fraud, unauthorized loans, and trustee misconduct — never for hiding assets from lawful creditors or evading taxes.',
    points: [
      'Enable SMS/email alerts on land registry accounts (e.g., Ardhisasa), bank accounts, and company BRS records to catch unauthorized changes early.',
      'Use strong unique passwords, MFA, and encrypted document storage — never email clear scans of IDs/titles to unverified contacts.',
      'Verify CR12 beneficial ownership annually and require dual-signatory authorization for large company transactions.',
      'Keep clear independent audit trails for any trust or family estate accounts to deter trustee misconduct.',
    ],
    resources: ['DCI Kenya / Cybercrime Reporting', 'BRS & Ardhisasa Alerts', 'Independent Legal Counsel'],
  },
};

const CHECKLIST_ITEMS = [
  'I have verified official land/title ownership and checked for cautions or encumbrances.',
  'My bank, SACCO, and investment accounts have strong MFA/PIN security enabled.',
  'I keep a written inventory of major assets, liabilities, and insurance beneficiaries.',
  'I have checked that my investment/insurance providers appear on official regulator lists.',
  'I store encrypted copies of critical legal documents with clear access rules.',
];

export function WealthProtectionView() {
  const [tab, setTab] = useState<ProtTab>('trusts');
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const info = TOPICS[tab];

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="LEGACY & GOVERNANCE"
        title="Wealth Protection &"
        emphasis="Legal Intelligence"
        subtitle="Understand trusts, powers of attorney, property rights, wills, insurance, financial rights, and lawful asset-protection checklists."
      />

      <Card accent="gold" className="py-3.5 px-4 flex items-start gap-2.5 text-xs text-[#FFF3E6]/75">
        <ShieldAlert className="w-4 h-4 text-[#D4A017] shrink-0 mt-0.5" />
        <p>
          <strong className="text-[#FFF3E6]">Legal Education Only — Not Legal Advice.</strong> Always verify current laws with qualified advocates and official registries. This module never provides methods for evading taxes, defrauding beneficiaries, or defeating lawful creditors/court orders.
        </p>
      </Card>

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ['trusts', 'Trusts'],
            ['poa', 'Power of Attorney'],
            ['property', 'Property & Ownership'],
            ['insurance', 'Insurance'],
            ['wills', 'Wills & Estates'],
            ['rights', 'Financial Rights'],
            ['asset_prot', 'Asset Protection'],
          ] as [ProtTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[38px] px-3 rounded-xl text-xs font-medium cursor-pointer border ${
              tab === id
                ? 'bg-[#0B6B3A]/40 border-[#1FA34A]/60 text-[#FFF3E6]'
                : 'bg-[#0C0F0D] border-white/10 text-[#FFF3E6]/65 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <Card accent="emerald" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold text-[#FFF3E6] flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#D4A017]" /> {info.title}
          </h2>
          <span className="text-[11px] text-[#E5BC4F]">{info.jurisdiction}</span>
        </div>
        <p className="text-sm text-[#FFF3E6]/80 leading-relaxed">{info.summary}</p>
        <ul className="space-y-2 text-sm text-[#FFF3E6]/80 list-disc pl-5">
          {info.points.map((pt) => (
            <li key={pt} className="leading-relaxed">{pt}</li>
          ))}
        </ul>
        <div className="pt-3 border-t border-white/[0.08]">
          <p className="text-[10px] uppercase tracking-wider text-[#FFF3E6]/50 mb-1.5">Official &amp; Professional Resources to Verify</p>
          <div className="flex flex-wrap gap-2">
            {info.resources.map((r) => (
              <span key={r} className="text-[11px] px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-[#FFF3E6]/75">
                {r}
              </span>
            ))}
          </div>
        </div>
      </Card>

      <Card className="space-y-3">
        <h3 className="font-display text-lg font-semibold text-[#FFF3E6]">Personal Protection Readiness Checklist</h3>
        <div className="space-y-2">
          {CHECKLIST_ITEMS.map((item, idx) => (
            <button
              key={item}
              type="button"
              onClick={() => setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }))}
              className="w-full text-left flex items-start gap-2.5 text-xs text-[#FFF3E6]/80 cursor-pointer py-1"
            >
              {checked[idx] ? (
                <CheckSquare className="w-4 h-4 text-[#1FA34A] shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-[#FFF3E6]/40 shrink-0 mt-0.5" />
              )}
              <span className={checked[idx] ? 'line-through text-[#FFF3E6]/45' : ''}>{item}</span>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
