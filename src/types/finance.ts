export type CurrencyCode = 'KES' | 'USD' | 'EUR' | 'GBP' | 'UGX' | 'TZS';

export type FundCategory =
  | 'business'
  | 'transport'
  | 'health'
  | 'education'
  | 'emergency'
  | 'custom';

export type LockType = 'none' | 'strict' | 'protected';

export type TransactionType = 'income' | 'expense' | 'savings' | 'investment' | 'transfer';

export type PaymentMethod = 'cash' | 'mpesa' | 'bank' | 'card';

export type RecurrenceRule = 'none' | 'daily' | 'weekly' | 'monthly' | 'annual';

export type GoalModule =
  | 'savings'
  | 'travel'
  | 'budget'
  | 'property'
  | 'parents'
  | 'adoption'
  | 'charity';

export type NavSection =
  | 'home'
  | 'tracker'
  | 'income'
  | 'expenses'
  | 'overview'
  | 'savings'
  | 'goals'
  | 'investments'
  | 'budgets'
  | 'funds'
  | 'travel'
  | 'property'
  | 'family'
  | 'charity'
  | 'reports'
  | 'notifications'
  | 'profiles'
  | 'security'
  | 'settings'
  | 'about'
  | 'calculator'
  | 'advisor'
  | 'markets'
  | 'kenya_invest'
  | 'wealth'
  | 'debts'
  | 'emergency'
  | 'academy'
  | 'calendar'
  | 'business'
  | 'safety'
  | 'family_plan'
  | 'simulator'
  | 'net_worth'
  | 'market_events'
  | 'invest_sim'
  | 'leverage'
  | 'protection'
  | 'retirement'
  | 'insurance'
  | 'vault'
  | 'research_qc'
  | 'help'
  | 'appearance';

export type ReportingPeriod = 'week' | 'month' | 'quarter' | 'year' | 'all';

export interface UserProfile {
  userId: string;
  displayName: string;
  email: string;
  phone?: string;
  location?: string;
  occupation?: string;
  bio?: string;
  memberSince?: string;
  role: 'member';
  reportingCurrency: CurrencyCode;
  language?: string;
  pinHash?: string;
  survivalMode?: boolean;
  biometricEnabled?: boolean;
  notificationsEnabled?: boolean;
  goalAlertsEnabled?: boolean;
  quietModeEnabled?: boolean;
  twoFactorEnabled?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FundAllocation {
  id: string;
  name: string;
  description: string;
  amount: number;
  target: number;
}

export interface Fund {
  id: string;
  userId: string;
  name: string;
  category: FundCategory;
  description?: string;
  currency: CurrencyCode;
  balance: number;
  targetAmount: number;
  lockType: LockType;
  maturityDate?: string;
  archived: boolean;
  allocations: FundAllocation[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  currency: CurrencyCode;
  baseAmount: number;
  baseCurrency: CurrencyCode;
  exchangeRateUsed: number;
  rateSource: string;
  category: string;
  title: string;
  note?: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  paymentMethod?: PaymentMethod;
  fundId?: string;
  targetFundId?: string;
  allocationName?: string;
  goalId?: string;
  recurring: boolean;
  recurrenceRule?: RecurrenceRule;
  status: 'completed' | 'scheduled';
  receiptRef?: string;
  idempotencyKey: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InvestmentItem {
  id: string;
  userId: string;
  name: string;
  amountInvested: number;
  currency: CurrencyCode;
  dateInvested: string; // YYYY-MM-DD
  expectedProfit: number;
  currentValue: number;
  status: 'active' | 'completed';
  note?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GoalLineItem {
  id: string;
  name: string;
  description: string;
  allocated: number;
  spent: number;
  status: 'completed' | 'in_progress' | 'upcoming';
}

export interface FinancialGoal {
  id: string;
  userId: string;
  module: GoalModule;
  title: string;
  subtitle?: string;
  locationOrBeneficiary?: string;
  currency: CurrencyCode;
  targetAmount: number;
  savedAmount: number;
  spentAmount: number;
  targetDate?: string;
  givingPercent?: number;
  items: GoalLineItem[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ExchangeRate {
  id: string;
  userId: string;
  fromCurrency: CurrencyCode;
  toCurrency: CurrencyCode;
  rate: number;
  source: string;
  effectiveDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Budget {
  id: string;
  userId: string;
  monthKey: string; // YYYY-MM
  category: string;
  currency: CurrencyCode;
  limitAmount: number;
  alertThresholdPct: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  severity: 'info' | 'success' | 'warning' | 'security';
  read: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt?: unknown;
  timestampIso?: string;
}

export interface BackupRecord {
  id: string;
  userId: string;
  label: string;
  recordCount: number;
  checksum: string;
  format: 'json' | 'csv';
  createdAt?: unknown;
  timestampIso?: string;
}

// ── Phase Two Addition: Financial Intelligence & Wealth Management ──

export type UiExperienceMode = 'beginner' | 'advanced';

export type AssetCategory =
  | 'cash'
  | 'property'
  | 'vehicle'
  | 'business'
  | 'investment'
  | 'sacco'
  | 'mmf'
  | 'other';

export interface AssetItem {
  id: string;
  name: string;
  category: AssetCategory;
  currency: CurrencyCode;
  currentValue: number;
  purchaseValue?: number;
  acquisitionDate?: string;
  institution?: string;
  note?: string;
  scope: 'personal' | 'business';
}

export interface LiabilityItem {
  id: string;
  name: string;
  category: 'loan' | 'mortgage' | 'credit' | 'supplier' | 'other';
  currency: CurrencyCode;
  balance: number;
  originalAmount?: number;
  interestRatePct?: number;
  lender?: string;
  dueDate?: string;
  scope: 'personal' | 'business';
}

export interface DebtPaymentLog {
  id: string;
  date: string;
  amount: number;
  note?: string;
}

export interface DebtRecord {
  id: string;
  title: string;
  lender: string;
  borrower: string;
  direction: 'owed_by_me' | 'owed_to_me';
  currency: CurrencyCode;
  originalAmount: number;
  outstandingAmount: number;
  interestRatePct: number;
  repaymentFrequency: 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'custom';
  minimumPayment: number;
  dueDate: string;
  note?: string;
  payments: DebtPaymentLog[];
}

export interface TbillBondRecord {
  id: string;
  kind: 'tbill' | 'tbond';
  issueCode: string;
  currency: CurrencyCode;
  faceValue: number;
  ratePct: number; // discount rate for T-bill, coupon rate for T-bond
  tenorDaysOrYears: number; // days for T-bill, years for T-bond
  purchasePrice: number;
  withholdingTaxPct: number;
  purchaseDate: string;
  maturityDate: string;
  isManualEntry: true;
  note?: string;
}

export interface SaccoRecord {
  id: string;
  saccoName: string;
  membershipNo?: string;
  currency: CurrencyCode;
  shareCapital: number;
  deposits: number;
  monthlyContribution: number;
  lastDividend: number;
  loanBalance: number;
  loanRatePct: number;
  isManualEntry: true;
  note?: string;
}

export interface MmfRecord {
  id: string;
  provider: string;
  currency: CurrencyCode;
  deposited: number;
  withdrawn: number;
  currentValue: number;
  publishedYieldPct: number;
  managementFeePct: number;
  lastUpdatedDate: string;
  isManualEntry: true;
  note?: string;
}

export interface StockEtfHolding {
  id: string;
  symbol: string;
  name: string;
  exchange: string;
  assetType: 'stock' | 'etf';
  currency: CurrencyCode;
  shares: number;
  avgBuyPrice: number;
  currentPrice: number;
  realisedProfit: number;
  isManualEntry: true;
  note?: string;
}

export type CalendarEventType =
  | 'income'
  | 'bill'
  | 'rent'
  | 'loan'
  | 'school_fees'
  | 'maturity'
  | 'coupon'
  | 'sacco'
  | 'savings_deadline'
  | 'other';

export interface CalendarEvent {
  id: string;
  title: string;
  type: CalendarEventType;
  date: string; // YYYY-MM-DD
  amount: number;
  currency: CurrencyCode;
  recurring: boolean;
  recurrenceRule?: RecurrenceRule;
  completed: boolean;
  reminderDaysBefore: number;
  note?: string;
}

export type BusinessEntryType =
  | 'revenue'
  | 'expense'
  | 'operating_cost'
  | 'inventory'
  | 'supplier_payment'
  | 'customer_receivable'
  | 'business_saving'
  | 'business_investment';

export interface BusinessAccount {
  id: string;
  name: string;
  currency: CurrencyCode;
  openingBalance: number;
  note?: string;
}

export interface BusinessRecord {
  id: string;
  accountId: string;
  type: BusinessEntryType;
  title: string;
  counterparty?: string;
  amount: number;
  currency: CurrencyCode;
  date: string;
  settled: boolean;
  note?: string;
}

export interface MarketWatchItem {
  id: string;
  symbol: string;
  name: string;
  market: 'kenya' | 'global';
  assetClass: 'stock' | 'etf' | 'tbill' | 'tbond' | 'mmf' | 'commodity' | 'fx';
  note?: string;
}

export interface MarketAlert {
  id: string;
  symbol: string;
  condition: 'above' | 'below' | 'news';
  targetNote: string;
  active: boolean;
}

export type FamilyRole = 'owner' | 'editor' | 'viewer';

export interface FamilyMember {
  id: string;
  name: string;
  relationship: string;
  email?: string;
  role: FamilyRole;
  accessGranted: boolean;
}

export interface FamilySharedPlan {
  id: string;
  title: string;
  category: 'household_budget' | 'shared_goal' | 'school_fees' | 'emergency' | 'event';
  currency: CurrencyCode;
  targetAmount: number;
  contributedAmount: number;
  dueDate?: string;
  members: FamilyMember[];
  note?: string;
}

export interface WealthStoreState {
  uiMode: UiExperienceMode;
  assets: AssetItem[];
  liabilities: LiabilityItem[];
  debts: DebtRecord[];
  tbillBonds: TbillBondRecord[];
  saccos: SaccoRecord[];
  mmfs: MmfRecord[];
  holdings: StockEtfHolding[];
  calendarEvents: CalendarEvent[];
  businessAccounts: BusinessAccount[];
  businessRecords: BusinessRecord[];
  watchlist: MarketWatchItem[];
  marketAlerts: MarketAlert[];
  familyPlans: FamilySharedPlan[];
  completedLessons: string[];
  essentialMonthlyOverride: number | null;
  // ── Phase Two Expansion: Generational Wealth & Intelligence ──
  netWorthSnapshots: NetWorthSnapshot[];
  insurancePolicies: InsurancePolicy[];
  vaultDocuments: VaultDocumentRecord[];
  businessEntities: BusinessEntity[];
  knowledgeEntries: KnowledgeEntry[];
  passiveIncomeItems: PassiveIncomeItem[];
  simTrades: SimTradeRecord[];
  // ── UX, Onboarding, Personalised Learning & News Alert Preferences ──
  learningLevel: LearningLevel;
  themeVariant: ThemeVariant;
  onboardingCompleted: boolean;
  dashboardPrefs: DashboardSectionPrefs;
  newsAlertPrefs: NewsAlertPrefs;
  appearance: AppearanceSettings;
}

export type ThemeMode = 'dark' | 'light' | 'system';

export type ThemePresetId =
  | 'midnight_elite'
  | 'elegant_light'
  | 'royal_blue'
  | 'emerald_luxury'
  | 'sunset'
  | 'ocean'
  | 'lavender'
  | 'rose_gold'
  | 'nature'
  | 'minimal_grey';

export type AccentId =
  | 'theme'
  | 'gold'
  | 'emerald'
  | 'sapphire'
  | 'coral'
  | 'turquoise'
  | 'violet'
  | 'rose_gold'
  | 'sage'
  | 'silver';

export type CardStyle = 'solid' | 'glass' | 'bordered';
export type CornerStyle = 'rounded' | 'standard';
export type DensityMode = 'comfortable' | 'compact';
export type AnimationMode = 'standard' | 'reduced';
export type BackgroundKind = 'none' | 'image' | 'gradient' | 'solid' | 'upload' | 'remote';

export interface AppearanceSettings {
  mode: ThemeMode;
  preset: ThemePresetId;
  accent: AccentId;
  cardStyle: CardStyle;
  corners: CornerStyle;
  density: DensityMode;
  motion: AnimationMode;
  backgroundKind: BackgroundKind;
  backgroundId: string; // preset image/gradient/solid ID
  customBackgroundDataUrl?: string; // compressed offline data URL for uploaded photo
  remoteBackgroundUrl?: string; // verified live online wallpaper URL
  remoteBackgroundTitle?: string;
  remoteBackgroundCredit?: string;
  bgBrightness: number; // 35..130 (%)
  bgBlur: number; // 0..20 (px)
  bgOverlay: number; // 0..95 (%)
}

export type LearningLevel =
  | 'rookie'
  | 'beginner'
  | 'intermediate'
  | 'advanced'
  | 'professional'
  | 'architect';

export type ThemeVariant = 'obsidian' | 'emerald' | 'charcoal';

export interface DashboardSectionPrefs {
  showHealthOverview: boolean;
  showQuickShortcuts: boolean;
  showAllocation70101010: boolean;
  showCharts: boolean;
  showUpcomingCommitments: boolean;
  showTipsAndHeadlines: boolean;
  showActiveFunds: boolean;
}

export interface NewsAlertPrefs {
  marketOpenClose: boolean;
  nseAnnouncements: boolean;
  corporateActions: boolean;
  dividends: boolean;
  treasuryAuctions: boolean;
  interestRateChanges: boolean;
  crashesAndRecoveries: boolean;
  globalDevelopments: boolean;
}

export interface NewsArticle {
  id: string;
  title: string;
  publisher: string;
  sourceFeed: string;
  url: string;
  publishedAt: string;
  region: 'kenya' | 'global';
  categories: string[];
  summary: string;
  whyItMatters: string;
  investorImplications: string;
  classification: 'confirmed_fact' | 'reported' | 'analyst_opinion' | 'speculation';
  possibleConflict?: boolean;
  status: 'approved' | 'withdrawn';
}

export type ValuationTrust = 'verified' | 'estimate' | 'manual';

export interface NetWorthSnapshot {
  id: string;
  date: string; // YYYY-MM-DD
  currency: CurrencyCode;
  exchangeRateNote: string;
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  realisedGains: number;
  unrealisedGains: number;
  trustLevel: ValuationTrust;
  note?: string;
}

export interface InsuranceClaimLog {
  id: string;
  date: string;
  amount: number;
  status: 'submitted' | 'approved' | 'paid' | 'declined';
  note?: string;
}

export interface InsurancePolicy {
  id: string;
  policyType:
    | 'life'
    | 'health'
    | 'motor'
    | 'property'
    | 'fire'
    | 'business'
    | 'professional_indemnity'
    | 'public_liability'
    | 'directors_officers'
    | 'credit_life'
    | 'income_protection';
  provider: string;
  policyNumber: string;
  currency: CurrencyCode;
  coverageAmount: number;
  premiumAmount: number;
  premiumFrequency: 'monthly' | 'quarterly' | 'annual';
  renewalDate: string;
  beneficiaries: string;
  exclusions?: string;
  claims: InsuranceClaimLog[];
}

export interface VaultDocumentRecord {
  id: string;
  title: string;
  category:
    | 'will'
    | 'trust'
    | 'insurance'
    | 'property'
    | 'share_certificate'
    | 'investment_statement'
    | 'business_ownership'
    | 'loan_agreement'
    | 'power_of_attorney'
    | 'other';
  createdAtIso: string;
  accessLabel: 'private_only' | 'executor_designated' | 'family_restricted';
  // AES-GCM encrypted payload (base64); plaintext is NEVER stored
  encryptedPayloadB64: string;
  ivB64: string;
  saltB64: string;
  originalFileName?: string;
  mimeType?: string;
}

export interface BusinessEntity {
  id: string;
  name: string;
  sector: string;
  currency: CurrencyCode;
  ownershipPct: number;
  totalShares: number;
  annualRevenueEst: number;
  annualProfitEst: number;
  totalAssetsEst: number;
  totalLiabilitiesEst: number;
  dividendsPaidYtd: number;
  note?: string;
}

export type KnowledgeClassification =
  | 'verified_fact'
  | 'reported'
  | 'expert_opinion'
  | 'forecast'
  | 'speculation';

export interface KnowledgeEntry {
  id: string;
  title: string;
  category: string;
  jurisdiction: 'Kenya' | 'Global' | 'East Africa';
  sourceName: string;
  sourceUrl?: string;
  publishedDate: string;
  collectedDate: string;
  classification: KnowledgeClassification;
  confidence: 'high' | 'medium' | 'low';
  status: 'pending' | 'approved' | 'withdrawn';
  summary: string;
  contradictionNote?: string;
  reviewedBy?: string;
}

export interface PassiveIncomeItem {
  id: string;
  name: string;
  sourceType: 'dividend' | 'bond_coupon' | 'mmf' | 'rental' | 'pension' | 'business' | 'other';
  currency: CurrencyCode;
  monthlyAmount: number;
  note?: string;
}

export interface SimTradeRecord {
  id: string;
  instrument: string;
  assetType: 'stock' | 'etf' | 'bond' | 'sacco' | 'mmf';
  units: number;
  entryPrice: number;
  exitPrice: number;
  dividendsPerUnit: number;
  entryFeePct: number;
  exitFeePct: number;
  taxPctOnGain: number;
  years: number;
  netProfit: number;
  netReturnPct: number;
  createdDate: string;
}


