import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  XCircle,
} from 'lucide-react';
import type { AdminMarketDataStatusSnapshot } from '../../types/marketData';
import {
  AdminAuthStateResponse,
  claimFirstRunAdminPasscode,
  fetchAdminAuthState,
  fetchAdminMarketDataStatus,
  loginAdminWithPasscode,
  testAdminAuthorisedSyncLock,
  triggerAdminMarketDataSync,
  triggerAdminQualityCheck,
} from '../../utils/marketDataClient';

interface MarketDataAdminViewProps {
  supabaseAccessToken?: string | null;
  userEmail?: string | null;
}

export const MarketDataAdminView: React.FC<MarketDataAdminViewProps> = ({
  supabaseAccessToken = null,
  userEmail = null,
}) => {
  // Keep admin token strictly in React memory — never in localStorage/sessionStorage
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authState, setAuthState] = useState<AdminAuthStateResponse | null>(
    null
  );
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [passcodeInput, setPasscodeInput] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState<boolean>(false);

  const [adminStatus, setAdminStatus] =
    useState<AdminMarketDataStatusSnapshot | null>(null);
  const [statusLoading, setStatusLoading] = useState<boolean>(false);
  const [actionNotice, setActionNotice] = useState<{
    tone: 'ok' | 'warn' | 'err';
    text: string;
  } | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const activeBearer =
    adminToken ??
    (authState?.authenticatedAdmin && supabaseAccessToken
      ? supabaseAccessToken
      : null);

  const refreshAuthAndStatus = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const candidateToken = adminToken ?? supabaseAccessToken;
      const state = await fetchAdminAuthState(candidateToken);
      setAuthState(state);

      if (state.authenticatedAdmin && candidateToken) {
        setStatusLoading(true);
        const snap = await fetchAdminMarketDataStatus(candidateToken);
        setAdminStatus(snap);
      } else {
        setAdminStatus(null);
      }
    } catch (err: unknown) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Unable to verify administrator session.'
      );
    } finally {
      setAuthLoading(false);
      setStatusLoading(false);
    }
  }, [adminToken, supabaseAccessToken]);

  useEffect(() => {
    refreshAuthAndStatus();
  }, [refreshAuthAndStatus]);

  const handleClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const trimmed = passcodeInput.trim();
    if (!trimmed) {
      setAuthError('Enter an administrator passcode.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = authState?.requiresClaimSetup
        ? await claimFirstRunAdminPasscode(trimmed)
        : await loginAdminWithPasscode(trimmed);
      setAdminToken(res.token);
      setPasscodeInput('');
      setActionNotice({
        tone: 'ok',
        text: 'Administrator session verified in memory.',
      });
    } catch (err: unknown) {
      setAuthError(
        err instanceof Error ? err.message : 'Authentication failed.'
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleRunSync = async (upsert = false) => {
    if (!activeBearer) return;
    setBusyAction('sync');
    setActionNotice(null);
    try {
      const res = await triggerAdminMarketDataSync(activeBearer, upsert);
      setAdminStatus(res.adminStatus);
      setActionNotice({
        tone: res.ok ? 'ok' : 'err',
        text: res.ok
          ? `Ingestion pipeline completed (accepted: ${
              res.adminStatus.status.lastIngestionSummary?.acceptedCount ?? 0
            }, updated: ${
              res.adminStatus.status.lastIngestionSummary?.updatedCount ?? 0
            }, duplicates skipped: ${
              res.adminStatus.status.lastIngestionSummary?.duplicateCount ?? 0
            }).`
          : res.error || 'Sync job rejected or failed.',
      });
    } catch (err: unknown) {
      setActionNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Sync request failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRunQualityAudit = async () => {
    if (!activeBearer) return;
    setBusyAction('quality');
    setActionNotice(null);
    try {
      const updated = await triggerAdminQualityCheck(activeBearer);
      setAdminStatus(updated);
      setActionNotice({
        tone: updated.qualityReport.totalErrors > 0 ? 'err' : 'ok',
        text: `Quality audit finished: ${updated.qualityReport.recordsChecked} record(s) checked (${updated.qualityReport.totalErrors} errors, ${updated.qualityReport.totalWarnings} warnings).`,
      });
    } catch (err: unknown) {
      setActionNotice({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Quality audit failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleTestExternalLock = async () => {
    if (!activeBearer) return;
    setBusyAction('lock-test');
    setActionNotice(null);
    try {
      const res = await testAdminAuthorisedSyncLock(activeBearer);
      setActionNotice({
        tone: 'warn',
        text: `Verified fail-closed lock (${res.errorCode}): ${res.message}`,
      });
    } catch (err: unknown) {
      setActionNotice({
        tone: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to test external provider lock.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleLockAdmin = () => {
    setAdminToken(null);
    setAdminStatus(null);
    setActionNotice(null);
  };

  // Locked Admin Gate (rendered whenever caller is not verified server-side)
  if (!authState?.authenticatedAdmin || !adminStatus) {
    return (
      <div className="max-w-xl mx-auto py-8 space-y-5">
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-[#131A24] border border-slate-800 text-[#C89F5D] shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-mono text-[#C89F5D]">
                RESTRICTED GOVERNANCE ROUTE
              </div>
              <h1 className="text-xl font-semibold text-slate-100 mt-0.5">
                Admin Market Data Status &amp; Governance
              </h1>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Ingestion diagnostics, provider readiness checks, and sync
                controls are restricted to authorised administrators verified by
                the server.
              </p>
            </div>
          </div>

          {authLoading || statusLoading ? (
            <div className="text-xs text-slate-400 py-4">
              Checking server administrator authorisation...
            </div>
          ) : (
            <form onSubmit={handleClaimOrLogin} className="space-y-4 pt-2">
              {authState?.requiresClaimSetup ? (
                <div className="bg-[#131A24] border border-[#4A3F2B] rounded-lg p-3 text-xs text-slate-300 leading-relaxed">
                  <strong className="text-[#C89F5D]">
                    First-Run Administrator Setup:
                  </strong>{' '}
                  No server admin passcode is configured yet. Choose an
                  administrator passcode (minimum 8 characters) to lock this
                  workspace. You can override it anytime via{' '}
                  <code className="font-mono text-slate-200">
                    MARKET_DATA_ADMIN_PASSCODE
                  </code>{' '}
                  or{' '}
                  <code className="font-mono text-slate-200">
                    MARKET_DATA_ADMIN_EMAILS
                  </code>
                  .
                </div>
              ) : (
                <div className="bg-[#131A24] border border-slate-800 rounded-lg p-3 text-xs text-slate-400 leading-relaxed">
                  Signed in as{' '}
                  <span className="text-slate-200 font-mono">
                    {userEmail ?? 'Guest'}
                  </span>
                  . Enter the administrator passcode below, or sign in with an
                  account listed in server admin configuration.
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-passcode-input"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  {authState?.requiresClaimSetup
                    ? 'Create Administrator Passcode (min 8 characters)'
                    : 'Administrator Passcode'}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-passcode-input"
                    type="password"
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="Enter server admin passcode..."
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#0F141C] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
                    autoComplete="current-password"
                  />
                </div>
              </div>

              {authError && (
                <div className="bg-[#29171B] border border-[#5B3238] rounded-lg px-3 py-2 text-xs text-[#E2A5AA]">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#2B6E73] hover:bg-[#348086] disabled:opacity-60 text-slate-100 text-xs font-semibold cursor-pointer"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>
                  {authSubmitting
                    ? 'Verifying...'
                    : authState?.requiresClaimSetup
                    ? 'Claim Admin Access & Unlock'
                    : 'Unlock Admin Monitoring'}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const {
    status,
    providerReadiness,
    qualityReport,
    lastSuccessfulIngestion,
    lastFailedIngestion,
    totalRecordsImported,
    delayValidationStatus,
    recentIngestionLogs,
    supabasePersistence,
    syncInProgress,
  } = adminStatus;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#7BB1B4]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>ADMIN VERIFIED: {authState.adminIdentity ?? 'ADMIN'}</span>
            <span className="text-slate-600">·</span>
            <span className="text-[#C89F5D]">EXTERNAL FEED LOCKED (PHASE 2)</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-100 mt-1">
            Market Data Pipeline &amp; Readiness Monitor
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Monitors 30-calendar-day lag compliance, data quality checks,
            ingestion pipeline audit logs, and fail-closed readiness for a
            future authorised delayed market provider.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={busyAction !== null || syncInProgress}
            onClick={() => handleRunSync(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2B6E73] hover:bg-[#348086] disabled:opacity-60 text-slate-100 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>
              {busyAction === 'sync'
                ? 'Running Sync...'
                : 'Run Sample Ingestion Sync'}
            </span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleRunQualityAudit}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5 text-[#7BB1B4]" />
            <span>Run Quality Audit</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleTestExternalLock}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-[#54462D] text-xs text-[#C89F5D] cursor-pointer whitespace-nowrap"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Test External Lock</span>
          </button>

          {adminToken && (
            <button
              type="button"
              onClick={handleLockAdmin}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F141C] hover:bg-slate-800 border border-slate-800 text-xs text-slate-400 cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock Session</span>
            </button>
          )}
        </div>
      </div>

      {actionNotice && (
        <div
          className={`rounded-xl px-4 py-3 text-xs border ${
            actionNotice.tone === 'ok'
              ? 'bg-[#14251E] border-[#264D3B] text-[#9ACBB0]'
              : actionNotice.tone === 'warn'
              ? 'bg-[#211E16] border-[#54462D] text-[#DFC086]'
              : 'bg-[#28161A] border-[#5D3037] text-[#E3A0A6]'
          }`}
        >
          {actionNotice.text}
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-400">Provider Activation</div>
          <div className="text-sm font-semibold text-[#C89F5D]">
            External Disabled (Sample Only)
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            Real feed connected:{' '}
            {status.compliancePolicy.realExchangeFeedConnected ? 'YES' : 'NO'}
          </div>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-400">
            30-Day Delay Compliance
          </div>
          <div
            className={`text-sm font-semibold ${
              delayValidationStatus.compliant
                ? 'text-[#68AD87]'
                : 'text-[#CC7B82]'
            }`}
          >
            {delayValidationStatus.compliant ? 'COMPLIANT (>= 30d)' : 'VIOLATION'}
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            Max Eligible: {delayValidationStatus.latestEligibleMarketDate}
          </div>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-400">Total Records Imported</div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-100">
            {totalRecordsImported.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-400">
            {status.instrumentCount} instruments mapped
          </div>
        </div>

        <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-400">Data Quality Status</div>
          <div
            className={`text-sm font-semibold ${
              qualityReport.overallStatus === 'pass'
                ? 'text-[#68AD87]'
                : qualityReport.overallStatus === 'warning'
                ? 'text-[#C89F5D]'
                : 'text-[#CC7B82]'
            }`}
          >
            {qualityReport.overallStatus.toUpperCase()} ({qualityReport.totalErrors}{' '}
            err · {qualityReport.totalWarnings} warn)
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            Checked {qualityReport.recordsChecked} OHLCV rows
          </div>
        </div>
      </div>

      {/* Ingestion Timeline + Supabase Persistence */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-100">
            Ingestion &amp; Delay Summary
          </h2>
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2 py-2 border-b border-slate-800/80">
              <span className="text-slate-400">Last Successful Ingestion</span>
              <span className="font-mono text-slate-200">
                {lastSuccessfulIngestion
                  ? `${lastSuccessfulIngestion.finishedAt.slice(0, 19).replace('T', ' ')} UTC (${lastSuccessfulIngestion.recordsAccepted} accepted)`
                  : 'None recorded'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 py-2 border-b border-slate-800/80">
              <span className="text-slate-400">Last Failed Ingestion</span>
              <span className="font-mono text-slate-200">
                {lastFailedIngestion
                  ? `${lastFailedIngestion.finishedAt.slice(0, 19).replace('T', ' ')} UTC (${lastFailedIngestion.errorCode ?? 'ERROR'})`
                  : 'None recorded'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 py-2 border-b border-slate-800/80">
              <span className="text-slate-400">Observed Active Date</span>
              <span className="font-mono text-slate-200">
                {delayValidationStatus.observedLatestDate ?? 'N/A'} (
                {delayValidationStatus.observedLagDays ?? 0}d lag)
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 py-2">
              <span className="text-slate-400">Supabase Server Sync</span>
              <span className="font-mono text-slate-300 text-right">
                {supabasePersistence.serverKeyConfigured
                  ? supabasePersistence.lastSyncPersisted
                    ? 'Connected & Synced'
                    : 'Configured (Ready)'
                  : 'In-Memory Mode (Service Role Unset)'}
              </span>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            {supabasePersistence.lastPersistenceNote}
          </p>
        </section>

        {/* Provider Readiness Fail-Closed Checklist */}
        <section className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-100">
              External Provider Readiness (Fail-Closed)
            </h2>
            <span className="px-2 py-0.5 rounded bg-[#1E242E] border border-[#4A3F2B] text-[11px] font-mono text-[#C89F5D]">
              DISABLED
            </span>
          </div>
          <div className="space-y-2">
            {providerReadiness.checks.map((chk) => (
              <div
                key={chk.id}
                className="flex items-start gap-2.5 bg-[#0F141C] border border-slate-800/80 rounded-lg p-2.5 text-xs"
              >
                {chk.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-[#68AD87] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-[#C89F5D] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="font-medium text-slate-200">{chk.label}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {chk.detail}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Data Quality Check Breakdown */}
      <section className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-100">
            Data Quality Checks
          </h2>
          <span className="text-xs font-mono text-slate-400">
            Checked: {qualityReport.checkedAt.slice(0, 19).replace('T', ' ')} UTC
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {[
            ['Missing Sessions', qualityReport.counts.missingSessions],
            ['Duplicate Dates', qualityReport.counts.duplicateDates],
            ['Invalid OHLCV', qualityReport.counts.invalidOhlcv],
            ['Negative Volume', qualityReport.counts.negativeVolume],
            ['Invalid Price Ranges', qualityReport.counts.invalidPriceRanges],
            ['Incorrect Mappings', qualityReport.counts.incorrectMappings],
            ['Outdated Records', qualityReport.counts.outdatedRecords],
            ['Incomplete Records', qualityReport.counts.incompleteRecords],
          ].map(([label, val]) => (
            <div
              key={String(label)}
              className="bg-[#0F141C] border border-slate-800/80 rounded-lg px-3 py-2.5"
            >
              <div className="text-slate-400">{label}</div>
              <div
                className={`text-lg font-mono font-bold mt-0.5 ${
                  Number(val) > 0 ? 'text-[#C89F5D]' : 'text-[#68AD87]'
                }`}
              >
                {val}
              </div>
            </div>
          ))}
        </div>

        {qualityReport.issues.length > 0 ? (
          <div className="space-y-1.5 max-h-52 overflow-y-auto pt-1">
            {qualityReport.issues.map((iss, idx) => (
              <div
                key={`${iss.instrumentKey}-${idx}`}
                className="flex items-start gap-2 bg-[#0F141C] border border-slate-800 rounded-lg px-3 py-2 text-xs"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-[#C89F5D] shrink-0 mt-0.5" />
                <div className="text-slate-300">
                  <span className="font-mono text-[#7BB1B4]">
                    {iss.instrumentKey}
                  </span>{' '}
                  — {iss.message}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-xs text-[#68AD87] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              All {qualityReport.recordsChecked} active OHLCV records passed
              structural, mapping, completeness, and continuity audits.
            </span>
          </div>
        )}
      </section>

      {/* Recent Ingestion Audit Logs */}
      <section className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-3">
        <h2 className="text-base font-semibold text-slate-100">
          Recent Server Ingestion Logs
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-3 font-medium">Job ID</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 pr-3 font-medium">Attempts</th>
                <th className="py-2 pr-3 font-medium">Accepted / Upd</th>
                <th className="py-2 pr-3 font-medium">Rejected / Dup</th>
                <th className="py-2 font-medium">Finished (UTC)</th>
              </tr>
            </thead>
            <tbody>
              {recentIngestionLogs.map((log) => (
                <tr
                  key={log.jobId}
                  className="border-b border-slate-800/60 text-slate-200 font-mono"
                >
                  <td className="py-2 pr-3">{log.jobId}</td>
                  <td className="py-2 pr-3 uppercase">{log.status}</td>
                  <td className="py-2 pr-3">{log.attempts}</td>
                  <td className="py-2 pr-3">
                    {log.recordsAccepted} / {log.recordsUpdated}
                  </td>
                  <td className="py-2 pr-3">
                    {log.recordsRejected} / {log.duplicatesSkipped}
                  </td>
                  <td className="py-2">
                    {log.finishedAt.slice(0, 19).replace('T', ' ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
