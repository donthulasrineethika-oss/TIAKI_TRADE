export type MarketExchange = 'NSE' | 'BSE' | 'NASDAQ';

export type DataSourceKind = 'sample_development' | 'authorised_delayed';

export type AppModuleOrigin = 'mode2_practice' | 'mode1_historical';

export type ProviderActivationState =
  | 'active_sample_only'
  | 'disabled_awaiting_permission'
  | 'error';

export interface MarketInstrument {
  instrumentKey: string; // e.g. NSE:ABCTECH
  symbol: string;
  companyName: string;
  exchange: MarketExchange;
  isinPlaceholder: string | null;
  sector: string;
  currency: 'INR' | 'USD';
  appModuleOrigin: AppModuleOrigin;
  linkedAppId: string;
  dataSourceKind: DataSourceKind;
  isActive: boolean;
}

export interface OhlcvRecord {
  instrumentKey: string;
  symbol: string;
  exchange: MarketExchange;
  originalExchangeDate: string; // YYYY-MM-DD (original exchange trading date)
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  adjustedClose?: number;
  corporateActionNote?: string;
  dataSourceKind: DataSourceKind;
  sourceLabel: string;
  ingestedAt: string; // ISO UTC timestamp
}

export type MarketDataValidationCode =
  | 'INVALID_SYMBOL'
  | 'INVALID_EXCHANGE'
  | 'INCORRECT_INSTRUMENT_MAPPING'
  | 'INVALID_DATE'
  | 'FUTURE_DATE'
  | 'LAG_COMPLIANCE_VIOLATION'
  | 'INVALID_OHLCV'
  | 'INVALID_PRICE_RANGE'
  | 'INVALID_INGESTION_TIMESTAMP'
  | 'DUPLICATE_RECORD'
  | 'INCOMPLETE_RECORD'
  | 'OUTDATED_RECORD'
  | 'MISSING_TRADING_SESSION';

export interface MarketDataValidationIssue {
  recordIndex: number;
  instrumentKey?: string;
  symbol?: string;
  originalExchangeDate?: string;
  code: MarketDataValidationCode;
  message: string;
}

export interface IngestionValidationSummary {
  acceptedCount: number;
  updatedCount: number;
  rejectedCount: number;
  duplicateCount: number;
  staleWarningCount: number;
  incompleteWarningCount: number;
  rejectedReasons: MarketDataValidationIssue[];
  warnings: string[];
  ingestedAt: string;
  dataAsOfDate: string | null;
}

export interface DataQualityIssue {
  category:
    | 'missing_session'
    | 'duplicate_date'
    | 'invalid_ohlcv'
    | 'negative_volume'
    | 'invalid_price_range'
    | 'incorrect_mapping'
    | 'outdated_record'
    | 'incomplete_record';
  severity: 'warning' | 'error';
  instrumentKey: string;
  originalExchangeDate?: string;
  message: string;
}

export interface DataQualityReport {
  checkedAt: string;
  overallStatus: 'pass' | 'warning' | 'fail';
  instrumentsChecked: number;
  recordsChecked: number;
  counts: {
    missingSessions: number;
    duplicateDates: number;
    invalidOhlcv: number;
    negativeVolume: number;
    invalidPriceRanges: number;
    incorrectMappings: number;
    outdatedRecords: number;
    incompleteRecords: number;
  };
  totalWarnings: number;
  totalErrors: number;
  issues: DataQualityIssue[];
}

export interface ProviderReadinessCheckItem {
  id:
    | 'provider_name'
    | 'required_env_vars'
    | 'credential_availability'
    | 'written_licensing_approval'
    | 'multi_user_display_permission'
    | 'retention_and_caching'
    | 'thirty_day_delay_compliance'
    | 'adapter_implementation_lock';
  label: string;
  passed: boolean;
  detail: string;
}

export interface ProviderReadinessReport {
  providerId: string;
  providerName: string;
  readyForActivation: boolean;
  externalProviderEnabled: boolean;
  failClosedReason: string;
  checkedAt: string;
  checks: ProviderReadinessCheckItem[];
}

export interface ProviderConfigPublicSummary {
  providerId: string;
  displayName: string;
  adapterKind: 'sample_development' | 'authorised_delayed_stub';
  isEnabled: boolean;
  writtenPermissionVerified: boolean;
  multiUserDisplayPermitted: boolean;
  retentionCachingPermitted: boolean;
  credentialsConfigured: boolean;
  activationState: ProviderActivationState;
  minLagCalendarDays: number;
  notes: string;
}

export interface IngestionLogEntry {
  jobId: string;
  providerId: string;
  dataSourceKind: DataSourceKind;
  status: 'success' | 'partial' | 'rejected' | 'error';
  attempts: number;
  recordsReceived: number;
  recordsAccepted: number;
  recordsUpdated: number;
  recordsRejected: number;
  duplicatesSkipped: number;
  qualityWarningsCount: number;
  dataAsOfDate: string | null;
  errorCode: string | null;
  errorMessage: string | null;
  persistedToSupabase: boolean;
  startedAt: string;
  finishedAt: string;
}

export interface MarketDataCompliancePolicy {
  minCalendarLagDays: number;
  staleWarningThresholdDays: number;
  zeroApiBudgetMode: boolean;
  realExchangeFeedConnected: boolean;
  scrapingProhibited: boolean;
}

export interface MarketDataStatusSnapshot {
  compliancePolicy: MarketDataCompliancePolicy;
  activeDataSourceKind: DataSourceKind;
  activeDataSourceLabel: string;
  dataAsOfDate: string | null;
  latestEligibleMarketDate: string;
  lagDaysFromToday: number | null;
  isStale: boolean;
  staleWarningMessage: string | null;
  instrumentCount: number;
  totalOhlcvRecords: number;
  providers: ProviderConfigPublicSummary[];
  lastIngestionSummary: IngestionValidationSummary | null;
  cacheStats: {
    entries: number;
    ttlMs: number;
    hits: number;
    misses: number;
  };
}

export interface AdminMarketDataStatusSnapshot {
  status: MarketDataStatusSnapshot;
  providerReadiness: ProviderReadinessReport;
  qualityReport: DataQualityReport;
  syncInProgress: boolean;
  lastSuccessfulIngestion: IngestionLogEntry | null;
  lastFailedIngestion: IngestionLogEntry | null;
  totalRecordsImported: number;
  recentIngestionLogs: IngestionLogEntry[];
  delayValidationStatus: {
    compliant: boolean;
    minRequiredLagDays: number;
    latestEligibleMarketDate: string;
    observedLatestDate: string | null;
    observedLagDays: number | null;
    summary: string;
  };
  supabasePersistence: {
    serverKeyConfigured: boolean;
    lastSyncPersisted: boolean;
    lastPersistenceNote: string;
  };
}

export interface MarketDataOhlcvQueryResult {
  ok: boolean;
  instrument: MarketInstrument | null;
  records: OhlcvRecord[];
  dataSourceKind: DataSourceKind;
  dataSourceLabel: string;
  dataAsOfDate: string | null;
  lagDays: number | null;
  isStale: boolean;
  staleWarning: string | null;
  missingDataReason: string | null;
  cacheHit: boolean;
  errorCode?:
    | 'INVALID_SYMBOL'
    | 'INSTRUMENT_NOT_FOUND'
    | 'MISSING_DATA'
    | 'PROVIDER_ERROR'
    | 'PROVIDER_DISABLED';
}

export interface MarketDataProviderAdapter {
  readonly providerId: string;
  readonly displayName: string;
  readonly dataSourceKind: DataSourceKind;
  isAvailable(): boolean;
  healthCheck(referenceNow?: Date): Promise<{ ok: boolean; reason?: string }>;
  fetchInstruments(): Promise<MarketInstrument[]>;
  fetchHistoricalOhlcv(
    instrumentKey: string,
    fromDate?: string,
    toDate?: string
  ): Promise<OhlcvRecord[]>;
}
