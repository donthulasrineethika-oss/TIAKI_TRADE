import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  IngestionLogEntry,
  MarketDataStatusSnapshot,
  MarketInstrument,
  OhlcvRecord,
  ProviderReadinessReport,
} from '../types/marketData.ts';
import type { SupabaseSyncPersistenceResult } from './marketDataService.ts';

let cachedServiceClient: SupabaseClient | null | undefined;

export function isSupabaseServiceRoleConfigured(): boolean {
  const url =
    (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL)?.trim() ?? '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '';
  return Boolean(url && key);
}

export function getServerSupabaseAdminClient(): SupabaseClient | null {
  if (cachedServiceClient !== undefined) return cachedServiceClient;

  const url =
    (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL)?.trim() ?? '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '';

  if (!url || !serviceKey) {
    cachedServiceClient = null;
    return null;
  }

  cachedServiceClient = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return cachedServiceClient;
}

export function getServerSupabaseAuthVerifierClient(): SupabaseClient | null {
  const admin = getServerSupabaseAdminClient();
  if (admin) return admin;

  const url =
    (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL)?.trim() ?? '';
  const anonKey =
    (
      process.env.SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY
    )?.trim() ?? '';

  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function getConfiguredAdminEmails(): string[] {
  const raw = process.env.MARKET_DATA_ADMIN_EMAILS?.trim() ?? '';
  if (!raw) return [];
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export async function verifySupabaseAdminBearer(token: string): Promise<{
  isAdmin: boolean;
  email: string | null;
  userId: string | null;
}> {
  const verifier = getServerSupabaseAuthVerifierClient();
  if (!verifier || !token) {
    return { isAdmin: false, email: null, userId: null };
  }

  try {
    const { data, error } = await verifier.auth.getUser(token);
    if (error || !data?.user) {
      return { isAdmin: false, email: null, userId: null };
    }

    const email = (data.user.email ?? '').trim().toLowerCase();
    const userId = data.user.id;
    const configuredAdmins = getConfiguredAdminEmails();
    if (email && configuredAdmins.includes(email)) {
      return { isAdmin: true, email, userId };
    }

    const serviceClient = getServerSupabaseAdminClient();
    if (serviceClient) {
      const { data: adminRow } = await serviceClient
        .from('app_admins')
        .select('user_id, email')
        .eq('user_id', userId)
        .maybeSingle();
      if (adminRow) {
        return { isAdmin: true, email: email || null, userId };
      }
    }

    return { isAdmin: false, email: email || null, userId };
  } catch {
    return { isAdmin: false, email: null, userId: null };
  }
}

export async function upsertMarketDataBatchToSupabase(payload: {
  instruments: MarketInstrument[];
  records: OhlcvRecord[];
  logEntry: IngestionLogEntry;
  statusSnapshot: MarketDataStatusSnapshot;
  readiness?: ProviderReadinessReport;
}): Promise<SupabaseSyncPersistenceResult> {
  const client = getServerSupabaseAdminClient();
  if (!client) {
    return {
      persisted: false,
      note: 'SUPABASE_SERVICE_ROLE_KEY not configured on server; ingestion stored in server memory only.',
    };
  }

  try {
    // 1. Idempotent upsert of market instruments
    const instRows = payload.instruments.map((i) => ({
      instrument_key: i.instrumentKey,
      symbol: i.symbol,
      company_name: i.companyName,
      exchange: i.exchange,
      isin_placeholder: i.isinPlaceholder,
      sector: i.sector,
      currency: i.currency,
      app_module_origin: i.appModuleOrigin,
      linked_app_id: i.linkedAppId,
      data_source_kind: i.dataSourceKind,
      is_active: i.isActive,
      updated_at: new Date().toISOString(),
    }));

    const { data: upsertedInstruments, error: instErr } = await client
      .from('market_instruments')
      .upsert(instRows, { onConflict: 'instrument_key' })
      .select('id, instrument_key');

    if (instErr) {
      return {
        persisted: false,
        note: `Instrument upsert skipped/failed: ${instErr.message}`,
      };
    }

    const idMap = new Map<string, string>();
    (upsertedInstruments ?? []).forEach((row) => {
      if (row?.instrument_key && row?.id) {
        idMap.set(String(row.instrument_key).toUpperCase(), String(row.id));
      }
    });

    // 2. Safe chunked upsert of OHLCV records (never overwriting invalid lag via DB CHECK)
    const ohlcvRows = payload.records
      .map((r) => {
        const instId = idMap.get(r.instrumentKey.toUpperCase());
        if (!instId) return null;
        return {
          instrument_id: instId,
          original_exchange_date: r.originalExchangeDate,
          open_price: r.open,
          high_price: r.high,
          low_price: r.low,
          close_price: r.close,
          volume: r.volume,
          adjusted_close: r.adjustedClose ?? null,
          corporate_action_note: r.corporateActionNote ?? null,
          data_source_kind: r.dataSourceKind,
          source_label: r.sourceLabel,
          ingested_at: r.ingestedAt,
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);

    const CHUNK_SIZE = 200;
    for (let i = 0; i < ohlcvRows.length; i += CHUNK_SIZE) {
      const chunk = ohlcvRows.slice(i, i + CHUNK_SIZE);
      const { error: ohlcvErr } = await client
        .from('market_ohlcv_records')
        .upsert(chunk, {
          onConflict: 'instrument_id,original_exchange_date,data_source_kind',
        });
      if (ohlcvErr) {
        return {
          persisted: false,
          note: `OHLCV upsert failed at batch ${i}: ${ohlcvErr.message}`,
        };
      }
    }

    // 3. Append immutable server-only ingestion audit log
    await client.from('market_data_ingestion_logs').insert({
      provider_id: payload.logEntry.providerId,
      data_source_kind: payload.logEntry.dataSourceKind,
      records_received: payload.logEntry.recordsReceived,
      records_accepted: payload.logEntry.recordsAccepted,
      records_rejected: payload.logEntry.recordsRejected,
      duplicates_skipped: payload.logEntry.duplicatesSkipped,
      stale_warnings: payload.logEntry.qualityWarningsCount,
      data_as_of_date: payload.logEntry.dataAsOfDate,
      status: payload.logEntry.status,
      error_summary: payload.logEntry.errorMessage,
      details_json: {
        jobId: payload.logEntry.jobId,
        attempts: payload.logEntry.attempts,
        recordsUpdated: payload.logEntry.recordsUpdated,
        errorCode: payload.logEntry.errorCode,
      },
    });

    // 4. Update public non-secret status attribution row
    await client.from('market_data_source_status').upsert(
      {
        status_key: 'primary',
        active_source_kind: payload.statusSnapshot.activeDataSourceKind,
        active_source_label: payload.statusSnapshot.activeDataSourceLabel,
        real_exchange_feed_connected: false,
        min_lag_calendar_days:
          payload.statusSnapshot.compliancePolicy.minCalendarLagDays,
        latest_data_as_of_date: payload.statusSnapshot.dataAsOfDate,
        last_checked_at: new Date().toISOString(),
      },
      { onConflict: 'status_key' }
    );

    return {
      persisted: true,
      note: `Synced ${instRows.length} instrument(s) and ${ohlcvRows.length} OHLCV record(s) to Supabase.`,
    };
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : 'Unexpected Supabase sync error.';
    return {
      persisted: false,
      note: `Supabase sync error: ${msg}`,
    };
  }
}

export async function loadClaimedAdminPasscodeFromSupabase(): Promise<string | null> {
  const client = getServerSupabaseAdminClient();
  if (!client) return null;
  try {
    const { data } = await client
      .from('market_admin_auth_state')
      .select('passcode_hash')
      .eq('config_key', 'primary')
      .maybeSingle();
    return data?.passcode_hash ? String(data.passcode_hash) : null;
  } catch {
    return null;
  }
}

export async function saveClaimedAdminPasscodeToSupabase(
  passcodeHash: string,
  claimedBy: string
): Promise<boolean> {
  const client = getServerSupabaseAdminClient();
  if (!client) return false;
  try {
    const { error } = await client.from('market_admin_auth_state').insert({
      config_key: 'primary',
      passcode_hash: passcodeHash,
      claimed_by: claimedBy,
    });
    return !error;
  } catch {
    return false;
  }
}
