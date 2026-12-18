import { useEffect, useState } from 'react';
import {
  buildCompliantSampleTradingDates,
  SAMPLE_MARKET_INSTRUMENTS,
  SAMPLE_SOURCE_LABEL,
} from '../data/sampleMarketData';
import type {
  AdminMarketDataStatusSnapshot,
  MarketDataOhlcvQueryResult,
  MarketDataStatusSnapshot,
} from '../types/marketData';

const CLIENT_CACHE_TTL_MS = 60_000;

let cachedStatus: MarketDataStatusSnapshot | null = null;
let cachedStatusTimestamp = 0;
let statusInFlight: Promise<MarketDataStatusSnapshot> | null = null;

const ohlcvMetaCache = new Map<string, MarketDataOhlcvQueryResult>();

export function invalidateMarketDataClientCache(): void {
  cachedStatus = null;
  cachedStatusTimestamp = 0;
  ohlcvMetaCache.clear();
}

function buildFallbackStatus(): MarketDataStatusSnapshot {
  const now = new Date();
  const fallbackDate = buildCompliantSampleTradingDates(1, now, 34)[0];
  const eligible = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 30)
  )
    .toISOString()
    .slice(0, 10);

  return {
    compliancePolicy: {
      minCalendarLagDays: 30,
      staleWarningThresholdDays: 45,
      zeroApiBudgetMode: true,
      realExchangeFeedConnected: false,
      scrapingProhibited: true,
    },
    activeDataSourceKind: 'sample_development',
    activeDataSourceLabel: SAMPLE_SOURCE_LABEL,
    dataAsOfDate: fallbackDate ?? null,
    latestEligibleMarketDate: eligible,
    lagDaysFromToday: 34,
    isStale: false,
    staleWarningMessage: null,
    instrumentCount: SAMPLE_MARKET_INSTRUMENTS.length,
    totalOhlcvRecords: SAMPLE_MARKET_INSTRUMENTS.length * 25,
    providers: [
      {
        providerId: 'tiaki_sample_dev',
        displayName: 'TIAKI Sample Historical Dataset (Development)',
        adapterKind: 'sample_development',
        isEnabled: true,
        writtenPermissionVerified: true,
        multiUserDisplayPermitted: true,
        retentionCachingPermitted: true,
        credentialsConfigured: false,
        activationState: 'active_sample_only',
        minLagCalendarDays: 30,
        notes: 'Active zero-budget development sample dataset.',
      },
      {
        providerId: 'authorised_delayed_eod_stub',
        displayName: 'Authorised 30-Day-Delayed EOD Provider (Disabled Stub)',
        adapterKind: 'authorised_delayed_stub',
        isEnabled: false,
        writtenPermissionVerified: false,
        multiUserDisplayPermitted: false,
        retentionCachingPermitted: false,
        credentialsConfigured: false,
        activationState: 'disabled_awaiting_permission',
        minLagCalendarDays: 30,
        notes:
          'Disabled until written permission, multi-user display, retention policy, and server credentials are configured.',
      },
    ],
    lastIngestionSummary: null,
    cacheStats: {
      entries: 0,
      ttlMs: 60000,
      hits: 0,
      misses: 0,
    },
  };
}

export async function fetchMarketDataStatus(): Promise<MarketDataStatusSnapshot> {
  if (cachedStatus && Date.now() - cachedStatusTimestamp < CLIENT_CACHE_TTL_MS) {
    return cachedStatus;
  }
  if (statusInFlight) return statusInFlight;

  statusInFlight = fetch('/api/market-data/status')
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as MarketDataStatusSnapshot;
      cachedStatus = json;
      cachedStatusTimestamp = Date.now();
      return json;
    })
    .catch(() => {
      const fb = buildFallbackStatus();
      cachedStatus = fb;
      cachedStatusTimestamp = Date.now();
      return fb;
    })
    .finally(() => {
      statusInFlight = null;
    });

  return statusInFlight;
}

export async function fetchInstrumentMarketSummary(
  symbolOrLinkedId: string
): Promise<MarketDataOhlcvQueryResult | null> {
  const key = symbolOrLinkedId.trim();
  if (!key) return null;

  const existing = ohlcvMetaCache.get(key);
  if (existing) return existing;

  try {
    const res = await fetch(
      `/api/market-data/ohlcv/${encodeURIComponent(key)}?limit=5`
    );
    const json = (await res.json()) as MarketDataOhlcvQueryResult;
    if (res.ok && json.ok) {
      ohlcvMetaCache.set(key, json);
      return json;
    }
    return json;
  } catch {
    return null;
  }
}

export function useMarketDataStatus(): {
  status: MarketDataStatusSnapshot;
  loading: boolean;
} {
  const [status, setStatus] = useState<MarketDataStatusSnapshot>(
    () => cachedStatus ?? buildFallbackStatus()
  );
  const [loading, setLoading] = useState<boolean>(!cachedStatus);

  useEffect(() => {
    let active = true;
    fetchMarketDataStatus().then((data) => {
      if (!active) return;
      setStatus(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return { status, loading };
}

export function useInstrumentMarketSummary(
  symbolOrLinkedId: string | null | undefined,
  skip = false
): {
  summary: MarketDataOhlcvQueryResult | null;
  loading: boolean;
} {
  const clean = typeof symbolOrLinkedId === 'string' ? symbolOrLinkedId.trim() : '';
  const [summary, setSummary] = useState<MarketDataOhlcvQueryResult | null>(() =>
    !skip && clean ? ohlcvMetaCache.get(clean) ?? null : null
  );
  const [loading, setLoading] = useState<boolean>(
    () => Boolean(!skip && clean && !ohlcvMetaCache.get(clean))
  );

  useEffect(() => {
    if (skip || !clean) {
      setSummary(null);
      setLoading(false);
      return;
    }
    const hit = ohlcvMetaCache.get(clean);
    if (hit) {
      setSummary(hit);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    fetchInstrumentMarketSummary(clean).then((res) => {
      if (!active) return;
      setSummary(res);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [clean, skip]);

  return { summary, loading };
}

export interface AdminAuthStateResponse {
  authenticatedAdmin: boolean;
  adminIdentity: string | null;
  envPasscodeConfigured: boolean;
  passcodeClaimed: boolean;
  requiresClaimSetup: boolean;
}

export async function fetchAdminAuthState(
  bearerToken?: string | null
): Promise<AdminAuthStateResponse> {
  const headers: Record<string, string> = {};
  if (bearerToken) {
    headers.Authorization = `Bearer ${bearerToken}`;
  }
  const res = await fetch('/api/market-data/admin/auth-state', { headers });
  if (!res.ok) {
    throw new Error(`Unable to check admin auth state (HTTP ${res.status}).`);
  }
  return (await res.json()) as AdminAuthStateResponse;
}

export async function claimFirstRunAdminPasscode(passcode: string): Promise<{
  token: string;
  expiresAt: number;
  adminIdentity: string;
}> {
  const res = await fetch('/api/market-data/admin/claim', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const json = (await res.json()) as {
    token?: string;
    expiresAt?: number;
    adminIdentity?: string;
    error?: string;
  };
  if (!res.ok || !json.token) {
    throw new Error(json.error || `Failed to claim passcode (HTTP ${res.status}).`);
  }
  return {
    token: json.token,
    expiresAt: json.expiresAt ?? Date.now() + 7200000,
    adminIdentity: json.adminIdentity ?? 'claimed-admin',
  };
}

export async function loginAdminWithPasscode(passcode: string): Promise<{
  token: string;
  expiresAt: number;
  adminIdentity: string;
}> {
  const res = await fetch('/api/market-data/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const json = (await res.json()) as {
    token?: string;
    expiresAt?: number;
    adminIdentity?: string;
    error?: string;
  };
  if (!res.ok || !json.token) {
    throw new Error(json.error || `Invalid passcode (HTTP ${res.status}).`);
  }
  return {
    token: json.token,
    expiresAt: json.expiresAt ?? Date.now() + 7200000,
    adminIdentity: json.adminIdentity ?? 'admin',
  };
}

export async function fetchAdminMarketDataStatus(
  bearerToken: string
): Promise<AdminMarketDataStatusSnapshot> {
  const res = await fetch('/api/market-data/admin/status', {
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  const json = (await res.json()) as AdminMarketDataStatusSnapshot & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(json.error || `HTTP ${res.status}`);
  }
  return json;
}

export async function triggerAdminMarketDataSync(
  bearerToken: string,
  upsertOnDuplicate = false
): Promise<{
  ok: boolean;
  errorCode?: string;
  error?: string;
  adminStatus: AdminMarketDataStatusSnapshot;
}> {
  const res = await fetch('/api/market-data/admin/sync', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify({ upsertOnDuplicate }),
  });
  const json = (await res.json()) as {
    ok: boolean;
    errorCode?: string;
    error?: string;
    adminStatus: AdminMarketDataStatusSnapshot;
  };
  invalidateMarketDataClientCache();
  return json;
}

export async function triggerAdminQualityCheck(
  bearerToken: string
): Promise<AdminMarketDataStatusSnapshot> {
  const res = await fetch('/api/market-data/admin/quality-check', {
    method: 'POST',
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  const json = (await res.json()) as AdminMarketDataStatusSnapshot & {
    error?: string;
  };
  if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
  return json;
}

export async function testAdminAuthorisedSyncLock(
  bearerToken: string
): Promise<{ ok: false; errorCode: string; message: string }> {
  const res = await fetch('/api/market-data/admin/authorised-sync', {
    method: 'POST',
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  return (await res.json()) as { ok: false; errorCode: string; message: string };
}
