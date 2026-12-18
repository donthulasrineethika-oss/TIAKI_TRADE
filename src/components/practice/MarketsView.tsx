import React, { useMemo, useState } from 'react';
import { Newspaper, RefreshCw } from 'lucide-react';
import {
  INDEX_EDUCATION_ITEMS,
  PRACTICE_NEWS,
  PRACTICE_SECTORS,
} from '../../data/practicePortalData';
import {
  PracticeCompany,
  PracticeIndex,
  PracticeNewsCategory,
  PracticeSectorName,
  PracticeSectionId,
} from '../../types/practice';
import { formatPrice, formatSignedPercent, formatVolume } from '../../utils/format';

interface MarketsViewProps {
  indices: PracticeIndex[];
  companies: PracticeCompany[];
  selectedSector: PracticeSectorName | null;
  onSelectSector: (sector: PracticeSectorName | null) => void;
  onSelectStock: (companyId: string, targetSection?: PracticeSectionId) => void;
  onSimulateTick: () => void;
}

const NEWS_CATEGORIES: Array<'All' | PracticeNewsCategory> = [
  'All',
  'Earnings',
  'Corporate',
  'Economic',
  'Regulatory',
];

export const MarketsView: React.FC<MarketsViewProps> = ({
  indices,
  companies,
  selectedSector,
  onSelectSector,
  onSelectStock,
  onSimulateTick,
}) => {
  const [newsCategory, setNewsCategory] = useState<'All' | PracticeNewsCategory>(
    'All'
  );

  const sectorCards = useMemo(() => {
    return PRACTICE_SECTORS.map((sec) => {
      const members = companies.filter((c) => c.sector === sec.name);
      const avgPct =
        members.length > 0
          ? members.reduce(
              (sum, c) => sum + ((c.ltp - c.prevClose) / c.prevClose) * 100,
              0
            ) / members.length
          : 0;
      return { ...sec, members, avgPct };
    });
  }, [companies]);

  const activeSectorData =
    sectorCards.find((s) => s.name === selectedSector) ?? sectorCards[0];

  const filteredNews = useMemo(
    () =>
      newsCategory === 'All'
        ? PRACTICE_NEWS
        : PRACTICE_NEWS.filter((n) => n.category === newsCategory),
    [newsCategory]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="text-xs font-mono text-[#6EA3A7]">
            Markets &amp; Sectors · Simulated Educational Data
          </div>
          <h1 className="text-2xl font-semibold text-slate-100 mt-1 text-balance">
            Indian Exchanges, Indices &amp; Industry Sectors
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Understand how NIFTY 50 and SENSEX track broad markets, why sectors
            move together, and how different news categories shape investor
            expectations.
          </p>
        </div>

        <button
          type="button"
          onClick={onSimulateTick}
          className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-[#7BB1B4] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5 shrink-0" />
          <span>Simulate Price Move</span>
        </button>
      </div>

      {/* Indices Comparison & Concept Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 space-y-4">
          {indices.map((idx) => {
            const diff = idx.value - idx.prevClose;
            const pct = (diff / idx.prevClose) * 100;
            const up = diff >= 0;
            return (
              <div
                key={idx.id}
                className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                  <span>
                    {idx.exchange} · {idx.constituentCount} Constituents
                  </span>
                  <span>SIMULATED EDUCATIONAL DATA</span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-lg font-semibold text-slate-100">
                    {idx.name}
                  </h2>
                  <span className="text-xl font-mono font-bold text-slate-100 tabular-nums">
                    {idx.value.toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className={up ? 'text-[#68AD87]' : 'text-[#CC7B82]'}>
                    {up ? '▲ +' : '▼ '}
                    {diff.toFixed(2)} ({formatSignedPercent(pct)})
                  </span>
                  <span className="text-slate-400">
                    Prev Close:{' '}
                    {idx.prevClose.toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed pt-2 border-t border-slate-800/80">
                  {idx.description} {idx.whyFollowed}
                </p>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-6 bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-100">
            Understanding Indices in Plain English
          </h2>
          <div className="space-y-3">
            {INDEX_EDUCATION_ITEMS.map((item) => (
              <div
                key={item.question}
                className="bg-[#0F141C] border border-slate-800/80 rounded-lg p-3.5 space-y-1"
              >
                <div className="text-xs font-semibold text-[#7BB1B4]">
                  {item.question}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive 7-Sector Explorer */}
      <section className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Sector Explorer — How Companies Are Grouped
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select a sector tab to inspect its business drivers and fictional
              companies.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">
            SIMULATED EDUCATIONAL DATA
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {sectorCards.map((sec) => {
            const active = activeSectorData.name === sec.name;
            const up = sec.avgPct >= 0;
            return (
              <button
                key={sec.name}
                type="button"
                onClick={() => onSelectSector(sec.name)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-slate-800 text-[#7BB1B4] border-slate-700'
                    : 'bg-[#0F141C] text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                <span>{sec.name}</span>
                <span
                  className={`ml-2 font-mono tabular-nums ${
                    up ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                  }`}
                >
                  {formatSignedPercent(sec.avgPct)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start pt-2 border-t border-slate-800/80">
          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-lg font-semibold text-slate-100">
              {activeSectorData.name} Sector
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {activeSectorData.summary}
            </p>
            <div className="text-xs font-mono text-[#7BB1B4] tabular-nums">
              Sample Daily Turnover: ₹
              {activeSectorData.sampleTurnoverCr.toLocaleString('en-IN')} Cr
            </div>
            <div className="space-y-1.5 pt-2">
              <div className="text-xs font-semibold text-slate-200">
                What drives this sector?
              </div>
              <ul className="space-y-1 text-xs text-slate-400">
                {activeSectorData.keyDrivers.map((driver) => (
                  <li key={driver}>· {driver}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-7 overflow-x-auto bg-[#0F141C] border border-slate-800/80 rounded-lg">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/80 text-xs text-slate-400">
                  <th className="py-2.5 px-4 font-medium">Company</th>
                  <th className="py-2.5 px-3 font-medium">Exchange</th>
                  <th className="py-2.5 px-3 text-right font-medium">Sample LTP</th>
                  <th className="py-2.5 px-3 text-right font-medium">Change</th>
                  <th className="py-2.5 px-4 text-right font-medium">Volume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {activeSectorData.members.map((c) => {
                  const pct = ((c.ltp - c.prevClose) / c.prevClose) * 100;
                  const up = pct >= 0;
                  return (
                    <tr
                      key={c.id}
                      onClick={() => onSelectStock(c.id, 'details')}
                      className="hover:bg-slate-900/60 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-100">
                          {c.name}
                        </div>
                        <div className="font-mono text-[11px] text-[#6EA3A7]">
                          {c.ticker}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-400">
                        {c.exchange}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-100">
                        {formatPrice(c.ltp, '₹')}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono tabular-nums font-medium ${
                          up ? 'text-[#68AD87]' : 'text-[#CC7B82]'
                        }`}
                      >
                        {formatSignedPercent(pct)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">
                        {formatVolume(c.volume)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Categorized Fictional Educational News */}
      <section className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-[#6EA3A7] shrink-0" />
              <span>Educational Market News by Category</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Fictional headlines illustrating Earnings, Corporate, Economic,
              and Regulatory events—never real financial reporting.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {NEWS_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setNewsCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  newsCategory === cat
                    ? 'bg-slate-800 text-[#7BB1B4]'
                    : 'bg-[#0F141C] text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredNews.map((item) => (
            <article
              key={item.id}
              className="bg-[#0F141C] border border-slate-800/80 rounded-lg p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-[#6EA3A7]">{item.category}</span>
                <span className="text-slate-500">{item.timestampLabel}</span>
              </div>
              <h3 className="text-sm font-semibold text-slate-100">
                {item.title}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {item.summary}
              </p>
              <p className="text-xs text-[#DEC089] pt-2 border-t border-slate-800/70 leading-relaxed">
                <strong>Why news affects expectations:</strong> {item.impactNote}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
