import React from 'react';
import { LearningCourse } from '../../../types/learningCentre';

interface CourseThumbnailProps {
  theme: LearningCourse['thumbnailTheme'];
  code: LearningCourse['code'];
  title: string;
}

export const CourseThumbnail: React.FC<CourseThumbnailProps> = ({
  theme,
  code,
  title,
}) => {
  return (
    <svg
      viewBox="0 0 320 120"
      className="w-full h-28 rounded-lg bg-[#0F141C] border border-slate-800 block"
      role="img"
      aria-label={`${title} educational illustration`}
    >
      <defs>
        <pattern
          id={`grid-${code}`}
          width="20"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 20 0 L 0 0 0 20"
            fill="none"
            stroke="#222B3A"
            strokeWidth="0.7"
          />
        </pattern>
      </defs>
      <rect width="320" height="120" fill={`url(#grid-${code})`} />

      <text
        x="16"
        y="26"
        fill="#7B8A9E"
        fontSize="11"
        fontFamily="monospace"
        fontWeight="600"
      >
        COURSE {code}
      </text>

      {theme === 'literacy' && (
        <g>
          <path
            d="M 28 96 Q 130 92 288 26"
            fill="none"
            stroke="#6FAEB0"
            strokeWidth="2.5"
          />
          <line
            x1="28"
            y1="96"
            x2="288"
            y2="68"
            stroke="#7B8A9E"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <circle cx="288" cy="26" r="4" fill="#529D78" />
        </g>
      )}

      {theme === 'markets' && (
        <g>
          <rect x="34" y="42" width="66" height="44" rx="6" fill="#161E2A" stroke="#7A9CC6" strokeWidth="1.5" />
          <rect x="128" y="42" width="66" height="44" rx="6" fill="#161E2A" stroke="#529D78" strokeWidth="1.5" />
          <rect x="222" y="42" width="66" height="44" rx="6" fill="#161E2A" stroke="#C29852" strokeWidth="1.5" />
          <line x1="100" y1="64" x2="128" y2="64" stroke="#7B8A9E" strokeWidth="1.5" />
          <line x1="194" y1="64" x2="222" y2="64" stroke="#7B8A9E" strokeWidth="1.5" />
          <text x="67" y="68" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontFamily="monospace">BANK</text>
          <text x="161" y="68" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontFamily="monospace">BROKER</text>
          <text x="255" y="68" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontFamily="monospace">DEMAT</text>
        </g>
      )}

      {theme === 'indices' && (
        <g>
          <rect x="36" y="34" width="38" height="62" fill="#6B8EB8" opacity="0.8" />
          <rect x="86" y="46" width="38" height="50" fill="#6FAEB0" opacity="0.8" />
          <rect x="136" y="54" width="38" height="42" fill="#529D78" opacity="0.8" />
          <rect x="186" y="66" width="38" height="30" fill="#C29852" opacity="0.8" />
          <rect x="236" y="76" width="38" height="20" fill="#7B8A9E" opacity="0.8" />
        </g>
      )}

      {theme === 'fundamental' && (
        <g>
          <rect x="30" y="38" width="76" height="56" rx="6" fill="#161E2A" stroke="#334155" />
          <rect x="122" y="38" width="76" height="56" rx="6" fill="#161E2A" stroke="#6FAEB0" />
          <rect x="214" y="38" width="76" height="56" rx="6" fill="#161E2A" stroke="#529D78" />
          <text x="68" y="64" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace">P/E · P/B</text>
          <text x="160" y="64" textAnchor="middle" fill="#6FAEB0" fontSize="10" fontFamily="monospace">ROE · ROCE</text>
          <text x="252" y="64" textAnchor="middle" fill="#529D78" fontSize="10" fontFamily="monospace">D/E MOAT</text>
        </g>
      )}

      {theme === 'technical' && (
        <g>
          {[
            { x: 52, o: 76, c: 58, h: 48, l: 84, up: true },
            { x: 88, o: 60, c: 70, h: 52, l: 78, up: false },
            { x: 124, o: 70, c: 52, h: 42, l: 74, up: true },
            { x: 160, o: 54, c: 40, h: 32, l: 60, up: true },
            { x: 196, o: 42, c: 50, h: 34, l: 58, up: false },
            { x: 232, o: 48, c: 30, h: 22, l: 54, up: true },
          ].map((k) => (
            <g key={k.x}>
              <line x1={k.x} y1={k.h} x2={k.x} y2={k.l} stroke={k.up ? '#529D78' : '#B9656D'} strokeWidth="1.5" />
              <rect
                x={k.x - 8}
                y={Math.min(k.o, k.c)}
                width="16"
                height={Math.max(4, Math.abs(k.o - k.c))}
                fill={k.up ? '#529D78' : '#B9656D'}
              />
            </g>
          ))}
          <path d="M 40 84 Q 140 64 260 36" fill="none" stroke="#7A9CC6" strokeWidth="1.8" />
        </g>
      )}

      {theme === 'mutual-funds' && (
        <g>
          <circle cx="110" cy="64" r="32" fill="none" stroke="#5A999C" strokeWidth="10" strokeDasharray="110 210" />
          <circle cx="110" cy="64" r="32" fill="none" stroke="#529D78" strokeWidth="10" strokeDasharray="60 210" strokeDashoffset="-112" />
          <circle cx="110" cy="64" r="32" fill="none" stroke="#C29852" strokeWidth="10" strokeDasharray="40 210" strokeDashoffset="-174" />
          <text x="172" y="56" fill="#E2E8F0" fontSize="11" fontFamily="monospace">NAV · AUM</text>
          <text x="172" y="76" fill="#6FAEB0" fontSize="11" fontFamily="monospace">DIRECT vs REG</text>
        </g>
      )}

      {theme === 'diversification' && (
        <g>
          <rect x="44" y="38" width="54" height="54" rx="6" fill="#6B8EB8" opacity="0.35" stroke="#7A9CC6" />
          <rect x="106" y="38" width="54" height="54" rx="6" fill="#529D78" opacity="0.35" stroke="#529D78" />
          <rect x="168" y="38" width="54" height="54" rx="6" fill="#C29852" opacity="0.35" stroke="#C29852" />
          <rect x="230" y="38" width="54" height="54" rx="6" fill="#6E7FA3" opacity="0.35" stroke="#8393B8" />
          <text x="71" y="69" textAnchor="middle" fill="#E2E8F0" fontSize="9" fontFamily="monospace">EQUITY</text>
          <text x="133" y="69" textAnchor="middle" fill="#E2E8F0" fontSize="9" fontFamily="monospace">DEBT</text>
          <text x="195" y="69" textAnchor="middle" fill="#E2E8F0" fontSize="9" fontFamily="monospace">CASH</text>
          <text x="257" y="69" textAnchor="middle" fill="#E2E8F0" fontSize="9" fontFamily="monospace">SECTORS</text>
        </g>
      )}

      {theme === 'budgeting' && (
        <g>
          <rect x="34" y="54" width="125" height="22" fill="#6B8EB8" />
          <rect x="161" y="54" width="75" height="22" fill="#C29852" />
          <rect x="238" y="54" width="50" height="22" fill="#529D78" />
          <text x="34" y="94" fill="#94A3B8" fontSize="10" fontFamily="monospace">50% NEEDS · 30% WANTS · 20% SAVE</text>
        </g>
      )}

      {theme === 'statements' && (
        <g>
          <rect x="32" y="36" width="78" height="62" rx="4" fill="#161E2A" stroke="#7A9CC6" />
          <rect x="122" y="36" width="78" height="62" rx="4" fill="#161E2A" stroke="#C29852" />
          <rect x="212" y="36" width="78" height="62" rx="4" fill="#161E2A" stroke="#529D78" />
          <text x="71" y="70" textAnchor="middle" fill="#7A9CC6" fontSize="10" fontFamily="monospace">P&amp;L</text>
          <text x="161" y="70" textAnchor="middle" fill="#C29852" fontSize="10" fontFamily="monospace">BAL SHEET</text>
          <text x="251" y="70" textAnchor="middle" fill="#529D78" fontSize="10" fontFamily="monospace">CASH FLOW</text>
        </g>
      )}

      {theme === 'awareness' && (
        <g>
          <polygon
            points="160,26 204,94 116,94"
            fill="none"
            stroke="#C29852"
            strokeWidth="2.5"
          />
          <line x1="160" y1="48" x2="160" y2="72" stroke="#C29852" strokeWidth="2.5" />
          <circle cx="160" cy="83" r="2.2" fill="#C29852" />
        </g>
      )}
    </svg>
  );
};
