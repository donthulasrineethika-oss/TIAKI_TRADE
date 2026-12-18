import { Candle } from '../types/game';

/**
 * Simple Moving Average over `period` closing prices.
 * Returns `null` for indices prior to `period - 1`.
 */
export function calculateSMA(
  candles: Candle[],
  period: number
): (number | null)[] {
  if (period <= 0) return candles.map(() => null);
  const result: (number | null)[] = new Array(candles.length).fill(null);
  let rollingSum = 0;

  for (let i = 0; i < candles.length; i++) {
    rollingSum += candles[i].close;
    if (i >= period) {
      rollingSum -= candles[i - period].close;
    }
    if (i >= period - 1) {
      result[i] = Number((rollingSum / period).toFixed(2));
    }
  }

  return result;
}

/**
 * Exponential Moving Average seeded with the initial SMA(period).
 * Smoothing factor k = 2 / (period + 1).
 * Returns `null` for indices prior to `period - 1`.
 */
export function calculateEMA(
  candles: Candle[],
  period: number
): (number | null)[] {
  if (period <= 0 || candles.length < period) {
    return candles.map(() => null);
  }

  const result: (number | null)[] = new Array(candles.length).fill(null);
  const k = 2 / (period + 1);

  let initialSum = 0;
  for (let i = 0; i < period; i++) {
    initialSum += candles[i].close;
  }

  let prevEma = initialSum / period;
  result[period - 1] = Number(prevEma.toFixed(2));

  for (let i = period; i < candles.length; i++) {
    prevEma = candles[i].close * k + prevEma * (1 - k);
    result[i] = Number(prevEma.toFixed(2));
  }

  return result;
}

/**
 * Wilder's Relative Strength Index (RSI) over `period` (typically 14).
 * Returns `null` for indices prior to `period`.
 */
export function calculateRSI(
  candles: Candle[],
  period = 14
): (number | null)[] {
  const result: (number | null)[] = new Array(candles.length).fill(null);
  if (period <= 0 || candles.length <= period) {
    return result;
  }

  let gainSum = 0;
  let lossSum = 0;

  for (let i = 1; i <= period; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    if (diff > 0) gainSum += diff;
    else if (diff < 0) lossSum += Math.abs(diff);
  }

  let avgGain = gainSum / period;
  let avgLoss = lossSum / period;

  const computeRsi = (g: number, l: number): number => {
    if (l === 0) return g === 0 ? 50 : 100;
    const rs = g / l;
    return Number((100 - 100 / (1 + rs)).toFixed(2));
  };

  result[period] = computeRsi(avgGain, avgLoss);

  for (let i = period + 1; i < candles.length; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? Math.abs(diff) : 0;

    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    result[i] = computeRsi(avgGain, avgLoss);
  }

  return result;
}

/**
 * Keeps the simulated chart grounded in existing data while syncing the final
 * bar to the simulated current LTP when the user triggers price ticks.
 */
export function syncCandlesWithLiveLtp(
  candles: Candle[],
  liveLtp: number
): Candle[] {
  if (candles.length === 0) return candles;
  const last = candles[candles.length - 1];
  if (last.close === liveLtp) return candles;

  const updatedLast: Candle = {
    ...last,
    close: liveLtp,
    high: Number(Math.max(last.high, liveLtp).toFixed(2)),
    low: Number(Math.min(last.low, liveLtp).toFixed(2)),
  };

  return [...candles.slice(0, -1), updatedLast];
}
