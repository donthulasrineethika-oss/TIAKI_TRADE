import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Send,
  Sparkles,
} from 'lucide-react';
import { MF_CONCEPT_LIBRARY } from '../../../data/mutualFundsData';
import { MutualFundScheme } from '../../../types/mutualFunds';

interface MfEducatorViewProps {
  funds: MutualFundScheme[];
  selectedFundId: string | null;
  onSelectFundContext: (fundId: string | null) => void;
}

interface EducatorExchange {
  id: string;
  question: string;
  answer: string;
  fundName: string | null;
  disclaimer: string;
}

const TOPIC_PROMPTS = [
  'What is a mutual fund and how does pooling work?',
  'Explain NAV and why a lower NAV does not mean cheaper.',
  'What is AUM and why does scheme size matter?',
  'How does Expense Ratio impact Direct vs Regular plans?',
  'When does Exit Load apply and how is it calculated?',
  'How do I read the SEBI Riskometer?',
  'Compare SIP vs Lump Sum investing for beginners.',
  'How do Equity funds differ from Debt funds?',
  'How do Index Funds work compared to active funds?',
  'How does Diversification reduce single-company risk?',
  'Why can’t historical returns guarantee future performance?',
];

export const MfEducatorView: React.FC<MfEducatorViewProps> = ({
  funds,
  selectedFundId,
  onSelectFundContext,
}) => {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [history, setHistory] = useState<EducatorExchange[]>([]);
  const [activeConceptId, setActiveConceptId] = useState<string>(
    MF_CONCEPT_LIBRARY[0].id
  );

  const selectedFund =
    funds.find((f) => f.id === selectedFundId) ?? null;

  const submitQuestion = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/mutual-funds/educator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          fundContext: selectedFund
            ? {
                name: selectedFund.name,
                amcName: selectedFund.amcName,
                broadCategory: selectedFund.broadCategory,
                subCategory: selectedFund.subCategory,
                planType: selectedFund.planType,
                nav: selectedFund.nav,
                navDate: selectedFund.navDate,
                aumCr: selectedFund.aumCr,
                expenseRatioPct: selectedFund.expenseRatioPct,
                riskLevel: selectedFund.riskLevel,
                benchmark: selectedFund.benchmark,
                exitLoad: selectedFund.exitLoad,
                minimumInvestment: selectedFund.minimumInvestment,
                returnsPct: selectedFund.returnsPct,
              }
            : null,
        }),
      });

      const payload = (await response.json()) as {
        answer?: string;
        disclaimer?: string;
        error?: string;
      };

      if (!response.ok || !payload.answer) {
        setErrorMsg(
          payload.error ??
            `Unable to get AI explanation (status ${response.status}).`
        );
        return;
      }

      setHistory((prev) => [
        {
          id: `edu-${Date.now()}`,
          question: trimmed,
          answer: payload.answer!,
          fundName: selectedFund?.name ?? null,
          disclaimer:
            payload.disclaimer ??
            'Educational explanation only — not financial advice.',
        },
        ...prev,
      ]);
      setQuestion('');
    } catch {
      setErrorMsg(
        'Network error reaching the AI Mutual Fund Educator endpoint. You can study the verified Concept Reference below.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuestion(question);
  };

  const activeConcept =
    MF_CONCEPT_LIBRARY.find((c) => c.id === activeConceptId) ??
    MF_CONCEPT_LIBRARY[0];

  return (
    <div className="space-y-5">
      {/* AI Educator Interactive Panel */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-[#6EA3A7]">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>AI MUTUAL FUND EDUCATOR · EDUCATIONAL ONLY</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-100 mt-1">
              Ask About Mutual Fund Concepts or Any Sample Fund
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Uses available simulated fund metrics as context. Never invents
              missing figures, never promises returns, and never gives
              personalized buy/sell advice.
            </p>
          </div>

          <label className="flex items-center gap-2 bg-[#0F141C] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 shrink-0">
            <span className="text-slate-400 whitespace-nowrap">Context:</span>
            <select
              value={selectedFundId ?? ''}
              onChange={(e) =>
                onSelectFundContext(e.target.value ? e.target.value : null)
              }
              aria-label="Select fund context for AI educator"
              className="bg-transparent focus:outline-none cursor-pointer max-w-[230px]"
            >
              <option value="" className="bg-[#161E2A]">
                General Mutual Fund Concepts
              </option>
              {funds.map((f) => (
                <option key={f.id} value={f.id} className="bg-[#161E2A]">
                  {f.name} ({f.planType})
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Question Form */}
        <form onSubmit={handleFormSubmit} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={600}
            placeholder={
              selectedFund
                ? `Ask about ${selectedFund.name} (e.g., How does its expense ratio or riskometer work?)`
                : 'Ask any beginner mutual fund question (e.g., NAV, AUM, SIP vs Lump Sum)...'
            }
            aria-label="Mutual fund educator question"
            className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#0F141C] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] disabled:opacity-50 text-slate-100 font-semibold text-xs cursor-pointer whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5 shrink-0" />
            <span>{loading ? 'Explaining...' : 'Ask AI Educator'}</span>
          </button>
        </form>

        {/* Quick Topic Prompts */}
        <div className="space-y-2">
          <div className="text-[11px] font-mono text-slate-400">
            Quick Beginner Topics (Click to Ask AI):
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TOPIC_PROMPTS.map((topic) => (
              <button
                key={topic}
                type="button"
                disabled={loading}
                onClick={() => submitQuestion(topic)}
                className="px-2.5 py-1.5 rounded bg-[#0F141C] hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 hover:text-[#96C2C4] cursor-pointer text-left"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>

        {/* Explicit Error Notice (Never Silent Fallback) */}
        {errorMsg && (
          <div className="bg-[#291B1F] border border-[#59333A] rounded-lg p-3.5 text-xs text-[#DFA0A5] flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#CC7B82] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold text-[#E8B8BC]">
                AI Educator Unavailable
              </div>
              <p>{errorMsg}</p>
            </div>
          </div>
        )}

        {/* AI Responses */}
        {history.length > 0 && (
          <div className="space-y-3 pt-2">
            {history.map((item) => (
              <div
                key={item.id}
                className="bg-[#0F141C] border border-[#284850] rounded-lg p-4 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <span className="font-semibold text-[#7BB1B4]">
                    Q: {item.question}
                  </span>
                  {item.fundName && (
                    <span className="font-mono text-[11px] text-slate-400">
                      Context: {item.fundName}
                    </span>
                  )}
                </div>
                <div className="text-slate-200 whitespace-pre-line leading-relaxed">
                  {item.answer}
                </div>
                <div className="text-[11px] text-[#C89F5D] pt-1">
                  {item.disclaimer}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Deterministic 11-Topic Concept Reference */}
      <div className="bg-[#161E2A] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <BookOpen className="w-4 h-4 text-[#6EA3A7] shrink-0" />
          <span>Built-In Mutual Fund Concept Reference (All 11 Core Topics)</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {MF_CONCEPT_LIBRARY.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveConceptId(c.id)}
              className={`px-3 py-1.5 rounded-lg text-xs border cursor-pointer whitespace-nowrap ${
                activeConcept.id === c.id
                  ? 'bg-[#192B32] border-[#3B6D73] text-[#7BB1B4] font-medium'
                  : 'bg-[#0F141C] border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {c.title}
            </button>
          ))}
        </div>

        <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs leading-relaxed">
          <div className="space-y-1">
            <div className="font-mono text-[#6EA3A7]">Concept</div>
            <div className="font-semibold text-slate-100">
              {activeConcept.title}
            </div>
            <p className="text-slate-200">{activeConcept.summary}</p>
          </div>
          <div className="space-y-1">
            <div className="font-mono text-slate-400">Sample Example</div>
            <p className="text-slate-200">{activeConcept.example}</p>
          </div>
          <div className="space-y-1">
            <div className="font-mono text-[#C89F5D]">Key Limitation</div>
            <p className="text-slate-300">{activeConcept.caution}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
