import { PRACTICE_COMPANIES } from './practicePortalData.ts';
import { STOCK_SCENARIOS } from './scenarios.ts';
import type { MarketInstrument, OhlcvRecord } from '../types/marketData.ts';

export const SAMPLE_SOURCE_LABEL = 'Sample Historical Data (Development)';

function addUtcCalendarDays(baseDate: Date, deltaDays: number): Date {
  return new Date(
    Date.UTC(
      baseDate.getUTCFullYear(),
      baseDate.getUTCMonth(),
      baseDate.getUTCDate() + deltaDays
    )
  );
}

function formatUtcYmd(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Generates N weekday trading dates ending strictly >= minEndLagDays
 * before referenceNow so all development sample OHLCV records comply with
 * the minimum 30-calendar-day educational lag requirement.
 */
export function buildCompliantSampleTradingDates(
  count: number,
  referenceNow: Date = new Date(),
  minEndLagDays = 34
): string[] {
  const safeLag = Math.max(30, minEndLagDays);
  let cursor = addUtcCalendarDays(referenceNow, -safeLag);

  // Step backward until weekday (Mon-Fri)
  while (cursor.getUTCDay() === 0 || cursor.getUTCDay() === 6) {
    cursor = addUtcCalendarDays(cursor, -1);
  }

  const datesDescending: string[] = [];
  while (datesDescending.length < count) {
    const dow = cursor.getUTCDay();
    if (dow !== 0 && dow !== 6) {
      datesDescending.push(formatUtcYmd(cursor));
    }
    cursor = addUtcCalendarDays(cursor, -1);
  }

  return datesDescending.reverse();
}

export const SAMPLE_MARKET_INSTRUMENTS: MarketInstrument[] = [
  ...PRACTICE_COMPANIES.map((company) => ({
    instrumentKey: `${company.exchange}:${company.ticker}`,
    symbol: company.ticker,
    companyName: company.name,
    exchange: company.exchange,
    isinPlaceholder: `SAMPLE-${company.exchange}-${company.ticker}`,
    sector: company.sector,
    currency: 'INR' as const,
    appModuleOrigin: 'mode2_practice' as const,
    linkedAppId: company.id,
    dataSourceKind: 'sample_development' as const,
    isActive: true,
  })),
  ...STOCK_SCENARIOS.map((scenario) => {
    const exchange: MarketInstrument['exchange'] =
      scenario.currencySymbol === '$' ? 'NASDAQ' : 'NSE';
    return {
      instrumentKey: `${exchange}:${scenario.ticker}`,
      symbol: scenario.ticker,
      companyName: scenario.companyName,
      exchange,
      isinPlaceholder: `SAMPLE-HIST-${scenario.ticker}`,
      sector: scenario.sector,
      currency: scenario.currencySymbol === '$' ? ('USD' as const) : ('INR' as const),
      appModuleOrigin: 'mode1_historical' as const,
      linkedAppId: scenario.id,
      dataSourceKind: 'sample_development' as const,
      isActive: true,
    };
  }),
];

/**
 * Produces cleanly structured, validated development OHLCV sample records
 * mapped to all Mode 2 practice stocks and Mode 1 historical scenarios.
 * Never claims live exchange provenance.
 */
export function buildSampleMarketOhlcvRecords(
  referenceNow: Date = new Date()
): OhlcvRecord[] {
  const ingestedAt = referenceNow.toISOString();
  const records: OhlcvRecord[] = [];

  for (const company of PRACTICE_COMPANIES) {
    const sourceSeries = company.charts['1M'];
    const dates = buildCompliantSampleTradingDates(
      sourceSeries.length,
      referenceNow,
      34
    );
    const instrumentKey = `${company.exchange}:${company.ticker}`;

    sourceSeries.forEach((candle, idx) => {
      const open = Math.max(0.01, Number(candle.open.toFixed(2)));
      const close = Math.max(0.01, Number(candle.close.toFixed(2)));
      const high = Math.max(
        open,
        close,
        Number(candle.high.toFixed(2))
      );
      const low = Math.max(
        0.01,
        Math.min(open, close, Number(candle.low.toFixed(2)))
      );
      records.push({
        instrumentKey,
        symbol: company.ticker,
        exchange: company.exchange,
        originalExchangeDate: dates[idx],
        open,
        high,
        low,
        close,
        volume: Math.max(0, Math.round(candle.volume)),
        adjustedClose: close,
        corporateActionNote:
          'Sample educational series — not an official exchange feed',
        dataSourceKind: 'sample_development',
        sourceLabel: SAMPLE_SOURCE_LABEL,
        ingestedAt,
      });
    });
  }

  for (const scenario of STOCK_SCENARIOS) {
    const exchange: MarketInstrument['exchange'] =
      scenario.currencySymbol === '$' ? 'NASDAQ' : 'NSE';
    const instrumentKey = `${exchange}:${scenario.ticker}`;
    // Anchor historical replay study candles safely >= 180 days ago (preserving historical replay spirit)
    const dates = buildCompliantSampleTradingDates(
      scenario.candles.length,
      referenceNow,
      180
    );

    scenario.candles.forEach((candle, idx) => {
      const open = Math.max(0.01, Number(candle.open.toFixed(2)));
      const close = Math.max(0.01, Number(candle.close.toFixed(2)));
      const high = Math.max(open, close, Number(candle.high.toFixed(2)));
      const low = Math.max(
        0.01,
        Math.min(open, close, Number(candle.low.toFixed(2)))
      );
      records.push({
        instrumentKey,
        symbol: scenario.ticker,
        exchange,
        originalExchangeDate: dates[idx],
        open,
        high,
        low,
        close,
        volume: Math.max(0, Math.round(candle.volume)),
        adjustedClose: close,
        corporateActionNote: `Historical replay episode (${scenario.historicalPeriod}) — sample educational dataset`,
        dataSourceKind: 'sample_development',
        sourceLabel: SAMPLE_SOURCE_LABEL,
        ingestedAt,
      });
    });
  }

  return records;
}
