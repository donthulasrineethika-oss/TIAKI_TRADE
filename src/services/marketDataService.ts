import {
  buildSampleMarketOhlcvRecords,
  SAMPLE_MARKET_INSTRUMENTS,
  SAMPLE_SOURCE_LABEL,
} from '../data/sampleMarketData.ts';
import type {
  AdminMarketDataStatusSnapshot,
  AppModuleOrigin,
  DataQualityIssue,
  DataQualityReport,
  DataSourceKind,
  IngestionLogEntry,
  IngestionValidationSummary,
  MarketDataCompliancePolicy,
  MarketDataOhlcvQueryResult,
  MarketDataProviderAdapter,
  MarketDataStatusSnapshot,
  MarketDataValidationIssue,
  MarketExchange,
  MarketInstrument,
  OhlcvRecord,
  ProviderConfigPublicSummary,
  ProviderReadinessCheckItem,
  ProviderReadinessReport,
} from '../types/marketData.ts';

export const MIN_MARKET_DATA_LAG_DAYS = 30;
export const DEFAULT_STALE_THRESHOLD_DAYS = 45;
export const DEFAULT_CACHE_TTL_MS = 60_000;
const MAX_SAFE_PRICE = 1_000_000_000;

export const DATA_SOURCE_LABELS: Record<DataSourceKind, string> = {
  sample_development: SAMPLE_SOURCE_LABEL,
  authorised_delayed: 'Authorised 30-Day-Delayed Exchange Data',
};

const MS_PER_DAY = 86_400_000;

/**
 * Strictly parses a YYYY-MM-DD date string into a UTC midnight Date.
 * Rejects impossible calendar dates such as 2026-02-30 or 2026-13-01.
 */
export function parseIsoDateUtc(dateStr: string): Date | null {
  if (typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }
  return parsed;
}

export function toUtcDateString(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLatestEligibleMarketDate(
  referenceNow: Date = new Date(),
  minLagDays: number = MIN_MARKET_DATA_LAG_DAYS
): string {
  const lag = Math.max(MIN_MARKET_DATA_LAG_DAYS, minLagDays);
  const eligible = new Date(
    Date.UTC(
      referenceNow.getUTCFullYear(),
      referenceNow.getUTCMonth(),
      referenceNow.getUTCDate() - lag
    )
  );
  return toUtcDateString(eligible);
}

/**
 * Computes exact UTC calendar day lag: referenceDay - exchangeDate.
 * Positive values indicate historical age in calendar days; negative means future.
 */
export function calculateCalendarLagDays(
  originalExchangeDate: string,
  referenceNow: Date = new Date()
): number | null {
  const exchangeUtc = parseIsoDateUtc(originalExchangeDate);
  if (!exchangeUtc) return null;
  const refUtcMidnight = Date.UTC(
    referenceNow.getUTCFullYear(),
    referenceNow.getUTCMonth(),
    referenceNow.getUTCDate()
  );
  return Math.round((refUtcMidnight - exchangeUtc.getTime()) / MS_PER_DAY);
}

function countWeekdaysBetweenExclusive(
  earlierDateStr: string,
  laterDateStr: string
): number {
  const start = parseIsoDateUtc(earlierDateStr);
  const end = parseIsoDateUtc(laterDateStr);
  if (!start || !end || end.getTime() <= start.getTime()) return 0;

  let cursorMs = start.getTime() + MS_PER_DAY;
  let weekdays = 0;
  while (cursorMs < end.getTime()) {
    const dow = new Date(cursorMs).getUTCDay();
    if (dow !== 0 && dow !== 6) {
      weekdays += 1;
    }
    cursorMs += MS_PER_DAY;
  }
  return weekdays;
}

export function validateOhlcvRecord(
  raw: Partial<OhlcvRecord>,
  recordIndex: number,
  referenceNow: Date = new Date(),
  minLagDays: number = MIN_MARKET_DATA_LAG_DAYS,
  registeredInstruments?: ReadonlyMap<string, MarketInstrument>
): {
  valid: boolean;
  record?: OhlcvRecord;
  issue?: MarketDataValidationIssue;
  isIncomplete?: boolean;
  incompleteNote?: string;
} {
  const effectiveMinLag = Math.max(MIN_MARKET_DATA_LAG_DAYS, minLagDays);
  const symbol =
    typeof raw.symbol === 'string' ? raw.symbol.trim().toUpperCase() : '';

  if (
    raw.exchange !== 'NSE' &&
    raw.exchange !== 'BSE' &&
    raw.exchange !== 'NASDAQ'
  ) {
    return {
      valid: false,
      issue: {
        recordIndex,
        symbol,
        instrumentKey:
          typeof raw.instrumentKey === 'string'
            ? raw.instrumentKey.trim().toUpperCase()
            : undefined,
        originalExchangeDate: raw.originalExchangeDate,
        code: 'INVALID_EXCHANGE',
        message: `Invalid or missing exchange identifier "${String(
          raw.exchange ?? ''
        )}". Allowed exchanges: NSE, BSE, NASDAQ.`,
      },
    };
  }
  const exchange: MarketExchange = raw.exchange;

  const instrumentKey =
    typeof raw.instrumentKey === 'string' && raw.instrumentKey.trim()
      ? raw.instrumentKey.trim().toUpperCase()
      : symbol
      ? `${exchange}:${symbol}`
      : '';

  if (
    !symbol ||
    !/^[A-Z0-9._-]{1,20}$/.test(symbol) ||
    !instrumentKey ||
    !/^[A-Z0-9:._-]{1,32}$/.test(instrumentKey)
  ) {
    return {
      valid: false,
      issue: {
        recordIndex,
        symbol,
        instrumentKey,
        originalExchangeDate: raw.originalExchangeDate,
        code: 'INVALID_SYMBOL',
        message: 'Record is missing a valid exchange/ticker symbol.',
      },
    };
  }

  // Enforce instrument key consistency with exchange & symbol
  if (instrumentKey.includes(':')) {
    const [keyEx, keySym] = instrumentKey.split(':');
    if (keyEx !== exchange || keySym !== symbol) {
      return {
        valid: false,
        issue: {
          recordIndex,
          symbol,
          instrumentKey,
          originalExchangeDate: raw.originalExchangeDate,
          code: 'INCORRECT_INSTRUMENT_MAPPING',
          message: `Instrument key "${instrumentKey}" does not match exchange "${exchange}" and symbol "${symbol}".`,
        },
      };
    }
  }

  if (registeredInstruments && registeredInstruments.size > 0) {
    const mapped = registeredInstruments.get(instrumentKey);
    if (
      !mapped ||
      mapped.symbol !== symbol ||
      mapped.exchange !== exchange
    ) {
      return {
        valid: false,
        issue: {
          recordIndex,
          symbol,
          instrumentKey,
          originalExchangeDate: raw.originalExchangeDate,
          code: 'INCORRECT_INSTRUMENT_MAPPING',
          message: mapped
            ? `Record (${exchange}:${symbol}) conflicts with mapped instrument (${mapped.exchange}:${mapped.symbol}).`
            : `Unregistered instrument mapping "${instrumentKey}". Register instrument metadata before ingesting OHLCV records.`,
        },
      };
    }
  }

  const exchangeDateStr =
    typeof raw.originalExchangeDate === 'string'
      ? raw.originalExchangeDate.trim()
      : '';
  const exchangeDate = parseIsoDateUtc(exchangeDateStr);
  if (!exchangeDate) {
    return {
      valid: false,
      issue: {
        recordIndex,
        symbol,
        instrumentKey,
        originalExchangeDate: raw.originalExchangeDate,
        code: 'INVALID_DATE',
        message: `Invalid originalExchangeDate "${String(
          raw.originalExchangeDate ?? ''
        )}". Expected valid YYYY-MM-DD calendar date.`,
      },
    };
  }

  const ingestedAtRaw =
    typeof raw.ingestedAt === 'string' ? raw.ingestedAt.trim() : '';
  const ingestedMs = Date.parse(ingestedAtRaw);
  if (!ingestedAtRaw || Number.isNaN(ingestedMs)) {
    return {
      valid: false,
      issue: {
        recordIndex,
        symbol,
        instrumentKey,
        originalExchangeDate: exchangeDateStr,
        code: 'INVALID_INGESTION_TIMESTAMP',
        message:
          'Invalid or missing ingestedAt UTC ISO timestamp on market record.',
      },
    };
  }
  const ingestedDate = new Date(ingestedMs);

  const lagFromNow = calculateCalendarLagDays(exchangeDateStr, referenceNow);
  const lagFromIngest = calculateCalendarLagDays(exchangeDateStr, ingestedDate);
  if (lagFromNow === null || lagFromIngest === null) {
    return {
      valid: false,
      issue: {
        recordIndex,
        symbol,
        instrumentKey,
        originalExchangeDate: exchangeDateStr,
        code: 'INVALID_DATE',
        message: 'Unable to evaluate UTC lag for exchange date.',
      },
    };
  }

  if (lagFromNow < 0 || lagFromIngest < 0) {
    return {
      valid: false,
      issue: {
        recordIndex,
        symbol,
        instrumentKey,
        originalExchangeDate: exchangeDateStr,
        code: 'FUTURE_DATE',
        message: `Exchange date ${exchangeDateStr} is in the future relative to current/ingestion time.`,
      },
    };
  }

  if (lagFromNow < effectiveMinLag || lagFromIngest < effectiveMinLag) {
    return {
      valid: false,
      issue: {
        recordIndex,
        symbol,
        instrumentKey,
        originalExchangeDate: exchangeDateStr,
        code: 'LAG_COMPLIANCE_VIOLATION',
        message: `30-calendar-day lag compliance violation: ${exchangeDateStr} is only ${Math.min(
          lagFromNow,
          lagFromIngest
        )} calendar day(s) delayed (minimum required: ${effectiveMinLag} days).`,
      },
    };
  }

  const open = raw.open;
  const high = raw.high;
  const low = raw.low;
  const close = raw.close;
  const volume = raw.volume;

  const numbersAreFinite =
    typeof open === 'number' &&
    Number.isFinite(open) &&
    typeof high === 'number' &&
    Number.isFinite(high) &&
    typeof low === 'number' &&
    Number.isFinite(low) &&
    typeof close === 'number' &&
    Number.isFinite(close) &&
    typeof volume === 'number' &&
    Number.isFinite(volume);

  if (!numbersAreFinite || volume < 0) {
    return {
      valid: false,
      issue: {
        recordIndex,
        symbol,
        instrumentKey,
        originalExchangeDate: exchangeDateStr,
        code: 'INVALID_OHLCV',
        message: `Invalid OHLCV numbers or negative volume for ${symbol} on ${exchangeDateStr} (O=${open}, H=${high}, L=${low}, C=${close}, V=${volume}).`,
      },
    };
  }

  if (
    open <= 0 ||
    high <= 0 ||
    low <= 0 ||
    close <= 0 ||
    open > MAX_SAFE_PRICE ||
    high > MAX_SAFE_PRICE ||
    low > MAX_SAFE_PRICE ||
    close > MAX_SAFE_PRICE ||
    high < Math.max(open, close) ||
    low > Math.min(open, close) ||
    low > high
  ) {
    return {
      valid: false,
      issue: {
        recordIndex,
        symbol,
        instrumentKey,
        originalExchangeDate: exchangeDateStr,
        code: 'INVALID_PRICE_RANGE',
        message: `Invalid price range constraints for ${symbol} on ${exchangeDateStr} (O=${open}, H=${high}, L=${low}, C=${close}).`,
      },
    };
  }

  if (
    raw.adjustedClose !== undefined &&
    (typeof raw.adjustedClose !== 'number' ||
      !Number.isFinite(raw.adjustedClose) ||
      raw.adjustedClose <= 0 ||
      raw.adjustedClose > MAX_SAFE_PRICE)
  ) {
    return {
      valid: false,
      issue: {
        recordIndex,
        symbol,
        instrumentKey,
        originalExchangeDate: exchangeDateStr,
        code: 'INVALID_PRICE_RANGE',
        message: `Invalid adjustedClose value (${String(
          raw.adjustedClose
        )}) for ${symbol} on ${exchangeDateStr}.`,
      },
    };
  }

  const missingAdjustedClose = raw.adjustedClose === undefined;
  const missingSourceLabel =
    typeof raw.sourceLabel !== 'string' || !raw.sourceLabel.trim();
  const isIncomplete = missingAdjustedClose || missingSourceLabel;
  const incompleteNote = isIncomplete
    ? `Incomplete optional metadata on ${instrumentKey} (${exchangeDateStr}): ${[
        missingAdjustedClose ? 'missing adjustedClose' : null,
        missingSourceLabel ? 'missing sourceLabel' : null,
      ]
        .filter(Boolean)
        .join(', ')}`
    : undefined;

  const dataSourceKind: DataSourceKind =
    raw.dataSourceKind === 'authorised_delayed'
      ? 'authorised_delayed'
      : 'sample_development';

  return {
    valid: true,
    isIncomplete,
    incompleteNote,
    record: {
      instrumentKey,
      symbol,
      exchange,
      originalExchangeDate: exchangeDateStr,
      open: Number(open.toFixed(4)),
      high: Number(high.toFixed(4)),
      low: Number(low.toFixed(4)),
      close: Number(close.toFixed(4)),
      volume: Math.round(volume),
      adjustedClose:
        raw.adjustedClose !== undefined
          ? Number(raw.adjustedClose.toFixed(4))
          : undefined,
      corporateActionNote:
        typeof raw.corporateActionNote === 'string'
          ? raw.corporateActionNote.trim().slice(0, 200)
          : undefined,
      dataSourceKind,
      sourceLabel: !missingSourceLabel
        ? raw.sourceLabel!.trim().slice(0, 120)
        : DATA_SOURCE_LABELS[dataSourceKind],
      ingestedAt: ingestedDate.toISOString(),
    },
  };
}

/**
 * Active Development Sample Provider Adapter.
 */
export class SampleDevelopmentProviderAdapter
  implements MarketDataProviderAdapter
{
  readonly providerId = 'tiaki_sample_dev';
  readonly displayName = 'TIAKI Sample Historical Dataset (Development)';
  readonly dataSourceKind: DataSourceKind = 'sample_development';

  private simulatedError: string | null = null;
  private transientFailuresRemaining = 0;
  private customRecords: OhlcvRecord[] | null = null;

  constructor(options?: {
    simulatedError?: string | null;
    transientFailuresBeforeSuccess?: number;
    customRecords?: OhlcvRecord[];
  }) {
    this.simulatedError = options?.simulatedError ?? null;
    this.transientFailuresRemaining = Math.max(
      0,
      options?.transientFailuresBeforeSuccess ?? 0
    );
    this.customRecords = options?.customRecords ?? null;
  }

  setSimulatedError(reason: string | null): void {
    this.simulatedError = reason;
  }

  setTransientFailures(count: number): void {
    this.transientFailuresRemaining = Math.max(0, count);
  }

  isAvailable(): boolean {
    return !this.simulatedError;
  }

  async healthCheck(): Promise<{ ok: boolean; reason?: string }> {
    if (this.simulatedError) {
      return { ok: false, reason: this.simulatedError };
    }
    if (this.transientFailuresRemaining > 0) {
      this.transientFailuresRemaining -= 1;
      return {
        ok: false,
        reason: 'TRANSIENT_TIMEOUT: Simulated temporary adapter timeout.',
      };
    }
    return { ok: true };
  }

  async fetchInstruments(): Promise<MarketInstrument[]> {
    if (this.simulatedError) {
      throw new Error(`PROVIDER_ERROR: ${this.simulatedError}`);
    }
    return SAMPLE_MARKET_INSTRUMENTS.map((inst) => ({ ...inst }));
  }

  async fetchHistoricalOhlcv(
    instrumentKey: string,
    fromDate?: string,
    toDate?: string
  ): Promise<OhlcvRecord[]> {
    if (this.simulatedError) {
      throw new Error(`PROVIDER_ERROR: ${this.simulatedError}`);
    }
    const source = this.customRecords ?? buildSampleMarketOhlcvRecords(new Date());
    const targetKey = instrumentKey.trim().toUpperCase();
    return source.filter((rec) => {
      if (rec.instrumentKey !== targetKey) return false;
      if (fromDate && rec.originalExchangeDate < fromDate) return false;
      if (toDate && rec.originalExchangeDate > toDate) return false;
      return true;
    });
  }
}

export interface AuthorisedProviderGuardOptions {
  providerName?: string;
  externalEnabled?: boolean;
  writtenPermissionVerified?: boolean;
  multiUserDisplayPermitted?: boolean;
  retentionPolicy?: string;
  credentialsConfigured?: boolean;
  minLagDays?: number;
  requiredEnvVarsSnapshot?: Record<string, boolean>;
}

/**
 * Future Authorised 30-Day-Delayed Provider Adapter Stub.
 * Fails closed unless EVERY licensing, env, credential, display, retention,
 * and 30-day delay compliance requirement passes AND an adapter client is enabled.
 */
export class AuthorisedDelayedProviderStub
  implements MarketDataProviderAdapter
{
  readonly providerId = 'authorised_delayed_eod_stub';
  readonly displayName =
    'Authorised 30-Day-Delayed EOD Provider (Disabled Stub)';
  readonly dataSourceKind: DataSourceKind = 'authorised_delayed';

  private readonly guard: {
    providerName: string;
    externalEnabled: boolean;
    writtenPermissionVerified: boolean;
    multiUserDisplayPermitted: boolean;
    retentionPolicy: string;
    credentialsConfigured: boolean;
    minLagDays: number;
    requiredEnvVarsSnapshot: Record<string, boolean>;
  };

  constructor(guard?: AuthorisedProviderGuardOptions) {
    this.guard = {
      providerName: (guard?.providerName ?? '').trim(),
      externalEnabled: Boolean(guard?.externalEnabled),
      writtenPermissionVerified: Boolean(guard?.writtenPermissionVerified),
      multiUserDisplayPermitted: Boolean(guard?.multiUserDisplayPermitted),
      retentionPolicy: (guard?.retentionPolicy ?? 'unconfigured').trim(),
      credentialsConfigured: Boolean(guard?.credentialsConfigured),
      minLagDays: guard?.minLagDays ?? MIN_MARKET_DATA_LAG_DAYS,
      requiredEnvVarsSnapshot: guard?.requiredEnvVarsSnapshot ?? {
        MARKET_DATA_EXTERNAL_ENABLED: Boolean(guard?.externalEnabled),
        MARKET_DATA_PROVIDER_NAME: Boolean((guard?.providerName ?? '').trim()),
        MARKET_DATA_WRITTEN_PERMISSION: Boolean(
          guard?.writtenPermissionVerified
        ),
        MARKET_DATA_MULTIUSER_DISPLAY_PERMITTED: Boolean(
          guard?.multiUserDisplayPermitted
        ),
        MARKET_DATA_RETENTION_POLICY:
          Boolean((guard?.retentionPolicy ?? '').trim()) &&
          guard?.retentionPolicy !== 'unconfigured',
        MARKET_DATA_PROVIDER_API_KEY: Boolean(guard?.credentialsConfigured),
      },
    };
  }

  validateReadiness(
    cacheTtlMs: number = DEFAULT_CACHE_TTL_MS,
    referenceNow: Date = new Date()
  ): ProviderReadinessReport {
    const missingEnvVars = Object.entries(this.guard.requiredEnvVarsSnapshot)
      .filter(([, present]) => !present)
      .map(([name]) => name);

    const retentionValid =
      Boolean(this.guard.retentionPolicy) &&
      this.guard.retentionPolicy !== 'unconfigured' &&
      cacheTtlMs > 0;

    const externalSelectedOrApproved =
      this.guard.externalEnabled ||
      this.guard.writtenPermissionVerified ||
      Boolean(this.guard.providerName);

    const checks: ProviderReadinessCheckItem[] = [
      {
        id: 'provider_name',
        label: 'Authorised Provider Name',
        passed: Boolean(this.guard.providerName),
        detail: this.guard.providerName
          ? `Selected provider: ${this.guard.providerName}`
          : 'No external provider selected yet (optional while sample dataset is active).',
      },
      {
        id: 'required_env_vars',
        label: 'Required Server Environment Variables',
        passed: missingEnvVars.length === 0,
        detail:
          missingEnvVars.length === 0
            ? 'All required server-side environment variables are present.'
            : !externalSelectedOrApproved
            ? 'Optional during development: external provider is disabled and sample historical data runs with no external credentials.'
            : `Missing or inactive env vars: ${missingEnvVars.join(', ')}`,
      },
      {
        id: 'credential_availability',
        label: 'Server-Side API Credentials',
        passed: this.guard.credentialsConfigured,
        detail: this.guard.credentialsConfigured
          ? 'Server-side provider credential is present in process.env (never exposed to browser or DB).'
          : !externalSelectedOrApproved
          ? 'Optional until an authorised provider is selected and approved (MARKET_DATA_PROVIDER_API_KEY left empty).'
          : 'MARKET_DATA_PROVIDER_API_KEY is missing (required before activating the selected external provider).',
      },
      {
        id: 'written_licensing_approval',
        label: 'Written Licensing Approval',
        passed: this.guard.writtenPermissionVerified,
        detail: this.guard.writtenPermissionVerified
          ? 'Written exchange/vendor redistribution permission recorded.'
          : 'MARKET_DATA_WRITTEN_PERMISSION is false — external feed remains disabled.',
      },
      {
        id: 'multi_user_display_permission',
        label: 'Multi-User Educational Display Permission',
        passed: this.guard.multiUserDisplayPermitted,
        detail: this.guard.multiUserDisplayPermitted
          ? 'Multi-user educational redistribution permitted by license.'
          : 'MARKET_DATA_MULTIUSER_DISPLAY_PERMITTED is false — multi-user display unapproved.',
      },
      {
        id: 'retention_and_caching',
        label: 'Permitted Retention & Caching Policy',
        passed: retentionValid,
        detail: retentionValid
          ? `Retention policy "${this.guard.retentionPolicy}" active (cache TTL ${Math.round(
              cacheTtlMs / 1000
            )}s).`
          : 'MARKET_DATA_RETENTION_POLICY is unconfigured.',
      },
      {
        id: 'thirty_day_delay_compliance',
        label: '30-Calendar-Day Minimum Delay Enforcement',
        passed: this.guard.minLagDays >= MIN_MARKET_DATA_LAG_DAYS,
        detail: `Minimum lag enforced at ${Math.max(
          MIN_MARKET_DATA_LAG_DAYS,
          this.guard.minLagDays
        )} calendar days (server-side & SQL constraint).`,
      },
      {
        id: 'adapter_implementation_lock',
        label: 'External Provider Activation Lock',
        passed: false,
        detail:
          'External HTTP adapter remains disabled until an authorised provider is selected, approved, and explicitly enabled.',
      },
    ];

    const configReady = checks
      .filter((c) => c.id !== 'adapter_implementation_lock')
      .every((c) => c.passed);

    const firstFailure = checks.find((c) => !c.passed);

    return {
      providerId: this.providerId,
      providerName:
        this.guard.providerName || 'Unconfigured External Provider (Stub)',
      readyForActivation: false, // Fail closed in Phase 2 regardless of flags
      externalProviderEnabled: false,
      failClosedReason: configReady
        ? 'Config prerequisites satisfied, but live external adapter remains locked in Phase 2.'
        : firstFailure?.detail ??
          'External provider activation failed closed pending full compliance.',
      checkedAt: referenceNow.toISOString(),
      checks,
    };
  }

  isPermitted(): boolean {
    const report = this.validateReadiness();
    return report.readyForActivation;
  }

  isAvailable(): boolean {
    return false;
  }

  getGuardStatus(): ProviderConfigPublicSummary {
    return {
      providerId: this.providerId,
      displayName: this.displayName,
      adapterKind: 'authorised_delayed_stub',
      isEnabled: false,
      writtenPermissionVerified: this.guard.writtenPermissionVerified,
      multiUserDisplayPermitted: this.guard.multiUserDisplayPermitted,
      retentionCachingPermitted:
        Boolean(this.guard.retentionPolicy) &&
        this.guard.retentionPolicy !== 'unconfigured',
      credentialsConfigured: this.guard.credentialsConfigured,
      activationState: 'disabled_awaiting_permission',
      minLagCalendarDays: MIN_MARKET_DATA_LAG_DAYS,
      notes:
        'External market APIs fail closed in Phase 2 until written permission, multi-user licensing, retention policy, and server-side credentials all pass.',
    };
  }

  async healthCheck(): Promise<{ ok: boolean; reason?: string }> {
    const readiness = this.validateReadiness();
    return {
      ok: false,
      reason: `PROVIDER_DISABLED: ${readiness.failClosedReason}`,
    };
  }

  async fetchInstruments(): Promise<MarketInstrument[]> {
    const check = await this.healthCheck();
    throw new Error(check.reason ?? 'PROVIDER_DISABLED');
  }

  async fetchHistoricalOhlcv(): Promise<OhlcvRecord[]> {
    const check = await this.healthCheck();
    throw new Error(check.reason ?? 'PROVIDER_DISABLED');
  }
}

interface CacheEntry {
  expiresAtMs: number;
  records: OhlcvRecord[];
}

export interface SupabaseSyncPersistenceResult {
  persisted: boolean;
  note: string;
}

export type IngestionPersistenceHook = (payload: {
  instruments: MarketInstrument[];
  records: OhlcvRecord[];
  logEntry: IngestionLogEntry;
  statusSnapshot: MarketDataStatusSnapshot;
}) => Promise<SupabaseSyncPersistenceResult>;

export interface MarketDataServiceOptions {
  cacheTtlMs?: number;
  staleThresholdDays?: number;
  sampleAdapter?: SampleDevelopmentProviderAdapter;
  authorisedStub?: AuthorisedDelayedProviderStub;
  autoSeedSampleData?: boolean;
  referenceNow?: Date;
  persistenceHook?: IngestionPersistenceHook;
  supabaseServerKeyConfigured?: boolean;
}

export class MarketDataService {
  private readonly cacheTtlMs: number;
  private readonly staleThresholdDays: number;
  private readonly sampleAdapter: SampleDevelopmentProviderAdapter;
  private readonly authorisedStub: AuthorisedDelayedProviderStub;
  private readonly persistenceHook?: IngestionPersistenceHook;
  private readonly supabaseServerKeyConfigured: boolean;

  private instrumentsByKey = new Map<string, MarketInstrument>();
  private symbolToKeys = new Map<string, string[]>();
  private linkedAppToKey = new Map<string, string>();
  private ohlcvStore = new Map<string, OhlcvRecord[]>();
  private incompleteMetadataRegistry = new Set<string>();
  private cache = new Map<string, CacheEntry>();
  private cacheHits = 0;
  private cacheMisses = 0;
  private lastIngestionSummary: IngestionValidationSummary | null = null;
  private lastProviderError: string | null = null;

  private syncInProgress = false;
  private activeSyncJobId: string | null = null;
  private ingestionLogs: IngestionLogEntry[] = [];
  private totalRecordsImported = 0;
  private lastSyncPersisted = false;
  private lastPersistenceNote = 'In-memory store active (Supabase service role not triggered yet).';

  constructor(options: MarketDataServiceOptions = {}) {
    this.cacheTtlMs = Math.max(1_000, options.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS);
    this.staleThresholdDays = Math.max(
      MIN_MARKET_DATA_LAG_DAYS,
      options.staleThresholdDays ?? DEFAULT_STALE_THRESHOLD_DAYS
    );
    this.sampleAdapter =
      options.sampleAdapter ?? new SampleDevelopmentProviderAdapter();
    this.authorisedStub =
      options.authorisedStub ?? new AuthorisedDelayedProviderStub();
    this.persistenceHook = options.persistenceHook;
    this.supabaseServerKeyConfigured = Boolean(
      options.supabaseServerKeyConfigured
    );

    this.registerInstruments(SAMPLE_MARKET_INSTRUMENTS);

    if (options.autoSeedSampleData !== false) {
      const refNow = options.referenceNow ?? new Date();
      const seedRecords = buildSampleMarketOhlcvRecords(refNow);
      const summary = this.ingestRecords(seedRecords, refNow);
      const nowIso = refNow.toISOString();
      this.recordLogEntry({
        jobId: `seed-${refNow.getTime()}`,
        providerId: this.sampleAdapter.providerId,
        dataSourceKind: 'sample_development',
        status: summary.rejectedCount > 0 ? 'partial' : 'success',
        attempts: 1,
        recordsReceived: seedRecords.length,
        recordsAccepted: summary.acceptedCount,
        recordsUpdated: summary.updatedCount,
        recordsRejected: summary.rejectedCount,
        duplicatesSkipped: summary.duplicateCount,
        qualityWarningsCount:
          summary.staleWarningCount + summary.incompleteWarningCount,
        dataAsOfDate: summary.dataAsOfDate,
        errorCode: null,
        errorMessage: null,
        persistedToSupabase: false,
        startedAt: nowIso,
        finishedAt: nowIso,
      });
    }
  }

  registerInstruments(instruments: MarketInstrument[]): void {
    for (const inst of instruments) {
      const key = inst.instrumentKey.trim().toUpperCase();
      const normalized: MarketInstrument = {
        ...inst,
        instrumentKey: key,
        symbol: inst.symbol.trim().toUpperCase(),
      };
      this.instrumentsByKey.set(key, normalized);

      const symKeys = this.symbolToKeys.get(normalized.symbol) ?? [];
      if (!symKeys.includes(key)) {
        symKeys.push(key);
        this.symbolToKeys.set(normalized.symbol, symKeys);
      }

      if (normalized.linkedAppId) {
        this.linkedAppToKey.set(normalized.linkedAppId, key);
      }
    }
  }

  findInstrument(identifier: string): MarketInstrument | null {
    if (typeof identifier !== 'string') return null;
    const raw = identifier.trim();
    if (!raw) return null;

    const upper = raw.toUpperCase();
    if (this.instrumentsByKey.has(upper)) {
      return this.instrumentsByKey.get(upper) ?? null;
    }

    const keysForSymbol = this.symbolToKeys.get(upper);
    if (keysForSymbol && keysForSymbol.length > 0) {
      return this.instrumentsByKey.get(keysForSymbol[0]) ?? null;
    }

    const linkedKey = this.linkedAppToKey.get(raw);
    if (linkedKey) {
      return this.instrumentsByKey.get(linkedKey) ?? null;
    }

    return null;
  }

  getInstruments(filter?: {
    appModuleOrigin?: AppModuleOrigin;
    exchange?: MarketExchange;
  }): MarketInstrument[] {
    let list = Array.from(this.instrumentsByKey.values());
    if (filter?.appModuleOrigin) {
      list = list.filter((i) => i.appModuleOrigin === filter.appModuleOrigin);
    }
    if (filter?.exchange) {
      list = list.filter((i) => i.exchange === filter.exchange);
    }
    return list;
  }

  ingestRecords(
    rawRecords: Partial<OhlcvRecord>[],
    referenceNow: Date = new Date(),
    options?: { upsertOnDuplicate?: boolean; requireMappedInstrument?: boolean }
  ): IngestionValidationSummary {
    const upsertOnDuplicate = Boolean(options?.upsertOnDuplicate);
    const registry =
      options?.requireMappedInstrument === false
        ? undefined
        : this.instrumentsByKey;

    const rejectedReasons: MarketDataValidationIssue[] = [];
    const warnings: string[] = [];
    let acceptedCount = 0;
    let updatedCount = 0;
    let duplicateCount = 0;
    let staleWarningCount = 0;
    let incompleteWarningCount = 0;
    let latestAsOfDate: string | null = null;
    const seenInBatch = new Set<string>();
    const touchedInstruments = new Set<string>();

    rawRecords.forEach((raw, idx) => {
      const validation = validateOhlcvRecord(
        raw,
        idx,
        referenceNow,
        MIN_MARKET_DATA_LAG_DAYS,
        registry
      );

      if (!validation.valid || !validation.record) {
        if (validation.issue) {
          rejectedReasons.push(validation.issue);
        }
        return;
      }

      const rec = validation.record;
      const dedupeKey = `${rec.instrumentKey}::${rec.originalExchangeDate}::${rec.dataSourceKind}`;

      if (seenInBatch.has(dedupeKey)) {
        duplicateCount += 1;
        return;
      }
      seenInBatch.add(dedupeKey);

      if (validation.isIncomplete) {
        incompleteWarningCount += 1;
        this.incompleteMetadataRegistry.add(dedupeKey);
        if (validation.incompleteNote && warnings.length < 15) {
          warnings.push(validation.incompleteNote);
        }
      } else {
        this.incompleteMetadataRegistry.delete(dedupeKey);
      }

      const existingList = this.ohlcvStore.get(rec.instrumentKey) ?? [];
      const existingIdx = existingList.findIndex(
        (item) =>
          item.originalExchangeDate === rec.originalExchangeDate &&
          item.dataSourceKind === rec.dataSourceKind
      );

      const lagDays = calculateCalendarLagDays(
        rec.originalExchangeDate,
        referenceNow
      );
      if (lagDays !== null && lagDays > this.staleThresholdDays) {
        staleWarningCount += 1;
      }

      if (existingIdx >= 0) {
        if (upsertOnDuplicate) {
          existingList[existingIdx] = rec;
          this.ohlcvStore.set(rec.instrumentKey, existingList);
          touchedInstruments.add(rec.instrumentKey);
          updatedCount += 1;
        } else {
          duplicateCount += 1;
          return;
        }
      } else {
        existingList.push(rec);
        existingList.sort((a, b) =>
          a.originalExchangeDate.localeCompare(b.originalExchangeDate)
        );
        this.ohlcvStore.set(rec.instrumentKey, existingList);
        touchedInstruments.add(rec.instrumentKey);
        acceptedCount += 1;
      }

      if (!latestAsOfDate || rec.originalExchangeDate > latestAsOfDate) {
        latestAsOfDate = rec.originalExchangeDate;
      }
    });

    for (const key of touchedInstruments) {
      this.invalidateCacheForInstrument(key);
    }

    if (duplicateCount > 0) {
      warnings.push(
        `Skipped ${duplicateCount} duplicate OHLCV record(s) preserving idempotency.`
      );
    }
    if (rejectedReasons.length > 0) {
      warnings.push(
        `Rejected ${rejectedReasons.length} non-compliant or invalid OHLCV record(s).`
      );
    }

    this.totalRecordsImported += acceptedCount;

    const summary: IngestionValidationSummary = {
      acceptedCount,
      updatedCount,
      rejectedCount: rejectedReasons.length,
      duplicateCount,
      staleWarningCount,
      incompleteWarningCount,
      rejectedReasons: rejectedReasons.slice(0, 25),
      warnings,
      ingestedAt: referenceNow.toISOString(),
      dataAsOfDate: latestAsOfDate,
    };

    this.lastIngestionSummary = summary;
    return summary;
  }

  /**
   * Robust server-side ingestion pipeline with:
   * - Single-flight concurrency lock preventing duplicate simultaneous sync jobs
   * - Bounded retry attempts with backoff
   * - Data quality evaluation
   * - Optional Supabase persistence hook
   * - Audit log recording
   */
  async runIngestionPipeline(options?: {
    instrumentKey?: string;
    referenceNow?: Date;
    maxAttempts?: number;
    retryDelayMs?: number;
    upsertOnDuplicate?: boolean;
  }): Promise<{
    ok: boolean;
    jobId: string;
    attempts: number;
    errorCode?:
      | 'SYNC_ALREADY_IN_PROGRESS'
      | 'PROVIDER_UNAVAILABLE'
      | 'INGESTION_REJECTED'
      | 'PIPELINE_ERROR';
    error?: string;
    summary?: IngestionValidationSummary;
    qualityReport?: DataQualityReport;
    persistedToSupabase: boolean;
  }> {
    if (this.syncInProgress) {
      return {
        ok: false,
        jobId: this.activeSyncJobId ?? 'locked',
        attempts: 0,
        errorCode: 'SYNC_ALREADY_IN_PROGRESS',
        error:
          'A market data sync job is already running. Duplicate simultaneous jobs are blocked.',
        persistedToSupabase: false,
      };
    }

    const referenceNow = options?.referenceNow ?? new Date();
    const jobId = `sync-${referenceNow.getTime()}-${Math.random()
      .toString(36)
      .slice(2, 7)}`;
    const maxAttempts = Math.min(5, Math.max(1, options?.maxAttempts ?? 3));
    const retryDelayMs = Math.max(0, options?.retryDelayMs ?? 120);

    this.syncInProgress = true;
    this.activeSyncJobId = jobId;
    const startedAt = new Date().toISOString();

    try {
      let lastErr = '';
      let attemptsUsed = 0;
      let instruments: MarketInstrument[] = [];
      let allFetched: OhlcvRecord[] = [];
      let fetchedOk = false;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        attemptsUsed = attempt;
        try {
          const health = await this.sampleAdapter.healthCheck();
          if (!health.ok) {
            throw new Error(health.reason ?? 'PROVIDER_HEALTH_CHECK_FAILED');
          }
          instruments = await this.sampleAdapter.fetchInstruments();
          this.registerInstruments(instruments);

          const targetKeys = options?.instrumentKey
            ? [options.instrumentKey.trim().toUpperCase()]
            : instruments.map((i) => i.instrumentKey);

          const batch: OhlcvRecord[] = [];
          for (const key of targetKeys) {
            const rows = await this.sampleAdapter.fetchHistoricalOhlcv(key);
            batch.push(...rows);
          }
          allFetched = batch;
          fetchedOk = true;
          break;
        } catch (err: unknown) {
          lastErr =
            err instanceof Error ? err.message : 'Unexpected provider failure.';
          if (attempt < maxAttempts && retryDelayMs > 0) {
            await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
          }
        }
      }

      if (!fetchedOk) {
        this.lastProviderError = lastErr;
        const finishedAt = new Date().toISOString();
        const failLog: IngestionLogEntry = {
          jobId,
          providerId: this.sampleAdapter.providerId,
          dataSourceKind: 'sample_development',
          status: 'error',
          attempts: attemptsUsed,
          recordsReceived: 0,
          recordsAccepted: 0,
          recordsUpdated: 0,
          recordsRejected: 0,
          duplicatesSkipped: 0,
          qualityWarningsCount: 0,
          dataAsOfDate: null,
          errorCode: 'PROVIDER_UNAVAILABLE',
          errorMessage: lastErr,
          persistedToSupabase: false,
          startedAt,
          finishedAt,
        };
        this.recordLogEntry(failLog);
        return {
          ok: false,
          jobId,
          attempts: attemptsUsed,
          errorCode: 'PROVIDER_UNAVAILABLE',
          error: lastErr,
          persistedToSupabase: false,
        };
      }

      this.lastProviderError = null;
      const summary = this.ingestRecords(allFetched, referenceNow, {
        upsertOnDuplicate: Boolean(options?.upsertOnDuplicate),
      });
      const qualityReport = this.runDataQualityChecks(referenceNow);

      const statusVal: IngestionLogEntry['status'] =
        summary.acceptedCount === 0 &&
        summary.updatedCount === 0 &&
        summary.rejectedCount > 0
          ? 'rejected'
          : summary.rejectedCount > 0 || qualityReport.totalWarnings > 0
          ? 'partial'
          : 'success';

      const finishedAt = new Date().toISOString();
      const logEntry: IngestionLogEntry = {
        jobId,
        providerId: this.sampleAdapter.providerId,
        dataSourceKind: 'sample_development',
        status: statusVal,
        attempts: attemptsUsed,
        recordsReceived: allFetched.length,
        recordsAccepted: summary.acceptedCount,
        recordsUpdated: summary.updatedCount,
        recordsRejected: summary.rejectedCount,
        duplicatesSkipped: summary.duplicateCount,
        qualityWarningsCount: qualityReport.totalWarnings,
        dataAsOfDate: summary.dataAsOfDate,
        errorCode: statusVal === 'rejected' ? 'INGESTION_REJECTED' : null,
        errorMessage:
          statusVal === 'rejected'
            ? summary.rejectedReasons[0]?.message ??
              'All records in batch failed validation.'
            : null,
        persistedToSupabase: false,
        startedAt,
        finishedAt,
      };

      if (this.persistenceHook) {
        const persistRes = await this.persistenceHook({
          instruments,
          records: allFetched.filter((r) => {
            const check = validateOhlcvRecord(
              r,
              0,
              referenceNow,
              MIN_MARKET_DATA_LAG_DAYS,
              this.instrumentsByKey
            );
            return check.valid;
          }),
          logEntry,
          statusSnapshot: this.getStatusSnapshot(referenceNow),
        });
        logEntry.persistedToSupabase = persistRes.persisted;
        this.lastSyncPersisted = persistRes.persisted;
        this.lastPersistenceNote = persistRes.note;
      }

      this.recordLogEntry(logEntry);

      return {
        ok: statusVal !== 'rejected',
        jobId,
        attempts: attemptsUsed,
        errorCode: statusVal === 'rejected' ? 'INGESTION_REJECTED' : undefined,
        error: logEntry.errorMessage ?? undefined,
        summary,
        qualityReport,
        persistedToSupabase: logEntry.persistedToSupabase,
      };
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unexpected pipeline exception.';
      this.lastProviderError = msg;
      this.recordLogEntry({
        jobId,
        providerId: this.sampleAdapter.providerId,
        dataSourceKind: 'sample_development',
        status: 'error',
        attempts: 1,
        recordsReceived: 0,
        recordsAccepted: 0,
        recordsUpdated: 0,
        recordsRejected: 0,
        duplicatesSkipped: 0,
        qualityWarningsCount: 0,
        dataAsOfDate: null,
        errorCode: 'PIPELINE_ERROR',
        errorMessage: msg,
        persistedToSupabase: false,
        startedAt,
        finishedAt: new Date().toISOString(),
      });
      return {
        ok: false,
        jobId,
        attempts: 1,
        errorCode: 'PIPELINE_ERROR',
        error: msg,
        persistedToSupabase: false,
      };
    } finally {
      this.syncInProgress = false;
      this.activeSyncJobId = null;
    }
  }

  async syncFromActiveProvider(
    instrumentKey?: string,
    referenceNow: Date = new Date()
  ): Promise<{
    ok: boolean;
    summary?: IngestionValidationSummary;
    error?: string;
  }> {
    const res = await this.runIngestionPipeline({ instrumentKey, referenceNow });
    return {
      ok: res.ok,
      summary: res.summary,
      error: res.error,
    };
  }

  /**
   * Inject raw records without mutating validation rules—used in automated quality tests
   * or internal diagnostics to test post-ingest DataQualityChecks accurately.
   */
  injectUncheckedRecordsForAuditTest(
    instrumentKey: string,
    records: OhlcvRecord[]
  ): void {
    this.ohlcvStore.set(instrumentKey.toUpperCase(), records);
    this.invalidateCacheForInstrument(instrumentKey.toUpperCase());
  }

  /**
   * Comprehensive dataset quality audit checking:
   * - Missing trading sessions (never inventing prices)
   * - Duplicate dates
   * - Invalid OHLCV values
   * - Negative volume
   * - Invalid price ranges
   * - Incorrect instrument mapping
   * - Outdated or incomplete records
   */
  runDataQualityChecks(referenceNow: Date = new Date()): DataQualityReport {
    const issues: DataQualityIssue[] = [];
    const counts = {
      missingSessions: 0,
      duplicateDates: 0,
      invalidOhlcv: 0,
      negativeVolume: 0,
      invalidPriceRanges: 0,
      incorrectMappings: 0,
      outdatedRecords: 0,
      incompleteRecords: 0,
    };

    let recordsChecked = 0;

    for (const [storeKey, rawList] of this.ohlcvStore.entries()) {
      const mappedInst = this.instrumentsByKey.get(storeKey);
      if (!mappedInst) {
        counts.incorrectMappings += 1;
        issues.push({
          category: 'incorrect_mapping',
          severity: 'error',
          instrumentKey: storeKey,
          message: `OHLCV series stored under unregistered instrument key "${storeKey}".`,
        });
      }

      const seenDates = new Set<string>();
      const sorted = [...rawList].sort((a, b) =>
        a.originalExchangeDate.localeCompare(b.originalExchangeDate)
      );

      for (let i = 0; i < sorted.length; i++) {
        const rec = sorted[i];
        recordsChecked += 1;

        // 1. Instrument mapping consistency
        if (
          mappedInst &&
          (rec.instrumentKey !== mappedInst.instrumentKey ||
            rec.symbol !== mappedInst.symbol ||
            rec.exchange !== mappedInst.exchange)
        ) {
          counts.incorrectMappings += 1;
          issues.push({
            category: 'incorrect_mapping',
            severity: 'error',
            instrumentKey: storeKey,
            originalExchangeDate: rec.originalExchangeDate,
            message: `Record (${rec.exchange}:${rec.symbol}) mismatches instrument mapping (${mappedInst.exchange}:${mappedInst.symbol}).`,
          });
        }

        // 2. Duplicate dates check
        const dateKey = `${rec.originalExchangeDate}::${rec.dataSourceKind}`;
        if (seenDates.has(dateKey)) {
          counts.duplicateDates += 1;
          issues.push({
            category: 'duplicate_date',
            severity: 'error',
            instrumentKey: storeKey,
            originalExchangeDate: rec.originalExchangeDate,
            message: `Duplicate trading session date ${rec.originalExchangeDate} detected.`,
          });
        }
        seenDates.add(dateKey);

        // 3. Negative volume check
        if (typeof rec.volume !== 'number' || !Number.isFinite(rec.volume) || rec.volume < 0) {
          counts.negativeVolume += 1;
          issues.push({
            category: 'negative_volume',
            severity: 'error',
            instrumentKey: storeKey,
            originalExchangeDate: rec.originalExchangeDate,
            message: `Negative or invalid volume (${String(rec.volume)}) on ${rec.originalExchangeDate}.`,
          });
        }

        // 4. OHLCV & price range integrity
        const invalidNumbers =
          !Number.isFinite(rec.open) ||
          !Number.isFinite(rec.high) ||
          !Number.isFinite(rec.low) ||
          !Number.isFinite(rec.close) ||
          rec.open <= 0 ||
          rec.high <= 0 ||
          rec.low <= 0 ||
          rec.close <= 0;

        if (invalidNumbers) {
          counts.invalidOhlcv += 1;
          issues.push({
            category: 'invalid_ohlcv',
            severity: 'error',
            instrumentKey: storeKey,
            originalExchangeDate: rec.originalExchangeDate,
            message: `Non-positive or non-finite OHLC price on ${rec.originalExchangeDate}.`,
          });
        } else if (
          rec.high < Math.max(rec.open, rec.close) ||
          rec.low > Math.min(rec.open, rec.close) ||
          rec.low > rec.high
        ) {
          counts.invalidPriceRanges += 1;
          issues.push({
            category: 'invalid_price_range',
            severity: 'error',
            instrumentKey: storeKey,
            originalExchangeDate: rec.originalExchangeDate,
            message: `Inconsistent high/low price range (H=${rec.high}, L=${rec.low}, O=${rec.open}, C=${rec.close}).`,
          });
        }

        // 5. Incomplete record check (do NOT invent missing fields)
        const dedupeKey = `${rec.instrumentKey}::${rec.originalExchangeDate}::${rec.dataSourceKind}`;
        if (
          rec.adjustedClose === undefined ||
          !rec.sourceLabel?.trim() ||
          this.incompleteMetadataRegistry.has(dedupeKey)
        ) {
          counts.incompleteRecords += 1;
          issues.push({
            category: 'incomplete_record',
            severity: 'warning',
            instrumentKey: storeKey,
            originalExchangeDate: rec.originalExchangeDate,
            message: `Incomplete metadata (missing adjustedClose or sourceLabel) on ${rec.originalExchangeDate} — kept as-is without inventing values.`,
          });
        }

        // 6. Missing trading sessions check (weekday gap >= 2 business days between records)
        if (i > 0) {
          const prevDate = sorted[i - 1].originalExchangeDate;
          const missingWeekdays = countWeekdaysBetweenExclusive(
            prevDate,
            rec.originalExchangeDate
          );
          if (missingWeekdays >= 2) {
            counts.missingSessions += missingWeekdays;
            issues.push({
              category: 'missing_session',
              severity: 'warning',
              instrumentKey: storeKey,
              originalExchangeDate: rec.originalExchangeDate,
              message: `Gap of ${missingWeekdays} weekday session(s) between ${prevDate} and ${rec.originalExchangeDate} (missing prices left blank — never invented).`,
            });
          }
        }
      }

      // 7. Outdated series check (mode2 active series checked against stale threshold)
      const latest = sorted[sorted.length - 1];
      if (latest && mappedInst?.appModuleOrigin === 'mode2_practice') {
        const lagDays = calculateCalendarLagDays(
          latest.originalExchangeDate,
          referenceNow
        );
        if (lagDays !== null && lagDays > this.staleThresholdDays) {
          counts.outdatedRecords += 1;
          issues.push({
            category: 'outdated_record',
            severity: 'warning',
            instrumentKey: storeKey,
            originalExchangeDate: latest.originalExchangeDate,
            message: `Latest record for ${storeKey} is ${lagDays} calendar days old (stale threshold: ${this.staleThresholdDays} days).`,
          });
        }
      }
    }

    const totalErrors = issues.filter((x) => x.severity === 'error').length;
    const totalWarnings = issues.filter((x) => x.severity === 'warning').length;
    const overallStatus: DataQualityReport['overallStatus'] =
      totalErrors > 0 ? 'fail' : totalWarnings > 0 ? 'warning' : 'pass';

    return {
      checkedAt: referenceNow.toISOString(),
      overallStatus,
      instrumentsChecked: this.instrumentsByKey.size,
      recordsChecked,
      counts,
      totalWarnings,
      totalErrors,
      issues: issues.slice(0, 60),
    };
  }

  validateProviderReadiness(
    referenceNow: Date = new Date()
  ): ProviderReadinessReport {
    return this.authorisedStub.validateReadiness(this.cacheTtlMs, referenceNow);
  }

  async attemptAuthorisedProviderSync(): Promise<{
    ok: false;
    errorCode: 'PROVIDER_DISABLED';
    message: string;
    readiness: ProviderReadinessReport;
  }> {
    const readiness = this.validateProviderReadiness();
    const health = await this.authorisedStub.healthCheck();
    return {
      ok: false,
      errorCode: 'PROVIDER_DISABLED',
      message:
        health.reason ??
        'PROVIDER_DISABLED: External provider requires full licensing approval and server credentials.',
      readiness,
    };
  }

  async getHistoricalOhlcv(
    symbolOrKeyOrId: string,
    options?: {
      fromDate?: string;
      toDate?: string;
      limit?: number;
      referenceNow?: Date;
      bypassCache?: boolean;
      staleThresholdDays?: number;
    }
  ): Promise<MarketDataOhlcvQueryResult> {
    const referenceNow = options?.referenceNow ?? new Date();
    const cleanInput =
      typeof symbolOrKeyOrId === 'string' ? symbolOrKeyOrId.trim() : '';

    if (!cleanInput || !/^[A-Za-z0-9:._-]{1,48}$/.test(cleanInput)) {
      return {
        ok: false,
        instrument: null,
        records: [],
        dataSourceKind: 'sample_development',
        dataSourceLabel: DATA_SOURCE_LABELS.sample_development,
        dataAsOfDate: null,
        lagDays: null,
        isStale: false,
        staleWarning: null,
        missingDataReason: 'Invalid stock symbol or instrument identifier.',
        cacheHit: false,
        errorCode: 'INVALID_SYMBOL',
      };
    }

    const instrument = this.findInstrument(cleanInput);
    if (!instrument) {
      return {
        ok: false,
        instrument: null,
        records: [],
        dataSourceKind: 'sample_development',
        dataSourceLabel: DATA_SOURCE_LABELS.sample_development,
        dataAsOfDate: null,
        lagDays: null,
        isStale: false,
        staleWarning: null,
        missingDataReason: `No mapped stock instrument found for "${cleanInput}".`,
        cacheHit: false,
        errorCode: 'INSTRUMENT_NOT_FOUND',
      };
    }

    const cacheKey = `${instrument.instrumentKey}|${options?.fromDate ?? ''}|${
      options?.toDate ?? ''
    }|${options?.limit ?? ''}`;

    const nowMs = referenceNow.getTime();
    if (!options?.bypassCache) {
      const cached = this.cache.get(cacheKey);
      if (cached && cached.expiresAtMs > nowMs) {
        this.cacheHits += 1;
        return this.buildQuerySuccess(
          instrument,
          cached.records,
          referenceNow,
          true,
          options?.staleThresholdDays
        );
      }
    }

    this.cacheMisses += 1;

    let stored = this.ohlcvStore.get(instrument.instrumentKey) ?? [];
    if (stored.length === 0) {
      try {
        const health = await this.sampleAdapter.healthCheck();
        if (!health.ok) {
          return {
            ok: false,
            instrument,
            records: [],
            dataSourceKind: instrument.dataSourceKind,
            dataSourceLabel: DATA_SOURCE_LABELS[instrument.dataSourceKind],
            dataAsOfDate: null,
            lagDays: null,
            isStale: false,
            staleWarning: null,
            missingDataReason: `Data provider unavailable: ${
              health.reason ?? 'unknown provider error'
            }`,
            cacheHit: false,
            errorCode: 'PROVIDER_ERROR',
          };
        }
        const fetched = await this.sampleAdapter.fetchHistoricalOhlcv(
          instrument.instrumentKey,
          options?.fromDate,
          options?.toDate
        );
        if (fetched.length > 0) {
          this.ingestRecords(fetched, referenceNow);
          stored = this.ohlcvStore.get(instrument.instrumentKey) ?? [];
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : 'Provider connection failed.';
        return {
          ok: false,
          instrument,
          records: [],
          dataSourceKind: instrument.dataSourceKind,
          dataSourceLabel: DATA_SOURCE_LABELS[instrument.dataSourceKind],
          dataAsOfDate: null,
          lagDays: null,
          isStale: false,
          staleWarning: null,
          missingDataReason: msg,
          cacheHit: false,
          errorCode: 'PROVIDER_ERROR',
        };
      }
    }

    const compliant = stored.filter((rec) => {
      const lag = calculateCalendarLagDays(
        rec.originalExchangeDate,
        referenceNow
      );
      if (lag === null || lag < MIN_MARKET_DATA_LAG_DAYS) return false;
      if (options?.fromDate && rec.originalExchangeDate < options.fromDate) {
        return false;
      }
      if (options?.toDate && rec.originalExchangeDate > options.toDate) {
        return false;
      }
      return true;
    });

    const sliced =
      typeof options?.limit === 'number' && options.limit > 0
        ? compliant.slice(-Math.floor(options.limit))
        : compliant;

    if (sliced.length === 0) {
      return {
        ok: false,
        instrument,
        records: [],
        dataSourceKind: instrument.dataSourceKind,
        dataSourceLabel: DATA_SOURCE_LABELS[instrument.dataSourceKind],
        dataAsOfDate: null,
        lagDays: null,
        isStale: false,
        staleWarning: null,
        missingDataReason: `No 30-day-lag-compliant OHLCV records available for ${instrument.instrumentKey} in the requested date range.`,
        cacheHit: false,
        errorCode: 'MISSING_DATA',
      };
    }

    this.cache.set(cacheKey, {
      expiresAtMs: nowMs + this.cacheTtlMs,
      records: sliced,
    });

    return this.buildQuerySuccess(
      instrument,
      sliced,
      referenceNow,
      false,
      options?.staleThresholdDays
    );
  }

  private buildQuerySuccess(
    instrument: MarketInstrument,
    records: OhlcvRecord[],
    referenceNow: Date,
    cacheHit: boolean,
    customStaleDays?: number
  ): MarketDataOhlcvQueryResult {
    const latest = records[records.length - 1];
    const dataAsOfDate = latest ? latest.originalExchangeDate : null;
    const lagDays = dataAsOfDate
      ? calculateCalendarLagDays(dataAsOfDate, referenceNow)
      : null;

    const threshold = Math.max(
      MIN_MARKET_DATA_LAG_DAYS,
      customStaleDays ?? this.staleThresholdDays
    );
    const isStale = lagDays !== null && lagDays > threshold;
    const staleWarning = isStale
      ? `Data age is ${lagDays} calendar days (exceeds ${threshold}-day delayed-feed freshness window).`
      : null;

    const sourceKind = latest?.dataSourceKind ?? instrument.dataSourceKind;

    return {
      ok: true,
      instrument,
      records,
      dataSourceKind: sourceKind,
      dataSourceLabel: DATA_SOURCE_LABELS[sourceKind],
      dataAsOfDate,
      lagDays,
      isStale,
      staleWarning,
      missingDataReason: null,
      cacheHit,
    };
  }

  getStatusSnapshot(referenceNow: Date = new Date()): MarketDataStatusSnapshot {
    let totalOhlcvRecords = 0;
    let latestMode2AsOfDate: string | null = null;
    let latestOverallAsOfDate: string | null = null;

    for (const [key, list] of this.ohlcvStore.entries()) {
      totalOhlcvRecords += list.length;
      const latest = list[list.length - 1];
      if (!latest) continue;
      if (
        !latestOverallAsOfDate ||
        latest.originalExchangeDate > latestOverallAsOfDate
      ) {
        latestOverallAsOfDate = latest.originalExchangeDate;
      }
      const inst = this.instrumentsByKey.get(key);
      if (inst?.appModuleOrigin === 'mode2_practice') {
        if (
          !latestMode2AsOfDate ||
          latest.originalExchangeDate > latestMode2AsOfDate
        ) {
          latestMode2AsOfDate = latest.originalExchangeDate;
        }
      }
    }

    const activeAsOf = latestMode2AsOfDate ?? latestOverallAsOfDate;
    const lagDays = activeAsOf
      ? calculateCalendarLagDays(activeAsOf, referenceNow)
      : null;
    const isStale =
      lagDays !== null ? lagDays > this.staleThresholdDays : true;
    const staleWarningMessage =
      activeAsOf === null
        ? 'No compliant OHLCV records are currently loaded.'
        : isStale
        ? `Sample delayed data is ${lagDays} calendar days old (stale threshold: ${this.staleThresholdDays} days).`
        : null;

    const policy: MarketDataCompliancePolicy = {
      minCalendarLagDays: MIN_MARKET_DATA_LAG_DAYS,
      staleWarningThresholdDays: this.staleThresholdDays,
      zeroApiBudgetMode: true,
      realExchangeFeedConnected: false,
      scrapingProhibited: true,
    };

    const sampleProviderSummary: ProviderConfigPublicSummary = {
      providerId: this.sampleAdapter.providerId,
      displayName: this.sampleAdapter.displayName,
      adapterKind: 'sample_development',
      isEnabled: this.sampleAdapter.isAvailable(),
      writtenPermissionVerified: true,
      multiUserDisplayPermitted: true,
      retentionCachingPermitted: true,
      credentialsConfigured: false,
      activationState: this.sampleAdapter.isAvailable()
        ? 'active_sample_only'
        : 'error',
      minLagCalendarDays: MIN_MARKET_DATA_LAG_DAYS,
      notes: this.lastProviderError
        ? `Sample adapter reported error: ${this.lastProviderError}`
        : 'Active zero-budget development dataset clearly marked as Sample Historical Data.',
    };

    return {
      compliancePolicy: policy,
      activeDataSourceKind: 'sample_development',
      activeDataSourceLabel: DATA_SOURCE_LABELS.sample_development,
      dataAsOfDate: activeAsOf,
      latestEligibleMarketDate: getLatestEligibleMarketDate(
        referenceNow,
        MIN_MARKET_DATA_LAG_DAYS
      ),
      lagDaysFromToday: lagDays,
      isStale,
      staleWarningMessage,
      instrumentCount: this.instrumentsByKey.size,
      totalOhlcvRecords,
      providers: [sampleProviderSummary, this.authorisedStub.getGuardStatus()],
      lastIngestionSummary: this.lastIngestionSummary,
      cacheStats: {
        entries: this.cache.size,
        ttlMs: this.cacheTtlMs,
        hits: this.cacheHits,
        misses: this.cacheMisses,
      },
    };
  }

  getAdminStatusSnapshot(
    referenceNow: Date = new Date()
  ): AdminMarketDataStatusSnapshot {
    const status = this.getStatusSnapshot(referenceNow);
    const qualityReport = this.runDataQualityChecks(referenceNow);
    const providerReadiness = this.validateProviderReadiness(referenceNow);
    const latestEligibleMarketDate = getLatestEligibleMarketDate(
      referenceNow,
      MIN_MARKET_DATA_LAG_DAYS
    );

    const lastSuccessfulIngestion =
      this.ingestionLogs.find(
        (l) => l.status === 'success' || l.status === 'partial'
      ) ?? null;
    const lastFailedIngestion =
      this.ingestionLogs.find(
        (l) => l.status === 'error' || l.status === 'rejected'
      ) ?? null;

    const observedLatestDate = status.dataAsOfDate;
    const observedLagDays = status.lagDaysFromToday;
    const lagCompliant =
      observedLatestDate === null ||
      (observedLagDays !== null && observedLagDays >= MIN_MARKET_DATA_LAG_DAYS);

    return {
      status,
      providerReadiness,
      qualityReport,
      syncInProgress: this.syncInProgress,
      lastSuccessfulIngestion,
      lastFailedIngestion,
      totalRecordsImported: this.totalRecordsImported,
      recentIngestionLogs: this.ingestionLogs.slice(0, 12),
      delayValidationStatus: {
        compliant: lagCompliant,
        minRequiredLagDays: MIN_MARKET_DATA_LAG_DAYS,
        latestEligibleMarketDate,
        observedLatestDate,
        observedLagDays,
        summary: lagCompliant
          ? `Compliant: all served dates <= ${latestEligibleMarketDate} (${
              observedLagDays ?? MIN_MARKET_DATA_LAG_DAYS
            }d lag >= 30d minimum).`
          : `Violation detected: observed date ${observedLatestDate} is under 30 calendar days.`,
      },
      supabasePersistence: {
        serverKeyConfigured: this.supabaseServerKeyConfigured,
        lastSyncPersisted: this.lastSyncPersisted,
        lastPersistenceNote: this.lastPersistenceNote,
      },
    };
  }

  clearCache(): void {
    this.cache.clear();
  }

  private recordLogEntry(entry: IngestionLogEntry): void {
    this.ingestionLogs.unshift(entry);
    if (this.ingestionLogs.length > 25) {
      this.ingestionLogs.length = 25;
    }
  }

  private invalidateCacheForInstrument(instrumentKey: string): void {
    const prefix = `${instrumentKey}|`;
    for (const key of this.cache.keys()) {
      if (key.startsWith(prefix)) {
        this.cache.delete(key);
      }
    }
  }
}

export function createDefaultMarketDataService(
  options?: Pick<
    MarketDataServiceOptions,
    'persistenceHook' | 'supabaseServerKeyConfigured'
  >
): MarketDataService {
  const externalEnabled =
    (
      process.env.MARKET_DATA_EXTERNAL_ENABLED ??
      process.env.market_data_external_enabled
    )?.toLowerCase() === 'true';
  const providerName =
    (
      process.env.MARKET_DATA_PROVIDER_NAME ??
      process.env.market_data_provider_name
    )?.trim() ?? '';
  const writtenPermissionVerified =
    (
      process.env.MARKET_DATA_WRITTEN_PERMISSION ??
      process.env.market_data_written_permission
    )?.toLowerCase() === 'true';
  const multiUserDisplayPermitted =
    (
      process.env.MARKET_DATA_MULTIUSER_DISPLAY_PERMITTED ??
      process.env.market_data_multiuser_display_permitted
    )?.toLowerCase() === 'true';
  const retentionPolicy =
    (
      process.env.MARKET_DATA_RETENTION_POLICY ??
      process.env.market_data_retention_policy
    )?.trim() ?? 'unconfigured';
  const rawKey =
    (
      process.env.MARKET_DATA_PROVIDER_API_KEY ??
      process.env.market_data_provider_api_key
    )?.trim() ?? '';
  const credentialsConfigured =
    Boolean(rawKey) && rawKey !== 'SERVER_ONLY_UNCONFIGURED';

  return new MarketDataService({
    persistenceHook: options?.persistenceHook,
    supabaseServerKeyConfigured: options?.supabaseServerKeyConfigured,
    authorisedStub: new AuthorisedDelayedProviderStub({
      providerName,
      externalEnabled,
      writtenPermissionVerified,
      multiUserDisplayPermitted,
      retentionPolicy,
      credentialsConfigured,
      minLagDays: MIN_MARKET_DATA_LAG_DAYS,
      requiredEnvVarsSnapshot: {
        MARKET_DATA_EXTERNAL_ENABLED: externalEnabled,
        MARKET_DATA_PROVIDER_NAME: Boolean(providerName),
        MARKET_DATA_WRITTEN_PERMISSION: writtenPermissionVerified,
        MARKET_DATA_MULTIUSER_DISPLAY_PERMITTED: multiUserDisplayPermitted,
        MARKET_DATA_RETENTION_POLICY:
          Boolean(retentionPolicy) && retentionPolicy !== 'unconfigured',
        MARKET_DATA_PROVIDER_API_KEY: credentialsConfigured,
      },
    }),
  });
}
