import React from 'react';
import { AlertTriangle, CalendarClock, Database, ShieldCheck } from 'lucide-react';
import {
  useInstrumentMarketSummary,
  useMarketDataStatus,
} from '../../utils/marketDataClient';

interface MarketDataNoticeProps {
  /** Optional ticker, instrumentKey, or linkedAppId (e.g. 'abc-tech' or 'ABCTECH') */
  instrumentIdentifier?: string;
  /** Context label shown on the notice (e.g. 'Stock Directory', 'Advanced Charts') */
  contextLabel?: string;
  /** Strictly suppresses ticker, exchange, and dates during Mode 1 blind rounds */
  blindLockActive?: boolean;
  /** Compact strip for chart containers vs full informational bar for pages */
  variant?: 'bar' | 'inline';
  /** Suppress stale warnings for intentionally historical multi-year Mode 1 replays */
  hideArchiveStaleWarning?: boolean;
}

export const MarketDataNotice: React.FC<MarketDataNoticeProps> = ({
  instrumentIdentifier,
  contextLabel,
  blindLockActive = false,
  variant = 'bar',
  hideArchiveStaleWarning = false,
}) => {
  const { status } = useMarketDataStatus();
  const { summary } = useInstrumentMarketSummary(
    instrumentIdentifier,
    blindLockActive || !instrumentIdentifier
  );

  const sourceKind =
    summary?.dataSourceKind ?? status.activeDataSourceKind;
  const sourceLabel =
    summary?.dataSourceLabel ?? status.activeDataSourceLabel;
  const asOfDate = blindLockActive
    ? null
    : summary?.dataAsOfDate ?? status.dataAsOfDate;
  const lagDays = blindLockActive
    ? null
    : summary?.lagDays ?? status.lagDaysFromToday;
  const isStale =
    !blindLockActive &&
    !hideArchiveStaleWarning &&
    Boolean(summary ? summary.isStale : status.isStale);
  const staleMessage = summary?.staleWarning ?? status.staleWarningMessage;

  const isAuthorisedFeed = sourceKind === 'authorised_delayed';
  const mappedKey =
    !blindLockActive && summary?.instrument
      ? summary.instrument.instrumentKey
      : null;

  if (variant === 'inline') {
    return (
      <div className="bg-[#131A24] border border-slate-800/80 rounded-lg px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#7BB1B4]">
            <Database className="w-3.5 h-3.5 shrink-0" />
            <span>{sourceLabel}</span>
          </span>
          {mappedKey && (
            <>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="font-mono text-slate-300">{mappedKey}</span>
            </>
          )}
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#68AD87] shrink-0" />
            <span>
              {status.compliancePolicy.minCalendarLagDays}+ calendar day lag
              enforced
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono">
          {blindLockActive ? (
            <span className="text-[#C89F5D]">
              Blind Lock: Ticker &amp; dates hidden until reveal
            </span>
          ) : asOfDate ? (
            <span className="text-slate-300">
              Data as of {asOfDate}
              {lagDays !== null ? ` (${lagDays}d lag)` : ''}
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#131A24] border border-slate-800/90 rounded-xl px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded font-medium border ${
            isAuthorisedFeed
              ? 'bg-[#172B23] border-[#2B5944] text-[#8CC5A4]'
              : 'bg-[#1E242E] border-[#4A3F2B] text-[#C89F5D]'
          }`}
        >
          <Database className="w-3.5 h-3.5 shrink-0" />
          <span>{sourceLabel}</span>
        </span>

        {contextLabel && (
          <span className="text-slate-400">
            Scope: <span className="text-slate-200 font-medium">{contextLabel}</span>
          </span>
        )}

        {mappedKey && (
          <span className="font-mono text-slate-300">
            Instrument: <span className="text-[#7BB1B4]">{mappedKey}</span>
          </span>
        )}

        <span className="inline-flex items-center gap-1 text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-[#68AD87] shrink-0" />
          <span>
            External exchange APIs disabled (Sample data active ·{' '}
            {status.compliancePolicy.minCalendarLagDays}-day lag enforced)
          </span>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3 shrink-0 font-mono text-[11px]">
        {isStale && staleMessage && (
          <span className="inline-flex items-center gap-1 text-[#C89F5D]">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{staleMessage}</span>
          </span>
        )}

        <span className="inline-flex items-center gap-1.5 text-slate-300">
          <CalendarClock className="w-3.5 h-3.5 text-[#6EA3A7] shrink-0" />
          {blindLockActive ? (
            <span>Historical episode date hidden until decision reveal</span>
          ) : asOfDate ? (
            <span>
              As of <strong className="text-slate-100">{asOfDate}</strong>
              {lagDays !== null ? ` (${lagDays}d lag)` : ''}
            </span>
          ) : (
            <span>Sample schedule active</span>
          )}
        </span>
      </div>
    </div>
  );
};
