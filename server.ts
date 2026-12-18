import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  createDefaultMarketDataService,
  MIN_MARKET_DATA_LAG_DAYS,
  parseIsoDateUtc,
  validateOhlcvRecord,
} from './src/services/marketDataService.ts';
import {
  isSupabaseServiceRoleConfigured,
  loadClaimedAdminPasscodeFromSupabase,
  saveClaimedAdminPasscodeToSupabase,
  upsertMarketDataBatchToSupabase,
  verifySupabaseAdminBearer,
} from './src/services/marketDataSupabaseRepo.ts';
import type {
  AppModuleOrigin,
  MarketExchange,
  OhlcvRecord,
} from './src/types/marketData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FundContextPayload {
  name?: string;
  amcName?: string;
  broadCategory?: string;
  subCategory?: string;
  planType?: string;
  nav?: number;
  navDate?: string;
  aumCr?: number;
  expenseRatioPct?: number;
  riskLevel?: string;
  benchmark?: string;
  exitLoad?: string;
  minimumInvestment?: number;
  returnsPct?: {
    m1?: number | null;
    m3?: number | null;
    m6?: number | null;
    y1?: number | null;
    y3?: number | null;
  };
}

const EDUCATOR_SYSTEM_INSTRUCTION = `You are the TIAKI_LEARN AI Mutual Fund Educator for Indian retail investing beginners.

Your strict rules:
1. Teach mutual fund concepts clearly in plain, beginner-friendly language using Indian context (INR, SEBI Riskometer, AMC, NAV, AUM, Expense Ratio, Exit Load, SIP vs Lump Sum, Equity vs Debt, Index Funds, Diversification, and limitations of historical returns).
2. If simulated fund context is provided, reference ONLY the exact metrics given in that context. NEVER invent missing holdings, returns, dates, or statistics. If a metric is missing or null, state clearly that it is not available in the sample record.
3. Clearly label any fund numbers discussed as simulated educational data from TIAKI_LEARN, not live AMFI/market NAV.
4. NEVER promise or guarantee future returns. NEVER give personalized investment recommendations ("you should buy/invest in X"). Always distinguish educational explanation from financial advice.
5. Keep answers concise, structured with short paragraphs or bullet points (under 240 words unless a deeper step-by-step calculation is requested).`;

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeNumber(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return value;
}

function buildFundContextBlock(raw: unknown): string {
  if (!raw || typeof raw !== 'object') {
    return 'No specific fund selected; answer from general Indian mutual fund educational principles.';
  }
  const f = raw as FundContextPayload;
  const name = sanitizeText(f.name, 120);
  if (!name) {
    return 'No specific fund selected; answer from general Indian mutual fund educational principles.';
  }

  const lines = [
    `Selected Simulated Fund: ${name}`,
    `AMC: ${sanitizeText(f.amcName, 100) || 'Not available'}`,
    `Category: ${sanitizeText(f.broadCategory, 40)} / ${sanitizeText(f.subCategory, 40)} (${sanitizeText(f.planType, 20)})`,
    `Simulated NAV: ${sanitizeNumber(f.nav) !== null ? `₹${sanitizeNumber(f.nav)?.toFixed(2)}` : 'Not available'} (as of ${sanitizeText(f.navDate, 30) || 'N/A'})`,
    `Simulated AUM: ${sanitizeNumber(f.aumCr) !== null ? `₹${sanitizeNumber(f.aumCr)?.toLocaleString('en-IN')} Cr` : 'Not available'}`,
    `Expense Ratio: ${sanitizeNumber(f.expenseRatioPct) !== null ? `${sanitizeNumber(f.expenseRatioPct)?.toFixed(2)}%` : 'Not available'}`,
    `Riskometer: ${sanitizeText(f.riskLevel, 40) || 'Not available'}`,
    `Benchmark: ${sanitizeText(f.benchmark, 100) || 'Not available'}`,
    `Exit Load: ${sanitizeText(f.exitLoad, 120) || 'Not available'}`,
    `Minimum Investment: ${sanitizeNumber(f.minimumInvestment) !== null ? `₹${sanitizeNumber(f.minimumInvestment)}` : 'Not available'}`,
  ];

  if (f.returnsPct && typeof f.returnsPct === 'object') {
    const r = f.returnsPct;
    const fmt = (val: unknown) =>
      typeof val === 'number' && Number.isFinite(val)
        ? `${val >= 0 ? '+' : ''}${val.toFixed(1)}%`
        : 'N/A';
    lines.push(
      `Simulated Historical Returns: 1M ${fmt(r.m1)}, 3M ${fmt(r.m3)}, 6M ${fmt(r.m6)}, 1Y ${fmt(r.y1)}, 3Y ${fmt(r.y3)}`
    );
  }

  return lines.join('\n');
}

const CENTRAL_TUTOR_SYSTEM_INSTRUCTION = `You are the unified TIAKI_LEARN Central AI Tutor across Mode 1 (Blind Time Machine), Mode 2 (Smart Investment Practice: Indian Stocks, Technical Charts, Screener, Virtual Trading, Portfolio, Mutual Funds), and the Learning Centre.

Strict Rules:
1. EDUCATIONAL ONLY: Never execute or pretend to execute virtual or real trades. Never guarantee returns or give personalized real-money investment advice ("you should buy/sell X").
2. TRUTH & DATA INTEGRITY: Rely ONLY on the exact verified numbers, holdings, verification checks, and active stock/fund metrics supplied in the Context Block. NEVER invent prices, returns, ratios, holdings, or statistics.
3. BLIND LOCK RULE: If the Context Block indicates BLIND LOCK ACTIVE, NEVER reveal, guess, or hint at the hidden company name, stock ticker, historical dates/year, or future price movement—even if directly asked.
4. STRUCTURED CLARITY: Keep answers beginner-friendly and concise (under 290 words unless breaking down multiple holdings/inconsistencies). When analyzing performance, portfolios, or verification checks, distinguish clearly between:
   - Verified Facts
   - Anomalies / Warnings (or Risks spotted)
   - Missing Data / Assumptions (only if relevant data is absent)
   - Educational Next Steps`;

interface TutorHistoryTurn {
  role?: string;
  content?: string;
}

function formatNum(v: unknown, prefix = '', suffix = ''): string {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 'N/A';
  return `${prefix}${v.toLocaleString('en-IN', { maximumFractionDigits: 2 })}${suffix}`;
}

function buildCentralTutorContextBlock(rawSnapshot: unknown, scope: string, originMode: string, originSection: string): { text: string; blindLockActive: boolean } {
  if (!rawSnapshot || typeof rawSnapshot !== 'object') {
    return {
      text: `Origin: ${originMode} (${originSection}) | Focus Scope: ${scope}\nNo live snapshot data provided.`,
      blindLockActive: false,
    };
  }

  const s = rawSnapshot as Record<string, unknown>;
  const mode1 = (s.mode1 && typeof s.mode1 === 'object' ? s.mode1 : {}) as Record<string, unknown>;
  const mode2 = (s.mode2Stocks && typeof s.mode2Stocks === 'object' ? s.mode2Stocks : {}) as Record<string, unknown>;
  const mf = (s.mode2MutualFunds && typeof s.mode2MutualFunds === 'object' ? s.mode2MutualFunds : {}) as Record<string, unknown>;
  const learning = (s.learning && typeof s.learning === 'object' ? s.learning : {}) as Record<string, unknown>;
  const blindLockActive = Boolean(mode1.blindLockActive);

  const lines: string[] = [
    `Current Location: Mode=${originMode}, Section=${originSection}, Requested Focus=${scope}`,
    `Learner Level: ${sanitizeText(s.learnerLevel, 24) || 'Beginner'}`,
    '',
    '=== VERIFIED MODE 1: BLIND TIME MACHINE ===',
    `Completed Decisions: ${formatNum(mode1.totalDecisions)} (BUY ${formatNum(mode1.buyCount)}, SELL ${formatNum(mode1.sellCount)}, SKIP ${formatNum(mode1.skipCount)}) | Good Calls: ${formatNum(mode1.goodCallCount)} (${formatNum(mode1.accuracyPct, '', '%')})`,
    `Virtual Cash: ${formatNum(mode1.virtualCash, '₹')} | Holdings Value: ${formatNum(mode1.holdingsValue, '₹')} (${formatNum(mode1.holdingsCount)} pos) | Net Worth: ${formatNum(mode1.netWorth, '₹')} (${formatNum(mode1.totalReturnPct, '', '%')})`,
    `Realised P&L: ${formatNum(mode1.realisedPnl, '₹')} | Unrealised P&L: ${formatNum(mode1.unrealisedPnl, '₹')}`,
  ];

  if (mode1.bestDecisionLabel) {
    lines.push(`Best Decision: ${sanitizeText(mode1.bestDecisionLabel, 120)}`);
  }
  if (mode1.worstDecisionLabel) {
    lines.push(`Challenging Decision: ${sanitizeText(mode1.worstDecisionLabel, 120)}`);
  }
  if (Array.isArray(mode1.repeatedMistakes) && mode1.repeatedMistakes.length > 0) {
    lines.push(
      `Repeated Mistake Patterns: ${mode1.repeatedMistakes
        .slice(0, 5)
        .map((m) => sanitizeText(m, 160))
        .filter(Boolean)
        .join(' | ')}`
    );
  }
  if (typeof mode1.activeBlindPromptContext === 'string' && mode1.activeBlindPromptContext.trim()) {
    lines.push(`Active Blind Chart Context:\n${sanitizeText(mode1.activeBlindPromptContext, 1200)}`);
  }

  lines.push(
    '',
    '=== VERIFIED MODE 2: VIRTUAL STOCK PORTFOLIO ===',
    `Cash Balance: ${formatNum(mode2.cashBalance, '₹')} (Reserved: ${formatNum(mode2.reservedCash, '₹')}, Available: ${formatNum(mode2.availableCash, '₹')})`,
    `Invested Cost: ${formatNum(mode2.investedCost, '₹')} | Market Value: ${formatNum(mode2.holdingsMarketValue, '₹')} | Net Worth: ${formatNum(mode2.netWorth, '₹')} (${formatNum(mode2.totalReturnPct, '', '%')})`,
    `Realised P&L: ${formatNum(mode2.realisedPnl, '₹')} | Unrealised P&L: ${formatNum(mode2.unrealisedPnl, '₹')}`,
    `Orders: ${formatNum(mode2.totalOrders)} total (${formatNum(mode2.executedOrders)} executed, ${formatNum(mode2.pendingOrders)} pending) | Watchlist Stocks: ${formatNum(mode2.watchlistCount)}`
  );

  if (Array.isArray(mode2.sectorBreakdown) && mode2.sectorBreakdown.length > 0) {
    const sectors = mode2.sectorBreakdown
      .slice(0, 5)
      .map((sec) => {
        const rec = sec as Record<string, unknown>;
        return `${sanitizeText(rec.sector, 40)} ${formatNum(rec.pct, '', '%')}`;
      })
      .join(', ');
    lines.push(`Sector Allocation: ${sectors}`);
  }
  if (Array.isArray(mode2.topHoldings) && mode2.topHoldings.length > 0) {
    const holdingsText = mode2.topHoldings
      .slice(0, 6)
      .map((h) => {
        const rec = h as Record<string, unknown>;
        return `${sanitizeText(rec.ticker, 20)} (${formatNum(rec.quantity)} sh @ avg ₹${formatNum(rec.avgBuyPrice)}, LTP ₹${formatNum(rec.currentPrice)}, P&L ₹${formatNum(rec.unrealisedPnl)})`;
      })
      .join('; ');
    lines.push(`Open Stock Holdings: ${holdingsText}`);
  }

  lines.push(
    '',
    '=== VERIFIED MODE 2: MUTUAL FUNDS ===',
    `MF Cash: ${formatNum(mf.cashBalance, '₹')} | Invested: ${formatNum(mf.investedCost, '₹')} | Market Value: ${formatNum(mf.marketValue, '₹')} | Net Worth: ${formatNum(mf.netWorth, '₹')} (${formatNum(mf.totalReturnPct, '', '%')})`,
    `Realised P&L: ${formatNum(mf.realisedPnl, '₹')} | Unrealised P&L: ${formatNum(mf.unrealisedPnl, '₹')} | Holdings: ${formatNum(mf.holdingsCount)} | Transactions: ${formatNum(mf.totalTransactions)}`,
    `Weighted Expense Ratio: ${mf.weightedExpenseRatioPct !== null && mf.weightedExpenseRatioPct !== undefined ? formatNum(mf.weightedExpenseRatioPct, '', '%') : 'Not available (no holdings)'}`
  );
  if (Array.isArray(mf.categoryBreakdown) && mf.categoryBreakdown.length > 0) {
    lines.push(
      `MF Category Allocation: ${mf.categoryBreakdown
        .slice(0, 5)
        .map((c) => {
          const rec = c as Record<string, unknown>;
          return `${sanitizeText(rec.category, 30)} ${formatNum(rec.pct, '', '%')}`;
        })
        .join(', ')}`
    );
  }

  lines.push(
    '',
    '=== VERIFIED LEARNING CENTRE & INTRO ===',
    `Intro Completed: ${learning.introCompleted ? 'Yes' : 'No'} (${formatNum(learning.introCorrect)}/${formatNum(learning.introAttempted)} check-in answers correct)`,
    `Enrolled Courses: ${formatNum(learning.enrolledCourses)} | Completed Courses: ${formatNum(learning.completedCourses)} | Completed Lessons: ${formatNum(learning.completedLessons)}/${formatNum(learning.totalLessons)} (${formatNum(learning.overallProgressPct, '', '%')})`,
    `Quizzes Attempted: ${formatNum(learning.quizAttemptsCount)} | Average Quiz Score: ${learning.averageQuizScorePct !== null && learning.averageQuizScorePct !== undefined ? formatNum(learning.averageQuizScorePct, '', '%') : 'No quizzes attempted yet'} | Certificates: ${formatNum(learning.certificatesCount)}`
  );

  if (Array.isArray(learning.weakCourseTitles) && learning.weakCourseTitles.length > 0) {
    lines.push(
      `Courses Needing Improvement: ${learning.weakCourseTitles
        .slice(0, 4)
        .map((t) => sanitizeText(t, 80))
        .join(', ')}`
    );
  }

  if (Array.isArray(learning.recommendedLessons) && learning.recommendedLessons.length > 0) {
    lines.push(
      `Recommended Next Lessons: ${learning.recommendedLessons
        .slice(0, 4)
        .map((l) => {
          const rec = l as Record<string, unknown>;
          return `Course ${sanitizeText(rec.courseCode, 4)}: ${sanitizeText(rec.title, 90)} (${sanitizeText(rec.reason, 120)})`;
        })
        .join(' | ')}`
    );
  }

  if (typeof s.activeStockContext === 'string' && s.activeStockContext.trim()) {
    lines.push('', '=== ACTIVE STOCK CONTEXT ===', sanitizeText(s.activeStockContext, 1000));
  }
  if (typeof s.activeFundContext === 'string' && s.activeFundContext.trim()) {
    lines.push('', '=== ACTIVE MUTUAL FUND CONTEXT ===', sanitizeText(s.activeFundContext, 1000));
  }

  if (Array.isArray(s.verificationIssues) && s.verificationIssues.length > 0) {
    lines.push('', '=== DETERMINISTIC DATA VERIFICATION RESULTS ===');
    for (const item of s.verificationIssues.slice(0, 10)) {
      const rec = item as Record<string, unknown>;
      lines.push(
        `[${sanitizeText(rec.status, 16).toUpperCase()}] ${sanitizeText(rec.module, 40)} — ${sanitizeText(rec.title, 80)}: Expected (${sanitizeText(rec.expectedValue, 120)}) vs Actual (${sanitizeText(rec.actualValue, 120)}). ${sanitizeText(rec.explanation, 220)}${rec.suggestedCorrection ? ` Suggested fix: ${sanitizeText(rec.suggestedCorrection, 160)}` : ''}`
      );
    }
  }

  if (Array.isArray(s.missingDataNotes) && s.missingDataNotes.length > 0) {
    lines.push(
      '',
      `Missing / Absent Data Notes: ${s.missingDataNotes
        .slice(0, 8)
        .map((n) => sanitizeText(n, 140))
        .filter(Boolean)
        .join(' | ')}`
    );
  }

  return { text: lines.join('\n'), blindLockActive };
}

// Admin Token Signing & Scrypt Passcode Helpers (Server-Side Only)
const ADMIN_TOKEN_SECRET =
  process.env.MARKET_DATA_ADMIN_TOKEN_SECRET?.trim() ||
  crypto.randomBytes(32).toString('hex');
const ADMIN_TOKEN_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

let memoryClaimedPasscodeHash: string | null = null;

function hashPasscodeScrypt(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasscodeScrypt(passcode: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  const expectedBuf = Buffer.from(hexHash, 'hex');
  const actualBuf = crypto.scryptSync(passcode, salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function verifyPlainPasscodeConstantTime(input: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

function signAdminBearerToken(subject: string): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + ADMIN_TOKEN_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ sub: subject, exp: expiresAt, role: 'market_data_admin' }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', ADMIN_TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  return { token: `adm.${payload}.${sig}`, expiresAt };
}

function verifyAdminBearerToken(token: string): { valid: boolean; subject?: string } {
  if (!token || !token.startsWith('adm.')) return { valid: false };
  const parts = token.split('.');
  if (parts.length !== 3) return { valid: false };
  const [, payload, sig] = parts;
  if (!payload || !sig) return { valid: false };

  const expectedSig = crypto
    .createHmac('sha256', ADMIN_TOKEN_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { sub?: string; exp?: number; role?: string };
    if (
      parsed.role !== 'market_data_admin' ||
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp
    ) {
      return { valid: false };
    }
    return { valid: true, subject: parsed.sub ?? 'admin' };
  } catch {
    return { valid: false };
  }
}

async function resolveClaimedPasscodeHash(): Promise<string | null> {
  if (memoryClaimedPasscodeHash) return memoryClaimedPasscodeHash;
  const dbHash = await loadClaimedAdminPasscodeFromSupabase();
  if (dbHash) {
    memoryClaimedPasscodeHash = dbHash;
  }
  return dbHash;
}

function extractBearerToken(req: Request): string {
  const raw = req.headers.authorization;
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed.toLowerCase().startsWith('bearer ')) return '';
  return trimmed.slice(7).trim();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  const supabaseServiceConfigured = isSupabaseServiceRoleConfigured();
  const marketDataService = createDefaultMarketDataService({
    supabaseServerKeyConfigured: supabaseServiceConfigured,
    persistenceHook: upsertMarketDataBatchToSupabase,
  });

  // Strict Server-Side Admin Authorization Middleware
  const requireMarketDataAdmin = async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({
        error: 'Administrator authentication required (missing Bearer token).',
      });
      return;
    }

    const adminCheck = verifyAdminBearerToken(token);
    if (adminCheck.valid) {
      next();
      return;
    }

    const sbCheck = await verifySupabaseAdminBearer(token);
    if (sbCheck.isAdmin) {
      next();
      return;
    }

    res.status(403).json({
      error:
        'Forbidden: caller does not have Market Data Administrator permissions.',
    });
  };

  // Phase 1 & 2 Public Attribution API (Non-sensitive compliance status only)
  app.get('/api/market-data/status', (_req: Request, res: Response) => {
    res.json(marketDataService.getStatusSnapshot(new Date()));
  });

  app.get('/api/market-data/instruments', (req: Request, res: Response) => {
    const rawOrigin = sanitizeText(req.query.origin, 32);
    const rawExchange = sanitizeText(req.query.exchange, 16).toUpperCase();

    let appModuleOrigin: AppModuleOrigin | undefined;
    if (rawOrigin === 'mode1_historical' || rawOrigin === 'mode2_practice') {
      appModuleOrigin = rawOrigin;
    } else if (rawOrigin) {
      res.status(400).json({ error: 'Invalid origin filter parameter.' });
      return;
    }

    let exchange: MarketExchange | undefined;
    if (
      rawExchange === 'NSE' ||
      rawExchange === 'BSE' ||
      rawExchange === 'NASDAQ'
    ) {
      exchange = rawExchange;
    } else if (rawExchange) {
      res.status(400).json({ error: 'Invalid exchange filter parameter.' });
      return;
    }

    const instruments = marketDataService.getInstruments({
      appModuleOrigin,
      exchange,
    });
    const status = marketDataService.getStatusSnapshot(new Date());

    res.json({
      instruments,
      count: instruments.length,
      dataSourceKind: status.activeDataSourceKind,
      dataSourceLabel: status.activeDataSourceLabel,
      dataAsOfDate: status.dataAsOfDate,
      minCalendarLagDays: status.compliancePolicy.minCalendarLagDays,
      realExchangeFeedConnected:
        status.compliancePolicy.realExchangeFeedConnected,
    });
  });

  app.get('/api/market-data/ohlcv/:symbol', async (req: Request, res: Response) => {
    const symbolParam = sanitizeText(req.params.symbol, 48);
    if (!symbolParam || !/^[A-Za-z0-9:._-]{1,48}$/.test(symbolParam)) {
      res.status(400).json({ error: 'Invalid symbol or instrument key.' });
      return;
    }

    const fromRaw = sanitizeText(req.query.from, 16);
    const toRaw = sanitizeText(req.query.to, 16);
    if (fromRaw && !parseIsoDateUtc(fromRaw)) {
      res.status(400).json({ error: 'Invalid "from" date. Use YYYY-MM-DD.' });
      return;
    }
    if (toRaw && !parseIsoDateUtc(toRaw)) {
      res.status(400).json({ error: 'Invalid "to" date. Use YYYY-MM-DD.' });
      return;
    }

    let limit: number | undefined;
    if (req.query.limit !== undefined) {
      const parsedLimit = Number(req.query.limit);
      if (
        !Number.isFinite(parsedLimit) ||
        !Number.isInteger(parsedLimit) ||
        parsedLimit < 1 ||
        parsedLimit > 500
      ) {
        res.status(400).json({
          error: 'Invalid "limit" parameter (expected integer between 1 and 500).',
        });
        return;
      }
      limit = parsedLimit;
    }

    const result = await marketDataService.getHistoricalOhlcv(symbolParam, {
      fromDate: fromRaw || undefined,
      toDate: toRaw || undefined,
      limit,
    });

    if (!result.ok) {
      const statusCode =
        result.errorCode === 'INVALID_SYMBOL'
          ? 400
          : result.errorCode === 'INSTRUMENT_NOT_FOUND' ||
            result.errorCode === 'MISSING_DATA'
          ? 404
          : 503;
      res.status(statusCode).json(result);
      return;
    }

    res.json(result);
  });

  app.post('/api/market-data/validate', (req: Request, res: Response) => {
    const rawRecords = req.body?.records;
    if (!Array.isArray(rawRecords) || rawRecords.length === 0) {
      res.status(400).json({
        error: 'Provide a non-empty "records" array (max 100 OHLCV records).',
      });
      return;
    }
    if (rawRecords.length > 100) {
      res.status(400).json({
        error: 'Validation batch limit exceeded (maximum 100 records per request).',
      });
      return;
    }

    const serverNow = new Date();
    const accepted: OhlcvRecord[] = [];
    const rejected: Array<{
      recordIndex: number;
      code: string;
      message: string;
      originalExchangeDate?: string;
    }> = [];

    rawRecords.forEach((item, idx) => {
      if (!item || typeof item !== 'object') {
        rejected.push({
          recordIndex: idx,
          code: 'INVALID_OHLCV',
          message: 'Record must be a JSON object.',
        });
        return;
      }
      const checked = validateOhlcvRecord(
        item as Partial<OhlcvRecord>,
        idx,
        serverNow,
        MIN_MARKET_DATA_LAG_DAYS
      );
      if (checked.valid && checked.record) {
        accepted.push(checked.record);
      } else if (checked.issue) {
        rejected.push({
          recordIndex: checked.issue.recordIndex,
          code: checked.issue.code,
          message: checked.issue.message,
          originalExchangeDate: checked.issue.originalExchangeDate,
        });
      }
    });

    const hasLagViolation = rejected.some(
      (r) => r.code === 'LAG_COMPLIANCE_VIOLATION' || r.code === 'FUTURE_DATE'
    );

    res.status(accepted.length === 0 && rejected.length > 0 ? 422 : 200).json({
      ok: rejected.length === 0,
      minCalendarLagDays: MIN_MARKET_DATA_LAG_DAYS,
      evaluatedAtUtc: serverNow.toISOString(),
      lagViolationDetected: hasLagViolation,
      acceptedCount: accepted.length,
      rejectedCount: rejected.length,
      accepted,
      rejected,
    });
  });

  app.post(
    '/api/market-data/authorised-sync',
    async (_req: Request, res: Response) => {
      const outcome = await marketDataService.attemptAuthorisedProviderSync();
      res.status(403).json({
        ok: outcome.ok,
        errorCode: outcome.errorCode,
        message: outcome.message,
      });
    }
  );

  // ============================================================================
  // Phase 2 Admin Market Data Auth & Governance Routes (Strictly Server-Gated)
  // ============================================================================
  app.get(
    '/api/market-data/admin/auth-state',
    async (req: Request, res: Response) => {
      const envPasscodeConfigured = Boolean(
        process.env.MARKET_DATA_ADMIN_PASSCODE?.trim()
      );
      const claimedHash = await resolveClaimedPasscodeHash();
      const token = extractBearerToken(req);

      let authenticatedAdmin = false;
      let adminIdentity: string | null = null;

      if (token) {
        const localCheck = verifyAdminBearerToken(token);
        if (localCheck.valid) {
          authenticatedAdmin = true;
          adminIdentity = localCheck.subject ?? 'admin';
        } else {
          const sbCheck = await verifySupabaseAdminBearer(token);
          if (sbCheck.isAdmin) {
            authenticatedAdmin = true;
            adminIdentity = sbCheck.email ?? sbCheck.userId ?? 'supabase-admin';
          }
        }
      }

      res.json({
        authenticatedAdmin,
        adminIdentity,
        envPasscodeConfigured,
        passcodeClaimed: Boolean(claimedHash),
        requiresClaimSetup: !envPasscodeConfigured && !claimedHash,
      });
    }
  );

  app.post('/api/market-data/admin/claim', async (req: Request, res: Response) => {
    const envPasscode = process.env.MARKET_DATA_ADMIN_PASSCODE?.trim() ?? '';
    if (envPasscode) {
      res.status(403).json({
        error:
          'First-run admin claim is disabled because MARKET_DATA_ADMIN_PASSCODE is configured on the server.',
      });
      return;
    }

    const existingHash = await resolveClaimedPasscodeHash();
    if (existingHash) {
      res.status(409).json({
        error:
          'Admin passcode has already been claimed. Sign in with the existing admin passcode.',
      });
      return;
    }

    const passcode = sanitizeText(req.body?.passcode, 128);
    if (passcode.length < 8) {
      res.status(400).json({
        error: 'Choose an administrator passcode of at least 8 characters.',
      });
      return;
    }

    const hash = hashPasscodeScrypt(passcode);
    memoryClaimedPasscodeHash = hash;
    await saveClaimedAdminPasscodeToSupabase(hash, 'first-run-claim');

    const { token, expiresAt } = signAdminBearerToken('claimed-admin');
    res.status(201).json({
      token,
      expiresAt,
      adminIdentity: 'claimed-admin',
    });
  });

  app.post('/api/market-data/admin/login', async (req: Request, res: Response) => {
    const passcode = sanitizeText(req.body?.passcode, 128);
    if (!passcode) {
      res.status(400).json({ error: 'Administrator passcode is required.' });
      return;
    }

    const envPasscode = process.env.MARKET_DATA_ADMIN_PASSCODE?.trim() ?? '';
    if (envPasscode) {
      if (!verifyPlainPasscodeConstantTime(passcode, envPasscode)) {
        res.status(401).json({ error: 'Invalid administrator passcode.' });
        return;
      }
      const { token, expiresAt } = signAdminBearerToken('env-admin');
      res.json({ token, expiresAt, adminIdentity: 'env-admin' });
      return;
    }

    const claimedHash = await resolveClaimedPasscodeHash();
    if (!claimedHash) {
      res.status(409).json({
        error:
          'No admin passcode configured or claimed yet. Complete first-run admin setup first.',
      });
      return;
    }

    if (!verifyPasscodeScrypt(passcode, claimedHash)) {
      res.status(401).json({ error: 'Invalid administrator passcode.' });
      return;
    }

    const { token, expiresAt } = signAdminBearerToken('claimed-admin');
    res.json({ token, expiresAt, adminIdentity: 'claimed-admin' });
  });

  app.get(
    '/api/market-data/admin/status',
    requireMarketDataAdmin,
    (_req: Request, res: Response) => {
      res.json(marketDataService.getAdminStatusSnapshot(new Date()));
    }
  );

  app.post(
    '/api/market-data/admin/sync',
    requireMarketDataAdmin,
    async (req: Request, res: Response) => {
      const upsert = Boolean(req.body?.upsertOnDuplicate);
      const outcome = await marketDataService.runIngestionPipeline({
        referenceNow: new Date(),
        upsertOnDuplicate: upsert,
      });

      if (!outcome.ok && outcome.errorCode === 'SYNC_ALREADY_IN_PROGRESS') {
        res.status(409).json({
          ...outcome,
          adminStatus: marketDataService.getAdminStatusSnapshot(new Date()),
        });
        return;
      }

      res.status(outcome.ok ? 200 : 502).json({
        ...outcome,
        adminStatus: marketDataService.getAdminStatusSnapshot(new Date()),
      });
    }
  );

  app.post(
    '/api/market-data/admin/quality-check',
    requireMarketDataAdmin,
    (_req: Request, res: Response) => {
      const adminStatus = marketDataService.getAdminStatusSnapshot(new Date());
      res.json(adminStatus);
    }
  );

  app.post(
    '/api/market-data/admin/authorised-sync',
    requireMarketDataAdmin,
    async (_req: Request, res: Response) => {
      const outcome = await marketDataService.attemptAuthorisedProviderSync();
      res.status(403).json(outcome);
    }
  );

  app.post(
    '/api/mutual-funds/educator',
    async (req: Request, res: Response) => {
      const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(503).json({
          error:
            'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets to enable live AI responses, or use the built-in Concept Reference below.',
        });
        return;
      }

      const question = sanitizeText(req.body?.question, 600);
      if (!question) {
        res.status(400).json({
          error: 'Please enter a mutual fund question (up to 600 characters).',
        });
        return;
      }

      const contextBlock = buildFundContextBlock(req.body?.fundContext);
      const userPrompt = `Context (Simulated Educational Data — Not Live Market Data):\n${contextBlock}\n\nLearner Question:\n${question}`;

      try {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        });

        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          input: userPrompt,
          system_instruction: EDUCATOR_SYSTEM_INSTRUCTION,
          store: false,
        });

        const answer = interaction.output_text?.trim();
        if (!answer) {
          res.status(502).json({
            error:
              'The AI educator returned an empty response. Please try rephrasing your question.',
          });
          return;
        }

        res.json({
          answer,
          disclaimer:
            'Educational explanation only using simulated sample fund data — not personalized investment advice.',
        });
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Unable to reach Gemini API.';
        const lower = message.toLowerCase();

        if (
          lower.includes('permission_denied') ||
          lower.includes('api_key_invalid') ||
          lower.includes('403')
        ) {
          res.status(403).json({
            error:
              'Gemini API key was rejected. Please verify GEMINI_API_KEY in the Settings > Secrets panel.',
          });
          return;
        }
        if (lower.includes('resource_exhausted') || lower.includes('429')) {
          res.status(429).json({
            error:
              'Gemini API rate limit or quota reached. Please wait a moment and try again.',
          });
          return;
        }
        res.status(502).json({
          error: `AI Educator error: ${message}`,
        });
      }
    }
  );

  app.post(
    '/api/blind-time-machine/explain',
    async (req: Request, res: Response) => {
      const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(503).json({
          error:
            'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets to generate live AI chart pattern explanations.',
        });
        return;
      }

      const companyName = sanitizeText(req.body?.companyName, 120);
      const ticker = sanitizeText(req.body?.ticker, 30);
      const historicalPeriod = sanitizeText(req.body?.historicalPeriod, 60);
      const decision = sanitizeText(req.body?.decision, 10);
      const currencySymbol = sanitizeText(req.body?.currencySymbol, 4) || '₹';
      const chartClue = sanitizeText(req.body?.chartClue, 500);
      const whatHappened = sanitizeText(req.body?.whatHappened, 500);
      const lessonTitle = sanitizeText(req.body?.lessonTitle, 140);
      const entryPrice = sanitizeNumber(req.body?.entryPrice);
      const exitPrice = sanitizeNumber(req.body?.exitPrice);
      const quantity = sanitizeNumber(req.body?.quantity);
      const marketReturnPercent = sanitizeNumber(req.body?.marketReturnPercent);
      const pnlAmount = sanitizeNumber(req.body?.pnlAmount);

      if (
        !companyName ||
        !ticker ||
        !['BUY', 'SELL', 'SKIP'].includes(decision) ||
        entryPrice === null ||
        exitPrice === null ||
        marketReturnPercent === null
      ) {
        res.status(400).json({
          error: 'Invalid or incomplete chart scenario payload.',
        });
        return;
      }

      const blindSummary = sanitizeText(req.body?.blindSummary, 500);
      const revealSummary = sanitizeText(req.body?.revealSummary, 500);

      const prompt = [
        `Revealed Historical Asset: ${companyName} (${ticker}) | Period: ${historicalPeriod}`,
        `User Virtual Decision: ${decision}${quantity && quantity > 0 ? ` (${quantity} shares)` : ''}`,
        `Entry Price: ${currencySymbol}${entryPrice.toFixed(2)} | Exit Price (20 sessions later): ${currencySymbol}${exitPrice.toFixed(2)}`,
        `20-Session Price Change: ${marketReturnPercent >= 0 ? '+' : ''}${marketReturnPercent.toFixed(2)}%`,
        pnlAmount !== null
          ? `Simulated Trade P&L Impact: ${pnlAmount >= 0 ? '+' : '-'}₹${Math.abs(Math.round(pnlAmount)).toLocaleString('en-IN')}`
          : '',
        blindSummary ? `Pre-Decision Chart Pattern Summary: ${blindSummary}` : '',
        revealSummary ? `20-Session Follow-Through Summary: ${revealSummary}` : '',
        chartClue ? `Key Chart Clue: ${chartClue}` : '',
        whatHappened ? `Historical Move: ${whatHappened}` : '',
        lessonTitle ? `Theme: ${lessonTitle}` : '',
        '',
        'Explain in 3 concise sections (no markdown headers, use short labeled lines):',
        '1) Pattern & Structure: What chart pattern/trend/volume signal appeared before the decision point.',
        '2) Why the Decision Worked or Struggled: Evaluate whether the user decision (BUY, SELL, or SKIP) matched the price-volume structure.',
        '3) Key Takeaway: One practical rule a beginner can apply when reading similar charts.',
      ]
        .filter(Boolean)
        .join('\n');

      const systemInstruction = `You are the TIAKI_LEARN Chart Pattern Educator for Indian and global stock market learners.
Rules:
1. Reference ONLY the exact prices, returns, volumes, and context provided in the prompt. Never invent missing dates, indicators, news, or prices.
2. Explain candlestick structure, support/resistance, volume confirmation, gap risk, and trend discipline clearly in under 190 words.
3. Explicitly treat this as a historical educational simulation using virtual money, never personalized investment advice.`;

      try {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        });

        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          input: prompt,
          system_instruction: systemInstruction,
          store: false,
        });

        const explanation = interaction.output_text?.trim();
        if (!explanation) {
          res.status(502).json({
            error:
              'AI chart educator returned an empty response. Please try regenerating.',
          });
          return;
        }

        res.json({
          explanation,
          disclaimer:
            'AI-generated educational chart pattern review based on historical simulation data — not financial advice.',
        });
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Unable to reach Gemini API.';
        const lower = message.toLowerCase();

        if (
          lower.includes('permission_denied') ||
          lower.includes('api_key_invalid') ||
          lower.includes('403')
        ) {
          res.status(403).json({
            error:
              'Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
          });
          return;
        }
        if (lower.includes('resource_exhausted') || lower.includes('429')) {
          res.status(429).json({
            error:
              'Gemini API rate limit reached. Please wait a moment and try again.',
          });
          return;
        }
        res.status(502).json({
          error: `AI Chart Educator error: ${message}`,
        });
      }
    }
  );

  app.post('/api/ai-tutor/chat', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets to enable the Central AI Tutor.',
      });
      return;
    }

    const message = sanitizeText(req.body?.message, 1000);
    if (!message) {
      res.status(400).json({
        error: 'Please enter a question for the Central AI Tutor (up to 1000 characters).',
      });
      return;
    }

    const scope = sanitizeText(req.body?.scope, 30) || 'all';
    const originMode = sanitizeText(req.body?.originMode, 20) || 'main';
    const originSection = sanitizeText(req.body?.originSection, 40) || 'tutor';

    const { text: contextBlock, blindLockActive } = buildCentralTutorContextBlock(
      req.body?.snapshot,
      scope,
      originMode,
      originSection
    );

    const rawHistory = Array.isArray(req.body?.history)
      ? (req.body.history as TutorHistoryTurn[])
      : [];
    const recentHistory = rawHistory
      .slice(-8)
      .map((turn) => {
        const role = turn.role === 'assistant' ? 'Tutor' : 'Learner';
        const content = sanitizeText(turn.content, 500);
        return content ? `${role}: ${content}` : '';
      })
      .filter(Boolean)
      .join('\n');

    const promptParts = [
      contextBlock,
      '',
      recentHistory ? `Recent Conversation:\n${recentHistory}\n` : '',
      `Learner Question:\n${message}`,
      '',
      blindLockActive
        ? 'CRITICAL REMINDER: BLIND LOCK IS ACTIVE — Do NOT mention any stock name, ticker, date, or future price action.'
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: promptParts,
        system_instruction: CENTRAL_TUTOR_SYSTEM_INSTRUCTION,
        store: false,
      });

      const answer = interaction.output_text?.trim();
      if (!answer) {
        res.status(502).json({
          error:
            'The Central AI Tutor returned an empty response. Please try again.',
        });
        return;
      }

      res.json({
        answer,
        disclaimer:
          'Educational simulation guidance only — uses TIAKI_LEARN virtual data and never executes trades or gives personalised investment advice.',
      });
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error ? err.message : 'Unable to reach Gemini API.';
      const lower = errMsg.toLowerCase();

      if (
        lower.includes('permission_denied') ||
        lower.includes('api_key_invalid') ||
        lower.includes('403')
      ) {
        res.status(403).json({
          error:
            'Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (lower.includes('resource_exhausted') || lower.includes('429')) {
        res.status(429).json({
          error:
            'Gemini API rate limit reached. Please wait a moment and try again.',
        });
        return;
      }
      res.status(502).json({
        error: `Central AI Tutor error: ${errMsg}`,
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*path', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`TIAKI_LEARN server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TIAKI_LEARN server:', err);
  process.exit(1);
});
