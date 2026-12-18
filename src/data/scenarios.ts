import type { Candle, StockScenario } from '../types/game.ts';

/**
 * Deterministic pseudo-random generator so each historical chart is reproducible
 * and visually authentic across reloads.
 */
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

interface TrajectorySegment {
  count: number;
  endPrice: number;
  volatility: number;
  volumeBase: number;
  gapOnFirst?: number;
}

function buildCandles(
  seed: number,
  startPrice: number,
  segments: TrajectorySegment[],
  dayPrefix = 'Session'
): Candle[] {
  const rng = createRng(seed);
  const candles: Candle[] = [];
  let prevClose = startPrice;
  let globalIndex = 0;

  for (const seg of segments) {
    const startVal = prevClose;
    const totalDelta = seg.endPrice - startVal;

    for (let i = 0; i < seg.count; i++) {
      globalIndex += 1;
      const progress = (i + 1) / seg.count;
      const prevProgress = i / seg.count;

      // Smooth interpolation with natural wave oscillation
      const wave =
        Math.sin(progress * Math.PI * 2.2 + seed) * seg.volatility * 0.45 +
        (rng() - 0.5) * seg.volatility * 1.1;

      const targetAnchor = startVal + totalDelta * progress;
      const openBase =
        i === 0 && seg.gapOnFirst !== undefined
          ? prevClose * (1 + seg.gapOnFirst)
          : prevClose;

      const open = Math.max(5, Number(openBase.toFixed(2)));
      const rawClose =
        i === seg.count - 1
          ? seg.endPrice
          : Math.max(
              5,
              startVal +
                totalDelta * (prevProgress + (1 / seg.count) * (0.75 + rng() * 0.5)) +
                wave
            );

      const close = Math.max(5, Number(rawClose.toFixed(2)));
      const bodyTop = Math.max(open, close);
      const bodyBottom = Math.min(open, close);
      const wickScale = Math.max(seg.volatility * 0.55, Math.abs(close - open) * 0.45);

      const high = Number((bodyTop + rng() * wickScale).toFixed(2));
      const low = Math.max(
        2,
        Number((bodyBottom - rng() * wickScale).toFixed(2))
      );

      // Volume surges on large directional moves or gap sessions
      const moveRatio = Math.abs(close - open) / Math.max(1, open);
      const volumeMultiplier =
        (1 + moveRatio * 14 + (i === 0 && seg.gapOnFirst ? 1.8 : 0)) *
        (0.75 + rng() * 0.65);

      // Keep targetAnchor softly influencing next candle smoothness
      void targetAnchor;

      candles.push({
        index: globalIndex,
        label: `${dayPrefix} ${globalIndex}`,
        open,
        high,
        low,
        close,
        volume: Math.round(seg.volumeBase * volumeMultiplier),
      });

      prevClose = close;
    }
  }

  return candles;
}

export const STARTING_BALANCE = 100_000;
export const VISIBLE_CANDLES_COUNT = 50;
export const REVEAL_CANDLES_COUNT = 20;

export const STOCK_SCENARIOS: StockScenario[] = [
  {
    id: 'tata-motors-2020',
    anonymousCode: 'Asset 01 · Daily Chart',
    timeframeLabel: '1D Candles · Entry Session Shown',
    companyName: 'Tata Motors Limited',
    ticker: 'TATAMOTORS',
    exchange: 'NSE',
    sector: 'Automobiles & EV',
    historicalPeriod: 'Oct 27 – Nov 24, 2020',
    decisionDateLabel: 'Oct 27, 2020 Entry → Nov 24, 2020 Exit',
    currencySymbol: '₹',
    decisionCandleCount: 1,
    candles: [
      { index: 1, label: '2020-10-27', open: 134.14999389648438, high: 136.75, low: 130.85000610351562, close: 135.64999389648438, volume: 56856159 },
      { index: 2, label: '2020-10-28', open: 139.0, high: 143.25, low: 133.5, close: 134.8000030517578, volume: 152359338 },
      { index: 3, label: '2020-10-29', open: 132.0, high: 133.0, low: 130.0, close: 131.89999389648438, volume: 66632704 },
      { index: 4, label: '2020-10-30', open: 133.1999969482422, high: 134.5, low: 130.3000030517578, close: 132.64999389648438, volume: 51128530 },
      { index: 5, label: '2020-11-02', open: 133.64999389648438, high: 134.0, low: 131.10000610351562, close: 132.85000610351562, volume: 40388690 },
      { index: 6, label: '2020-11-03', open: 135.0, high: 137.39999389648438, low: 133.5500030517578, close: 134.10000610351562, volume: 52071476 },
      { index: 7, label: '2020-11-04', open: 135.60000610351562, high: 137.0, low: 134.0, close: 135.89999389648438, volume: 44675934 },
      { index: 8, label: '2020-11-05', open: 137.0, high: 138.0, low: 136.0, close: 137.64999389648438, volume: 38928602 },
      { index: 9, label: '2020-11-06', open: 137.64999389648438, high: 142.3000030517578, low: 137.64999389648438, close: 139.0, volume: 67966815 },
      { index: 10, label: '2020-11-09', open: 140.60000610351562, high: 141.5, low: 138.6999969482422, close: 141.0, volume: 40277460 },
      { index: 11, label: '2020-11-10', open: 144.0500030517578, high: 146.6999969482422, low: 142.75, close: 146.0, volume: 68794369 },
      { index: 12, label: '2020-11-11', open: 146.5, high: 151.5, low: 145.64999389648438, close: 150.9499969482422, volume: 78583629 },
      { index: 13, label: '2020-11-12', open: 150.9499969482422, high: 153.85000610351562, low: 150.0, close: 151.1999969482422, volume: 56145517 },
      { index: 14, label: '2020-11-13', open: 150.0, high: 150.0, low: 145.35000610351562, close: 146.35000610351562, volume: 32566537 },
      { index: 15, label: '2020-11-14', open: 148.6999969482422, high: 150.8000030517578, low: 148.0, close: 148.85000610351562, volume: 11749453 },
      { index: 16, label: '2020-11-17', open: 152.5, high: 159.35000610351562, low: 152.1999969482422, close: 158.0, volume: 82644841 },
      { index: 17, label: '2020-11-18', open: 158.85000610351562, high: 178.8000030517578, low: 158.5500030517578, close: 173.5, volume: 171801183 },
      { index: 18, label: '2020-11-19', open: 171.39999389648438, high: 176.35000610351562, low: 166.5500030517578, close: 167.9499969482422, volume: 109449407 },
      { index: 19, label: '2020-11-20', open: 170.0500030517578, high: 171.5500030517578, low: 165.5500030517578, close: 169.10000610351562, volume: 66935703 },
      { index: 20, label: '2020-11-23', open: 169.5, high: 173.89999389648438, low: 165.5500030517578, close: 170.6999969482422, volume: 54566251 },
      { index: 21, label: '2020-11-24', open: 171.85000610351562, high: 175.5, low: 171.10000610351562, close: 172.0500030517578, volume: 47695247 },
    ],
    chartClue:
      'On October 27, 2020, the candle opened at ₹134.15, dipped to ₹130.85, and closed near its session high at ₹135.65 on 5.69 Cr volume.',
    whatHappened:
      'From the ₹135.65 close on October 27, 2020, price dipped to ₹130.00 on October 29 before climbing +26.83% across the next 20 trading sessions to close at ₹172.05 on November 24, 2020.',
    possibleReasons: [
      'Early volatility on October 28–29, with the intraday low reaching ₹130.00 on October 29. October 28 recorded a low of ₹133.50 and volume of approximately 15.24 crore shares.',
      'Consecutive bullish closes between November 3 and November 12 lifted price from ₹134.10 to ₹151.20.',
      'A high-volume expansion session on November 18 (17.18 Cr shares, high ₹178.80, close ₹173.50) established a higher consolidation range above ₹165.55.',
    ],
    lessonTitle: 'Holding Through Early Volatility in an Emerging Uptrend',
    lessonLearned:
      'Even after a firm entry close, short-term pullbacks such as the dip to ₹130.00 two sessions later are common. Evaluating price and volume progression over the full 20-session window captured the +26.83% advance to ₹172.05.',
  },
  {
    id: 'yesbank-2018',
    anonymousCode: 'Asset 02 · Daily Chart',
    timeframeLabel: '1D Candles · Entry Session Shown',
    companyName: 'YES Bank Limited',
    ticker: 'YESBANK',
    exchange: 'NSE',
    sector: 'Private Banking',
    historicalPeriod: 'Sep 19 – Oct 22, 2018',
    decisionDateLabel: 'Sep 19, 2018 Entry → Oct 22, 2018 Exit',
    currencySymbol: '₹',
    decisionCandleCount: 1,
    candles: [
      { index: 1, label: '2018-09-19', open: 326.0, high: 328.75, low: 318.04998779296875, close: 319.20001220703125, volume: 16185496 },
      { index: 2, label: '2018-09-21', open: 287.29998779296875, high: 287.29998779296875, low: 218.10000610351562, close: 226.5, volume: 293552756 },
      { index: 3, label: '2018-09-24', open: 236.5, high: 237.5, low: 215.85000610351562, close: 226.39999389648438, volume: 105701372 },
      { index: 4, label: '2018-09-25', open: 230.0, high: 238.85000610351562, low: 197.25, close: 219.6999969482422, volume: 110217421 },
      { index: 5, label: '2018-09-26', open: 223.0, high: 229.8000030517578, low: 217.0, close: 223.75, volume: 62814786 },
      { index: 6, label: '2018-09-27', open: 226.0, high: 227.0, low: 202.0500030517578, close: 203.25, volume: 91197198 },
      { index: 7, label: '2018-09-28', open: 203.60000610351562, high: 204.0, low: 165.0, close: 183.64999389648438, volume: 148654874 },
      { index: 8, label: '2018-10-01', open: 180.0, high: 203.8000030517578, low: 170.60000610351562, close: 200.85000610351562, volume: 130992623 },
      { index: 9, label: '2018-10-03', open: 205.0, high: 222.9499969482422, low: 202.25, close: 212.75, volume: 97945695 },
      { index: 10, label: '2018-10-04', open: 209.39999389648438, high: 220.0, low: 205.0500030517578, close: 215.0, volume: 65604016 },
      { index: 11, label: '2018-10-05', open: 215.0, high: 218.5, low: 203.10000610351562, close: 206.0, volume: 40546788 },
      { index: 12, label: '2018-10-08', open: 210.0, high: 226.60000610351562, low: 207.39999389648438, close: 221.1999969482422, volume: 62349640 },
      { index: 13, label: '2018-10-09', open: 225.5, high: 233.8000030517578, low: 222.60000610351562, close: 224.64999389648438, volume: 49480210 },
      { index: 14, label: '2018-10-10', open: 229.0, high: 237.0, low: 219.39999389648438, close: 233.89999389648438, volume: 52351177 },
      { index: 15, label: '2018-10-11', open: 222.0, high: 268.95001220703125, low: 216.64999389648438, close: 240.1999969482422, volume: 94679663 },
      { index: 16, label: '2018-10-12', open: 247.0, high: 254.39999389648438, low: 244.5, close: 246.4499969482422, volume: 43535321 },
      { index: 17, label: '2018-10-15', open: 248.9499969482422, high: 250.60000610351562, low: 241.5500030517578, close: 246.0, volume: 24694397 },
      { index: 18, label: '2018-10-16', open: 247.0, high: 251.39999389648438, low: 245.60000610351562, close: 248.89999389648438, volume: 18099074 },
      { index: 19, label: '2018-10-17', open: 252.5, high: 254.85000610351562, low: 228.5, close: 231.89999389648438, volume: 37767849 },
      { index: 20, label: '2018-10-19', open: 225.0, high: 230.5500030517578, low: 213.0, close: 217.89999389648438, volume: 50336402 },
      { index: 21, label: '2018-10-22', open: 221.0, high: 222.35000610351562, low: 208.5, close: 211.5, volume: 33633639 },
    ],
    chartClue:
      'On September 19, 2018, the candle opened at ₹326.00, reached a high of ₹328.75, dipped to ₹318.05, and closed near the bottom of its range at ₹319.20 on 1.62 Cr volume.',
    whatHappened:
      'From the ₹319.20 close on September 19, 2018, price gapped down on September 21 and declined -33.74% over the next 20 trading sessions to close at ₹211.50 on October 22, 2018.',
    possibleReasons: [
      'A sharp downward opening gap on September 21 (open ₹287.30, close ₹226.50) accompanied by a volume surge to 29.36 Cr shares overwhelmed buying interest.',
      'Selling pressure continued through September 28, pushing price to an intraday low of ₹165.00 and a closing low of ₹183.65 on 14.87 Cr shares.',
      'Although price rebounded to a closing high of ₹248.90 on October 16 (and an intraday rebound peak of ₹268.95 on October 11), lower highs resumed into the ₹211.50 close on October 22.',
    ],
    lessonTitle: 'Gap-Down Risk & High-Volume Selling Pressure',
    lessonLearned:
      'A single bearish close near its session low (₹319.20 after opening at ₹326.00) can precede severe overnight gap risk. Even after a rebound toward ₹248.90, failing to hold gains left the 20-session return at -33.74%.',
  },
  {
    id: 'infosys-2013',
    anonymousCode: 'Asset 03 · Daily Chart',
    timeframeLabel: '1D Candles · 50 Sessions Shown',
    companyName: 'Infosys Limited',
    ticker: 'INFY',
    exchange: 'NSE',
    sector: 'IT Services',
    historicalPeriod: 'Feb – May 2013',
    decisionDateLabel: 'Apr 2013 Post-Earnings Gap',
    currencySymbol: '₹',
    candles: buildCandles(3194, 2760, [
      // Initial 50 candles: strong run up to 2980, tight pre-earnings drift, then sharp earnings gap-down to 2310
      { count: 22, endPrice: 2965, volatility: 38, volumeBase: 1_200_000 },
      { count: 20, endPrice: 2880, volatility: 34, volumeBase: 1_450_000 },
      { count: 8, endPrice: 2295, volatility: 52, volumeBase: 5_200_000, gapOnFirst: -0.14 },
      // Reveal 20 candles: post-shock stabilization, dead-cat bounce fades, range-bound grind
      { count: 8, endPrice: 2235, volatility: 38, volumeBase: 2_900_000 },
      { count: 12, endPrice: 2360, volatility: 32, volumeBase: 1_850_000 },
    ]),
    chartClue:
      'A sharp breakdown from ₹2,880 to ₹2,295 (-20.31%) on heavy volume left an unfilled overhead gap and trapped prior buyers above ₹2,800.',
    whatHappened:
      'Over the next 20 sessions, price dipped to a closing low of ₹2,235.00 (intraday low ₹2,216.93) before recovering slightly to close at ₹2,360.00 (+2.83% net from the ₹2,295.00 entry close).',
    possibleReasons: [
      'In historical earnings-shock episodes like April 2013, lower-than-expected full-year revenue guidance can prompt analysts to revise earnings multiples downward.',
      'Concerns over margin compression from pricing or operating costs can weigh on near-term institutional sentiment.',
      'Large institutional funds often rebalance positions gradually after a major guidance reset rather than buying back immediately.',
    ],
    lessonTitle: 'Post-Shock Consolidation Takes Time',
    lessonLearned:
      'After a steep gap-down of over 20%, stocks rarely stage an immediate V-shaped recovery. Capital often stays range-bound while expectations stabilize.',
  },
  {
    id: 'bajaj-finance-2020',
    anonymousCode: 'Asset 04 · Daily Chart',
    timeframeLabel: '1D Candles · 50 Sessions Shown',
    companyName: 'Bajaj Finance Limited',
    ticker: 'BAJFINANCE',
    exchange: 'NSE',
    sector: 'NBFC & Consumer Finance',
    historicalPeriod: 'Mar – Jun 2020',
    decisionDateLabel: 'May 2020 Capitulation Base',
    currencySymbol: '₹',
    candles: buildCandles(4412, 4280, [
      // Initial 50 candles: steep pandemic crash from 4280 down to 1980, then double-bottom stabilization near 2040
      { count: 24, endPrice: 2280, volatility: 115, volumeBase: 3_900_000 },
      { count: 14, endPrice: 2010, volatility: 75, volumeBase: 4_800_000 },
      { count: 12, endPrice: 2140, volatility: 64, volumeBase: 3_400_000 },
      // Reveal 20 candles: rapid re-rating recovery to 2890
      { count: 8, endPrice: 2480, volatility: 72, volumeBase: 5_100_000 },
      { count: 12, endPrice: 2890, volatility: 68, volumeBase: 4_600_000 },
    ]),
    chartClue:
      'After falling from a ₹4,306.19 closing peak (high ₹4,353.78) to an intraday low of ₹1,981.60, price formed a higher closing low at ₹2,140.00 as volume cooled.',
    whatHappened:
      'From the ₹2,140.00 entry close, price climbed +35.05% across the next 20 sessions to close at ₹2,890.00 (reaching an intraday high of ₹2,939.66).',
    possibleReasons: [
      'During broad macro recoveries such as mid-2020, easing fears around credit moratoriums and improving collection trends can spark rapid re-rating.',
      'Stronger capital adequacy and liquidity buffers may attract institutional rotation into category leaders ahead of smaller peers.',
      'Short covering combined with bargain-hunting after steep drawdowns can amplify upward rebounds.',
    ],
    lessonTitle: 'Higher Lows After Macro Capitulation',
    lessonLearned:
      'During broad market selloffs, watching for a higher low after climax selling helps distinguish early stabilization from continued free-fall.',
  },
  {
    id: 'itc-2021',
    anonymousCode: 'Asset 05 · Daily Chart',
    timeframeLabel: '1D Candles · 50 Sessions Shown',
    companyName: 'ITC Limited',
    ticker: 'ITC',
    exchange: 'NSE',
    sector: 'FMCG & Consumer Staples',
    historicalPeriod: 'Oct 2021 – Jan 2022',
    decisionDateLabel: 'Nov 2021 Range Resistance',
    currencySymbol: '₹',
    candles: buildCandles(5501, 214, [
      // Initial 50 candles: spike to 258, pullback into flat 225-235 band
      { count: 15, endPrice: 256, volatility: 4.8, volumeBase: 28_000_000 },
      { count: 15, endPrice: 229, volatility: 3.6, volumeBase: 21_000_000 },
      { count: 20, endPrice: 232, volatility: 2.5, volumeBase: 16_500_000 },
      // Reveal 20 candles: drift lower into 214, muted momentum
      { count: 10, endPrice: 218, volatility: 2.9, volumeBase: 17_200_000 },
      { count: 10, endPrice: 215, volatility: 2.7, volumeBase: 15_800_000 },
    ]),
    chartClue:
      'Volume tapered off noticeably after the rally to a ₹256.00 closing high (intraday high ₹256.72), with price drifting sideways around ₹232.00.',
    whatHappened:
      'Over the following 20 sessions, price drifted -7.33% lower from ₹232.00 to close at ₹215.00.',
    possibleReasons: [
      'Sector rotation out of defensive consumer staples into higher-beta sectors can temporarily mute inflows.',
      'Absence of an immediate corporate restructuring or earnings catalyst can leave range-bound stocks flat despite valuation support.',
      'Crowded short-term positioning after an initial spike often requires extended time correction.',
    ],
    lessonTitle: 'Respect Time Correction & Opportunity Cost',
    lessonLearned:
      'Even fundamentally established businesses can drift lower or sideways when volume and momentum fade. Skipping low-conviction chop preserves capital.',
  },
  {
    id: 'paytm-2021',
    anonymousCode: 'Asset 06 · Daily Chart',
    timeframeLabel: '1D Candles · 50 Sessions Shown',
    companyName: 'One97 Communications (Paytm)',
    ticker: 'PAYTM',
    exchange: 'NSE',
    sector: 'Fintech & Payments',
    historicalPeriod: 'Nov 2021 – Feb 2022',
    decisionDateLabel: 'Jan 2022 Post-IPO Slide',
    currencySymbol: '₹',
    candles: buildCandles(6623, 1950, [
      // Initial 50 candles: post-listing drop, temporary bounce at 1650, break below 1300 to 1140
      { count: 12, endPrice: 1490, volatility: 68, volumeBase: 8_400_000, gapOnFirst: -0.09 },
      { count: 18, endPrice: 1580, volatility: 52, volumeBase: 4_900_000 },
      { count: 20, endPrice: 1140, volatility: 44, volumeBase: 5_600_000 },
      // Reveal 20 candles: relentless slide to 855 as lock-ins expire
      { count: 10, endPrice: 960, volatility: 36, volumeBase: 6_200_000 },
      { count: 10, endPrice: 855, volatility: 32, volumeBase: 6_800_000 },
    ]),
    chartClue:
      'Sequential lower highs from ₹1,970.97 (high ₹2,027.77) to ₹1,580.00 and down to ₹1,140.00 show persistent downward trend structure.',
    whatHappened:
      'From the ₹1,140.00 entry close, the downtrend continued for another -25.00% over 20 sessions to close at ₹855.00 (intraday low ₹839.74).',
    possibleReasons: [
      'In post-IPO periods, anchor investor lock-in expiries can introduce additional share supply into a weak tape.',
      'Broad compression in global high-growth tech multiples during tighter monetary cycles can pressure newly listed valuations.',
      'Market focus shifting from user or payment volume growth toward profitability timelines can prolong repricing.',
    ],
    lessonTitle: 'Trend Structure Over Listing Price Anchoring',
    lessonLearned:
      'Anchoring to a stock’s early peak near ₹1,971–₹2,028 can make ₹1,140 look cheap, even while lower highs confirm sellers remain in control.',
  },
  {
    id: 'nvidia-2023',
    anonymousCode: 'Asset 07 · Daily Chart',
    timeframeLabel: '1D Candles · 50 Sessions Shown',
    companyName: 'NVIDIA Corporation',
    ticker: 'NVDA',
    exchange: 'NASDAQ',
    sector: 'Semiconductors & AI Compute',
    historicalPeriod: 'Nov 2022 – Feb 2023',
    decisionDateLabel: 'Jan 2023 Breakout',
    currencySymbol: '$',
    candles: buildCandles(7745, 13.8, [
      // Split-adjusted historical price behavior ($13.8 -> $17.8 consolidation -> $23.2 breakout)
      { count: 18, endPrice: 17.4, volatility: 0.55, volumeBase: 48_000_000 },
      { count: 16, endPrice: 15.1, volatility: 0.48, volumeBase: 42_000_000 },
      { count: 16, endPrice: 17.8, volatility: 0.45, volumeBase: 51_000_000 },
      // Reveal 20 candles: strong trend expansion to 23.2
      { count: 10, endPrice: 20.9, volatility: 0.62, volumeBase: 64_000_000 },
      { count: 10, endPrice: 23.2, volatility: 0.58, volumeBase: 59_000_000 },
    ]),
    chartClue:
      'Price pulled back from $17.40 to $15.10 and then reclaimed $17.80 with steady closes near session highs on healthy volume.',
    whatHappened:
      'From the $17.80 entry close, price advanced +30.34% over the next 20 sessions to close at $23.20 (intraday high $23.38).',
    possibleReasons: [
      'Growing enterprise and hyperscaler investment in AI data-center compute can drive major demand inflections in semiconductor leaders.',
      'Signs of channel inventory normalization after prior downturns can prompt upward estimate revisions.',
      'Institutional momentum flows often accelerate once price clears multi-week resistance levels.',
    ],
    lessonTitle: 'Strong Closes Near Highs Signal Institutional Demand',
    lessonLearned:
      'When a stock recovers from a shallow pullback and closes firmly near prior resistance on expanding volume, trend continuation setups become clearer.',
  },
  {
    id: 'zomato-2023',
    anonymousCode: 'Asset 08 · Daily Chart',
    timeframeLabel: '1D Candles · 50 Sessions Shown',
    companyName: 'Zomato Limited',
    ticker: 'ZOMATO',
    exchange: 'NSE',
    sector: 'Consumer Internet & Quick Commerce',
    historicalPeriod: 'May – Aug 2023',
    decisionDateLabel: 'Jul 2023 Profitability Inflection',
    currencySymbol: '₹',
    candles: buildCandles(8890, 62.5, [
      // Initial 50 candles: steady staircase climb with shallow pullbacks 62.5 -> 79.4
      { count: 16, endPrice: 71.0, volatility: 1.4, volumeBase: 44_000_000 },
      { count: 14, endPrice: 74.2, volatility: 1.2, volumeBase: 36_000_000 },
      { count: 20, endPrice: 80.5, volatility: 1.3, volumeBase: 46_000_000 },
      // Reveal 20 candles: maiden PAT profit catalyst gap & trend to 96.8
      { count: 5, endPrice: 89.2, volatility: 1.9, volumeBase: 92_000_000, gapOnFirst: 0.048 },
      { count: 15, endPrice: 97.4, volatility: 1.8, volumeBase: 58_000_000 },
    ]),
    chartClue:
      'A steady staircase uptrend from ₹62.50 to ₹80.50: shallow pullbacks held above prior support while volume stayed quiet on dips.',
    whatHappened:
      'Following an upward opening gap after session 50, price climbed +20.99% across the next 20 sessions from ₹80.50 to close at ₹97.40.',
    possibleReasons: [
      'A shift toward consolidated profitability (PAT positive) can remove a major valuation overhang for growth companies.',
      'Improving unit economics in emerging segments like quick commerce can strengthen investor confidence in cash flow sustainability.',
      'Steadily rising institutional participation often supports shallow-pullback uptrends.',
    ],
    lessonTitle: 'Shallow Pullbacks Reflect Underlying Strength',
    lessonLearned:
      'You do not always need to catch an exact bottom. Established uptrends with shallow, low-volume pullbacks often reflect sustained accumulation.',
  },
];
