import React from 'react';
import * as LucideIcons from 'lucide-react';

/* ════════════════════════════════════════════════════════════
   IllustratedIcon — warm, colorful, illustrated SVG icons
   "Duolingo meets Japanese lo-fi aesthetic"
   ════════════════════════════════════════════════════════════ */

export type IllustratedIconName =
  | 'vocab' | 'kanji' | 'grammar' | 'reading' | 'listening' | 'quiz' | 'textbook'
  | 'heart' | 'heartCrack' | 'star' | 'flame' | 'zap' | 'target' | 'timer'
  | 'check' | 'lock' | 'xp' | 'sakura' | 'torii' | 'scroll'
  | 'bot' | 'settings' | 'rocket' | 'coffee' | 'sparkles' | 'lightbulb'
  | 'brain' | 'flask' | 'coins' | 'leaf' | 'pen' | 'book' | 'headphones'
  | 'trophy' | 'sword' | 'chart';

export type LucideFallbackName = keyof typeof LucideIcons;

interface Props {
  /** Hand-crafted illustrated icon */
  name?: IllustratedIconName;
  /** Lucide fallback for small utility icons */
  lucide?: LucideFallbackName;
  size?: number;
  glow?: boolean;
  active?: boolean;
  animate?: 'float' | 'pulse' | 'bounce' | 'none';
  className?: string;
  style?: React.CSSProperties;
}

/* ── Gradient ID counter to avoid SVG ID collisions ── */
let _gid = 0;
function gid() { return `iig${++_gid}`; }

/* ── Helper: wrap SVG content in a standard container ── */
function Svg({ children, size, vb = '0 0 48 48' }: { children: React.ReactNode; size: number; vb?: string }) {
  return (
    <svg width={size} height={size} viewBox={vb} fill="none" xmlns="http://www.w3.org/2000/svg">
      {children}
    </svg>
  );
}

/* ════════════════════════════════════════════
   ILLUSTRATED SVG DEFINITIONS
   Each returns a <svg> element with gradients,
   rounded shapes, soft shadows, and highlights
   ════════════════════════════════════════════ */

function VocabIcon({ size }: { size: number }) {
  const g1 = gid(), g2 = gid(), g3 = gid();
  return (
    <Svg size={size}>
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#faf3e6" />
          <stop offset="100%" stopColor="#e8d5b7" />
        </linearGradient>
        <linearGradient id={g2} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f0e4cf" />
          <stop offset="100%" stopColor="#dcc9a8" />
        </linearGradient>
        <linearGradient id={g3} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e8899e" />
          <stop offset="100%" stopColor="#d4607d" />
        </linearGradient>
      </defs>
      {/* Shadow */}
      <ellipse cx="24" cy="42" rx="14" ry="3" fill="#c8a87a" opacity="0.18" />
      {/* Back page */}
      <rect x="10" y="7" width="26" height="33" rx="4" fill={`url(#${g2})`} />
      {/* Main book body */}
      <rect x="12" y="5" width="26" height="33" rx="4" fill={`url(#${g1})`} />
      {/* Page lines */}
      <line x1="17" y1="14" x2="33" y2="14" stroke="#d4b896" strokeWidth="1.2" strokeLinecap="round" opacity="0.5" />
      <line x1="17" y1="19" x2="30" y2="19" stroke="#d4b896" strokeWidth="1.2" strokeLinecap="round" opacity="0.4" />
      <line x1="17" y1="24" x2="32" y2="24" stroke="#d4b896" strokeWidth="1.2" strokeLinecap="round" opacity="0.35" />
      <line x1="17" y1="29" x2="28" y2="29" stroke="#d4b896" strokeWidth="1.2" strokeLinecap="round" opacity="0.3" />
      {/* Bookmark ribbon */}
      <path d="M31 5 L31 18 L34 15 L37 18 L37 5" fill={`url(#${g3})`} />
      {/* Top highlight */}
      <rect x="12" y="5" width="26" height="8" rx="4" fill="white" opacity="0.25" />
      {/* Spine */}
      <line x1="12" y1="7" x2="12" y2="38" stroke="#c8a87a" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
    </Svg>
  );
}

function KanjiIcon({ size }: { size: number }) {
  const g1 = gid(), g2 = gid();
  return (
    <Svg size={size}>
      <defs>
        <radialGradient id={g1} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#fff8eb" />
          <stop offset="100%" stopColor="#f0dfc0" />
        </radialGradient>
        <linearGradient id={g2} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d4a04a" />
          <stop offset="100%" stopColor="#b8842e" />
        </linearGradient>
      </defs>
      {/* Shadow */}
      <ellipse cx="24" cy="43" rx="15" ry="3" fill="#b8842e" opacity="0.15" />
      {/* Circle background */}
      <circle cx="24" cy="23" r="19" fill={`url(#${g1})`} />
      {/* Gold border ring */}
      <circle cx="24" cy="23" r="19" stroke={`url(#${g2})`} strokeWidth="2.5" fill="none" />
      {/* Inner ring */}
      <circle cx="24" cy="23" r="16" stroke="#d4a04a" strokeWidth="0.8" fill="none" opacity="0.3" />
      {/* Kanji character */}
      <text x="24" y="30" textAnchor="middle" fontFamily="'Noto Serif JP', serif" fontSize="20" fontWeight="700" fill="#5a3e1e">漢</text>
      {/* Brush texture strokes */}
      <line x1="10" y1="23" x2="14" y2="23" stroke="#d4a04a" strokeWidth="1" strokeLinecap="round" opacity="0.3" />
      <line x1="34" y1="23" x2="38" y2="23" stroke="#d4a04a" strokeWidth="1" strokeLinecap="round" opacity="0.3" />
      {/* Top highlight */}
      <ellipse cx="24" cy="12" rx="12" ry="7" fill="white" opacity="0.2" />
    </Svg>
  );
}

function GrammarIcon({ size }: { size: number }) {
  const g1 = gid(), g2 = gid();
  return (
    <Svg size={size}>
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#faf0dc" />
          <stop offset="100%" stopColor="#e8d2a8" />
        </linearGradient>
        <linearGradient id={g2} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c89648" />
          <stop offset="100%" stopColor="#a87830" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="43" rx="13" ry="2.5" fill="#a87830" opacity="0.15" />
      {/* Scroll body */}
      <rect x="10" y="6" width="28" height="34" rx="3" fill={`url(#${g1})`} />
      {/* Top roll */}
      <ellipse cx="24" cy="7" rx="15" ry="4" fill="#eedcbe" />
      <ellipse cx="24" cy="7" rx="15" ry="4" stroke={`url(#${g2})`} strokeWidth="1.5" fill="none" />
      {/* Bottom roll */}
      <ellipse cx="24" cy="39" rx="15" ry="4" fill="#e8d2a8" />
      <ellipse cx="24" cy="39" rx="15" ry="4" stroke={`url(#${g2})`} strokeWidth="1.5" fill="none" />
      {/* Writing lines */}
      <line x1="16" y1="15" x2="32" y2="15" stroke="#c8a870" strokeWidth="1" strokeLinecap="round" opacity="0.5" />
      <line x1="16" y1="20" x2="30" y2="20" stroke="#c8a870" strokeWidth="1" strokeLinecap="round" opacity="0.4" />
      <line x1="16" y1="25" x2="32" y2="25" stroke="#c8a870" strokeWidth="1" strokeLinecap="round" opacity="0.35" />
      <line x1="16" y1="30" x2="28" y2="30" stroke="#c8a870" strokeWidth="1" strokeLinecap="round" opacity="0.3" />
      {/* Pen nib */}
      <path d="M34 28 L38 36 L36 37 L32 30 Z" fill={`url(#${g2})`} />
      <circle cx="35" cy="29" r="1" fill="#faf0dc" opacity="0.6" />
      {/* Highlight */}
      <rect x="10" y="6" width="28" height="10" rx="3" fill="white" opacity="0.15" />
    </Svg>
  );
}

function ReadingIcon({ size }: { size: number }) {
  const g1 = gid(), g2 = gid(), g3 = gid();
  return (
    <Svg size={size}>
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e8dff5" />
          <stop offset="100%" stopColor="#d0c0e8" />
        </linearGradient>
        <linearGradient id={g2} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f5eefb" />
          <stop offset="100%" stopColor="#ddd0f0" />
        </linearGradient>
        <linearGradient id={g3} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f0a0b8" />
          <stop offset="100%" stopColor="#d87090" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="42" rx="14" ry="2.5" fill="#a090c0" opacity="0.15" />
      {/* Left page */}
      <path d="M6 10 Q6 8 8 8 L24 8 L24 38 L8 38 Q6 38 6 36 Z" fill={`url(#${g1})`} />
      {/* Right page */}
      <path d="M24 8 L40 8 Q42 8 42 10 L42 36 Q42 38 40 38 L24 38 Z" fill={`url(#${g2})`} />
      {/* Spine */}
      <line x1="24" y1="8" x2="24" y2="38" stroke="#b8a0d0" strokeWidth="1.5" />
      {/* Text lines left */}
      <line x1="10" y1="15" x2="21" y2="15" stroke="#b8a0d0" strokeWidth="0.9" strokeLinecap="round" opacity="0.4" />
      <line x1="10" y1="20" x2="19" y2="20" stroke="#b8a0d0" strokeWidth="0.9" strokeLinecap="round" opacity="0.35" />
      <line x1="10" y1="25" x2="21" y2="25" stroke="#b8a0d0" strokeWidth="0.9" strokeLinecap="round" opacity="0.3" />
      {/* Text lines right */}
      <line x1="27" y1="15" x2="38" y2="15" stroke="#b8a0d0" strokeWidth="0.9" strokeLinecap="round" opacity="0.4" />
      <line x1="27" y1="20" x2="36" y2="20" stroke="#b8a0d0" strokeWidth="0.9" strokeLinecap="round" opacity="0.35" />
      <line x1="27" y1="25" x2="38" y2="25" stroke="#b8a0d0" strokeWidth="0.9" strokeLinecap="round" opacity="0.3" />
      {/* Floating sakura petal */}
      <ellipse cx="35" cy="5" rx="4" ry="2.5" transform="rotate(-30 35 5)" fill={`url(#${g3})`} opacity="0.7" />
      {/* Top highlight */}
      <path d="M6 10 Q6 8 8 8 L24 8 L24 16 L6 16 Z" fill="white" opacity="0.15" />
      <path d="M24 8 L40 8 Q42 8 42 10 L42 16 L24 16 Z" fill="white" opacity="0.2" />
    </Svg>
  );
}

function ListeningIcon({ size }: { size: number }) {
  const g1 = gid(), g2 = gid();
  return (
    <Svg size={size}>
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#88d4c8" />
          <stop offset="100%" stopColor="#5ab8a8" />
        </linearGradient>
        <linearGradient id={g2} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a0e8dc" />
          <stop offset="100%" stopColor="#70c8b8" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="43" rx="13" ry="2.5" fill="#5ab8a8" opacity="0.15" />
      {/* Headband */}
      <path d="M10 22 Q10 8 24 8 Q38 8 38 22" stroke={`url(#${g1})`} strokeWidth="4" strokeLinecap="round" fill="none" />
      {/* Left ear cup */}
      <rect x="6" y="20" width="10" height="14" rx="5" fill={`url(#${g1})`} />
      <rect x="7" y="21" width="8" height="5" rx="4" fill="white" opacity="0.25" />
      {/* Right ear cup */}
      <rect x="32" y="20" width="10" height="14" rx="5" fill={`url(#${g1})`} />
      <rect x="33" y="21" width="8" height="5" rx="4" fill="white" opacity="0.25" />
      {/* Cushion detail */}
      <rect x="7" y="22" width="8" height="10" rx="4" stroke="#4aa898" strokeWidth="0.8" fill="none" opacity="0.4" />
      <rect x="33" y="22" width="8" height="10" rx="4" stroke="#4aa898" strokeWidth="0.8" fill="none" opacity="0.4" />
      {/* Sound waves */}
      <path d="M20 25 Q18 27 20 29" stroke={`url(#${g2})`} strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.5" />
      <path d="M28 25 Q30 27 28 29" stroke={`url(#${g2})`} strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.5" />
      <path d="M22 23 Q19 27 22 31" stroke={`url(#${g2})`} strokeWidth="1" strokeLinecap="round" fill="none" opacity="0.3" />
      <path d="M26 23 Q29 27 26 31" stroke={`url(#${g2})`} strokeWidth="1" strokeLinecap="round" fill="none" opacity="0.3" />
      {/* Top highlight */}
      <path d="M14 12 Q24 6 34 12" stroke="white" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.2" />
    </Svg>
  );
}

function QuizIcon({ size }: { size: number }) {
  const g1 = gid(), g2 = gid(), g3 = gid();
  return (
    <Svg size={size}>
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e8899e" />
          <stop offset="100%" stopColor="#d45878" />
        </linearGradient>
        <linearGradient id={g2} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f0c870" />
          <stop offset="100%" stopColor="#d4a838" />
        </linearGradient>
        <radialGradient id={g3} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff90b0" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#ff90b0" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Sakura glow behind */}
      <circle cx="24" cy="24" r="18" fill={`url(#${g3})`} />
      <ellipse cx="24" cy="43" rx="12" ry="2" fill="#d45878" opacity="0.12" />
      {/* Pen 1 (left-to-right) */}
      <rect x="6" y="20" width="30" height="5" rx="2.5" fill={`url(#${g1})`} transform="rotate(-45 21 22)" />
      <polygon points="34,30 38,38 30,34" fill={`url(#${g1})`} transform="rotate(-45 34 34)" />
      {/* Pen 2 (right-to-left) */}
      <rect x="12" y="20" width="30" height="5" rx="2.5" fill={`url(#${g2})`} transform="rotate(45 27 22)" />
      <polygon points="14,30 10,38 18,34" fill={`url(#${g2})`} transform="rotate(45 14 34)" />
      {/* Cross point sparkle */}
      <circle cx="24" cy="22" r="3" fill="white" opacity="0.5" />
      <circle cx="24" cy="22" r="1.5" fill="white" opacity="0.8" />
      {/* Highlight streaks */}
      <line x1="15" y1="14" x2="17" y2="16" stroke="white" strokeWidth="1" strokeLinecap="round" opacity="0.4" />
      <line x1="31" y1="14" x2="29" y2="16" stroke="white" strokeWidth="1" strokeLinecap="round" opacity="0.4" />
    </Svg>
  );
}

function TextbookIcon({ size }: { size: number }) {
  const g1 = gid(), g2 = gid(), g3 = gid();
  return (
    <Svg size={size}>
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a8d8a0" />
          <stop offset="100%" stopColor="#78b870" />
        </linearGradient>
        <linearGradient id={g2} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#faf3e6" />
          <stop offset="100%" stopColor="#e8d5b7" />
        </linearGradient>
        <linearGradient id={g3} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f0c870" />
          <stop offset="100%" stopColor="#d4a838" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="43" rx="14" ry="2.5" fill="#78b870" opacity="0.15" />
      {/* Bottom book */}
      <rect x="8" y="16" width="28" height="24" rx="3" fill={`url(#${g1})`} />
      <rect x="8" y="16" width="28" height="6" rx="3" fill="white" opacity="0.2" />
      {/* Middle book */}
      <rect x="10" y="10" width="28" height="24" rx="3" fill={`url(#${g2})`} />
      <rect x="10" y="10" width="28" height="6" rx="3" fill="white" opacity="0.2" />
      {/* Top book */}
      <rect x="12" y="5" width="28" height="24" rx="3" fill={`url(#${g1})`} />
      <rect x="12" y="5" width="28" height="7" rx="3" fill="white" opacity="0.2" />
      {/* Bookmark */}
      <path d="M33 5 L33 16 L35.5 13.5 L38 16 L38 5" fill={`url(#${g3})`} />
      {/* Page lines on top book */}
      <line x1="16" y1="16" x2="36" y2="16" stroke="#5a9850" strokeWidth="0.8" strokeLinecap="round" opacity="0.3" />
      <line x1="16" y1="20" x2="32" y2="20" stroke="#5a9850" strokeWidth="0.8" strokeLinecap="round" opacity="0.25" />
      {/* Spine details */}
      <line x1="12" y1="7" x2="12" y2="29" stroke="#5a9850" strokeWidth="1" strokeLinecap="round" opacity="0.3" />
      <line x1="10" y1="12" x2="10" y2="34" stroke="#c8a87a" strokeWidth="1" strokeLinecap="round" opacity="0.25" />
    </Svg>
  );
}

function HeartIcon({ size }: { size: number }) {
  const g1 = gid();
  return (
    <Svg size={size}>
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff7090" />
          <stop offset="100%" stopColor="#d84060" />
        </linearGradient>
      </defs>
      <path d="M24 40 C12 30 4 22 4 15 Q4 6 12 6 Q18 6 24 14 Q30 6 36 6 Q44 6 44 15 C44 22 36 30 24 40Z" fill={`url(#${g1})`} />
      <ellipse cx="16" cy="14" rx="6" ry="4" fill="white" opacity="0.3" transform="rotate(-20 16 14)" />
    </Svg>
  );
}

function HeartCrackIcon({ size }: { size: number }) {
  const g1 = gid();
  return (
    <Svg size={size}>
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b0a0a0" />
          <stop offset="100%" stopColor="#887878" />
        </linearGradient>
      </defs>
      <path d="M24 40 C12 30 4 22 4 15 Q4 6 12 6 Q18 6 24 14 Q30 6 36 6 Q44 6 44 15 C44 22 36 30 24 40Z" fill={`url(#${g1})`} />
      <path d="M24 14 L22 20 L26 23 L22 28 L24 34" stroke="#605050" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <ellipse cx="16" cy="14" rx="5" ry="3" fill="white" opacity="0.15" transform="rotate(-20 16 14)" />
    </Svg>
  );
}

function StarIcon({ size }: { size: number }) {
  const g1 = gid();
  return (
    <Svg size={size}>
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffd860" />
          <stop offset="100%" stopColor="#e8a820" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="42" rx="10" ry="2" fill="#d4a020" opacity="0.15" />
      <polygon points="24,4 29,17 44,17 32,26 36,40 24,32 12,40 16,26 4,17 19,17" fill={`url(#${g1})`} />
      <polygon points="24,4 29,17 44,17 32,26 36,40 24,32 12,40 16,26 4,17 19,17" fill="white" opacity="0.15" clipPath="inset(0 0 50% 0)" />
      <circle cx="20" cy="17" r="2" fill="white" opacity="0.4" />
    </Svg>
  );
}

function FlameIcon({ size }: { size: number }) {
  const g1 = gid(), g2 = gid();
  return (
    <Svg size={size}>
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff9050" />
          <stop offset="50%" stopColor="#ff6848" />
          <stop offset="100%" stopColor="#e84870" />
        </linearGradient>
        <linearGradient id={g2} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffd060" />
          <stop offset="100%" stopColor="#ffb040" />
        </linearGradient>
      </defs>
      {/* Outer flame */}
      <path d="M24 4 Q32 14 36 22 Q40 32 32 40 Q28 44 24 44 Q20 44 16 40 Q8 32 12 22 Q16 14 24 4Z" fill={`url(#${g1})`} />
      {/* Inner flame */}
      <path d="M24 16 Q28 22 30 28 Q32 34 28 38 Q26 40 24 40 Q22 40 20 38 Q16 34 18 28 Q20 22 24 16Z" fill={`url(#${g2})`} />
      {/* Highlight */}
      <ellipse cx="20" cy="18" rx="4" ry="6" fill="white" opacity="0.2" transform="rotate(-10 20 18)" />
    </Svg>
  );
}

function ZapIcon({ size }: { size: number }) {
  const g1 = gid();
  return (
    <Svg size={size}>
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffd860" />
          <stop offset="100%" stopColor="#e8a020" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="43" rx="8" ry="2" fill="#d4a020" opacity="0.12" />
      <polygon points="28,2 12,22 22,22 18,46 36,24 26,24" fill={`url(#${g1})`} />
      <polygon points="28,2 12,22 22,22 18,46 36,24 26,24" fill="white" opacity="0.15" clipPath="inset(0 50% 50% 0)" />
    </Svg>
  );
}

function TargetIcon({ size }: { size: number }) {
  const g1 = gid();
  return (
    <Svg size={size}>
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e8899e" />
          <stop offset="100%" stopColor="#d45878" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="20" fill="#faf0f2" />
      <circle cx="24" cy="24" r="20" stroke="#f0d0d8" strokeWidth="1.5" fill="none" />
      <circle cx="24" cy="24" r="14" fill="#f8e0e8" />
      <circle cx="24" cy="24" r="14" stroke="#e8a0b0" strokeWidth="1" fill="none" />
      <circle cx="24" cy="24" r="8" fill="#f0c0d0" />
      <circle cx="24" cy="24" r="4" fill={`url(#${g1})`} />
      <ellipse cx="20" cy="18" rx="5" ry="3" fill="white" opacity="0.2" transform="rotate(-20 20 18)" />
    </Svg>
  );
}

function TimerIcon({ size }: { size: number }) {
  const g1 = gid(), g2 = gid();
  return (
    <Svg size={size}>
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#faf3e6" />
          <stop offset="100%" stopColor="#e8d5b7" />
        </linearGradient>
        <linearGradient id={g2} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#60c0b0" />
          <stop offset="100%" stopColor="#40a898" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="43" rx="13" ry="2" fill="#c8a87a" opacity="0.12" />
      {/* Clock body */}
      <circle cx="24" cy="25" r="18" fill={`url(#${g1})`} />
      <circle cx="24" cy="25" r="18" stroke="#d4b896" strokeWidth="2" fill="none" />
      {/* Top button */}
      <rect x="21" y="3" width="6" height="5" rx="2" fill="#d4b896" />
      {/* Clock hand */}
      <line x1="24" y1="25" x2="24" y2="14" stroke={`url(#${g2})`} strokeWidth="2.5" strokeLinecap="round" />
      <line x1="24" y1="25" x2="32" y2="28" stroke={`url(#${g2})`} strokeWidth="2" strokeLinecap="round" />
      {/* Center dot */}
      <circle cx="24" cy="25" r="2.5" fill={`url(#${g2})`} />
      <circle cx="24" cy="25" r="1" fill="white" opacity="0.6" />
      {/* Hour marks */}
      {[0, 90, 180, 270].map(a => (
        <line key={a} x1="24" y1="10" x2="24" y2="12" stroke="#c8a87a" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" transform={`rotate(${a} 24 25)`} />
      ))}
      {/* Highlight */}
      <ellipse cx="20" cy="16" rx="8" ry="5" fill="white" opacity="0.2" />
    </Svg>
  );
}

function CheckIcon({ size }: { size: number }) {
  const g1 = gid();
  return (
    <Svg size={size}>
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#78d090" />
          <stop offset="100%" stopColor="#50b068" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="20" fill={`url(#${g1})`} />
      <ellipse cx="20" cy="16" rx="8" ry="5" fill="white" opacity="0.2" />
      <polyline points="14,24 22,32 34,16" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

function LockIcon({ size }: { size: number }) {
  const g1 = gid();
  return (
    <Svg size={size}>
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c0b0a0" />
          <stop offset="100%" stopColor="#a09080" />
        </linearGradient>
      </defs>
      <rect x="10" y="20" width="28" height="22" rx="5" fill={`url(#${g1})`} />
      <rect x="10" y="20" width="28" height="6" rx="5" fill="white" opacity="0.2" />
      <path d="M16 20 L16 14 Q16 6 24 6 Q32 6 32 14 L32 20" stroke="#a09080" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <circle cx="24" cy="32" r="3" fill="#786858" />
      <rect x="23" y="32" width="2" height="5" rx="1" fill="#786858" />
    </Svg>
  );
}

function XpIcon({ size }: { size: number }) {
  const g1 = gid();
  return (
    <Svg size={size}>
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor="#ffd860" />
          <stop offset="100%" stopColor="#e8a020" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="43" rx="8" ry="2" fill="#d4a020" opacity="0.12" />
      {/* Crystal/bolt shape */}
      <polygon points="24,2 34,16 30,18 36,34 24,44 12,34 18,18 14,16" fill={`url(#${g1})`} />
      <polygon points="24,2 34,16 30,18 24,20" fill="white" opacity="0.2" />
      <circle cx="22" cy="14" r="2" fill="white" opacity="0.4" />
    </Svg>
  );
}

function SakuraIcon({ size }: { size: number }) {
  const g1 = gid();
  return (
    <Svg size={size}>
      <defs>
        <radialGradient id={g1} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffc0d0" />
          <stop offset="100%" stopColor="#e88098" />
        </radialGradient>
      </defs>
      {[0, 72, 144, 216, 288].map(a => (
        <ellipse key={a} cx="24" cy="14" rx="5" ry="10" fill={`url(#${g1})`} transform={`rotate(${a} 24 24)`} />
      ))}
      <circle cx="24" cy="24" r="4" fill="#ffd0d8" />
      <circle cx="24" cy="24" r="2" fill="#e8a0b0" />
    </Svg>
  );
}

function ToriiIcon({ size }: { size: number }) {
  const g1 = gid();
  return (
    <Svg size={size}>
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e86050" />
          <stop offset="100%" stopColor="#c84040" />
        </linearGradient>
      </defs>
      <rect x="12" y="14" width="4" height="30" rx="1.5" fill={`url(#${g1})`} />
      <rect x="32" y="14" width="4" height="30" rx="1.5" fill={`url(#${g1})`} />
      <rect x="8" y="10" width="32" height="5" rx="2" fill={`url(#${g1})`} />
      <rect x="10" y="18" width="28" height="3.5" rx="1.5" fill={`url(#${g1})`} />
      <rect x="8" y="10" width="32" height="2" rx="2" fill="white" opacity="0.25" />
      <path d="M6 10 Q24 4 42 10" stroke={`url(#${g1})`} strokeWidth="3" fill="none" strokeLinecap="round" />
    </Svg>
  );
}

/* ── Small utility icons (just colored Lucide) ── */
function LucideFallback({ name, size, style }: { name: string; size: number; style?: React.CSSProperties }) {
  const Icon = (LucideIcons as any)[name];
  if (!Icon) return null;
  return <Icon size={size} strokeWidth={1.75} style={style} />;
}

/* ════════════════════════════════════════════
   ICON REGISTRY
   ════════════════════════════════════════════ */
const ILLUSTRATED_ICONS: Record<string, React.FC<{ size: number }>> = {
  vocab: VocabIcon,
  kanji: KanjiIcon,
  grammar: GrammarIcon,
  reading: ReadingIcon,
  listening: ListeningIcon,
  quiz: QuizIcon,
  textbook: TextbookIcon,
  heart: HeartIcon,
  heartCrack: HeartCrackIcon,
  star: StarIcon,
  flame: FlameIcon,
  zap: ZapIcon,
  target: TargetIcon,
  timer: TimerIcon,
  check: CheckIcon,
  lock: LockIcon,
  xp: XpIcon,
  sakura: SakuraIcon,
  torii: ToriiIcon,
};

/* ═══ Lucide aliases for convenience ═══ */
const LUCIDE_ALIASES: Record<string, string> = {
  bot: 'BotMessageSquare',
  settings: 'Settings2',
  rocket: 'Rocket',
  coffee: 'Coffee',
  sparkles: 'Sparkles',
  lightbulb: 'Lightbulb',
  brain: 'Brain',
  flask: 'FlaskConical',
  coins: 'Coins',
  leaf: 'Leaf',
  pen: 'PenTool',
  book: 'BookMarked',
  headphones: 'Headphones',
  trophy: 'Trophy',
  sword: 'Swords',
  chart: 'TrendingUp',
  scroll: 'ScrollText',
};

/* ════════════════════════════════════════════
   MAIN COMPONENT
   ════════════════════════════════════════════ */
export default function IllustratedIcon({
  name,
  lucide,
  size = 32,
  glow = false,
  active = false,
  animate = 'none',
  className = '',
  style,
}: Props) {
  const animClass = animate !== 'none' ? `ii-animate-${animate}` : '';
  const glowClass = glow ? 'ii-glow' : '';
  const activeClass = active ? 'ii-active' : '';
  const classes = `illustrated-icon ${glowClass} ${activeClass} ${animClass} ${className}`.trim();

  // 1. Check if it's a hand-crafted illustrated icon
  if (name && ILLUSTRATED_ICONS[name]) {
    const IconComponent = ILLUSTRATED_ICONS[name];
    return (
      <span className={classes} style={{ display: 'inline-flex', lineHeight: 0, ...style }}>
        <IconComponent size={size} />
      </span>
    );
  }

  // 2. Check if it's a named alias → Lucide
  if (name && LUCIDE_ALIASES[name]) {
    return (
      <span className={classes} style={{ display: 'inline-flex', lineHeight: 0, ...style }}>
        <LucideFallback name={LUCIDE_ALIASES[name]} size={size} />
      </span>
    );
  }

  // 3. Direct Lucide fallback
  if (lucide) {
    return (
      <span className={classes} style={{ display: 'inline-flex', lineHeight: 0, ...style }}>
        <LucideFallback name={String(lucide)} size={size} />
      </span>
    );
  }

  return null;
}
