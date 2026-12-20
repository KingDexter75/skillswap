import { cx } from '@/lib/format';

export const StudentIllustration = ({ className, variant = 'light' }: { className?: string; variant?: 'light' | 'dark' }) => {
  const blob = variant === 'dark' ? '#312e81' : '#ede9fe';
  const blob2 = variant === 'dark' ? '#4c1d95' : '#ddd6fe';
  return (
    <svg viewBox="0 0 480 420" className={cx('h-auto w-full', className)} role="img" aria-label="Illustration d'un étudiant travaillant sur son ordinateur portable">
      <ellipse cx="240" cy="215" rx="205" ry="185" fill={blob} />
      <circle cx="395" cy="95" r="38" fill={blob2} />
      <circle cx="80" cy="320" r="24" fill={blob2} />

      <rect x="62" y="130" width="96" height="8" rx="4" fill="#c4b5fd" />
      <rect x="70" y="92" width="14" height="38" rx="2" fill="#5b21b6" />
      <rect x="86" y="98" width="12" height="32" rx="2" fill="#f59e0b" />
      <rect x="100" y="88" width="16" height="42" rx="2" fill="#0ea5e9" />
      <rect x="118" y="100" width="12" height="30" rx="2" fill="#10b981" transform="rotate(8 124 115)" />

      <rect x="150" y="228" width="22" height="120" rx="11" fill="#1e1b4b" />
      <rect x="140" y="300" width="110" height="16" rx="8" fill="#312e81" />
      <rect x="190" y="316" width="10" height="56" fill="#1e1b4b" />
      <rect x="160" y="368" width="70" height="8" rx="4" fill="#1e1b4b" />

      <path d="M205 300 h70 a14 14 0 0 1 14 14 v52 h-24 v-42 h-60 z" fill="#1e293b" />
      <rect x="262" y="360" width="34" height="12" rx="6" fill="#0f172a" />

      <path d="M180 220 q0 -48 48 -48 h12 q46 0 46 48 v86 h-106 z" fill="#6d28d9" />
      <path d="M214 176 l18 22 l18 -22" fill="none" stroke="#ede9fe" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />

      <path d="M270 210 q30 16 44 58" fill="none" stroke="#5b21b6" strokeWidth="22" strokeLinecap="round" />
      <circle cx="316" cy="270" r="11" fill="#8d5524" />

      <rect x="224" y="150" width="20" height="26" rx="8" fill="#7a4520" />
      <circle cx="234" cy="128" r="30" fill="#8d5524" />
      <path d="M204 124 q0 -36 34 -36 q30 0 32 30 q-14 -10 -30 -8 q-20 2 -36 14 z" fill="#111827" />
      <circle cx="246" cy="130" r="3" fill="#111827" />
      <path d="M242 142 q6 4 12 0" fill="none" stroke="#111827" strokeWidth="2.5" strokeLinecap="round" />

      <rect x="250" y="276" width="190" height="12" rx="6" fill="#334155" />
      <rect x="420" y="288" width="10" height="90" fill="#334155" />

      <path d="M300 276 l18 -72 h104 l-18 72 z" fill="#0f172a" />
      <path d="M306 272 l16 -62 h92 l-16 62 z" fill="#1e1b4b" />
      <circle cx="362" cy="240" r="9" fill="#a78bfa" />
      <path d="M357 240 l4 4 l6 -8" fill="none" stroke="#1e1b4b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="290" y="272" width="80" height="6" rx="3" fill="#475569" />

      <rect x="400" y="252" width="20" height="24" rx="4" fill="#f59e0b" />
      <path d="M420 258 q10 0 10 8 q0 8 -10 8" fill="none" stroke="#f59e0b" strokeWidth="4" />

      <rect x="40" y="350" width="34" height="30" rx="6" fill="#5b21b6" />
      <path d="M57 350 q-26 -30 -10 -60 q14 26 10 60 z" fill="#10b981" />
      <path d="M57 350 q20 -34 34 -40 q-4 30 -34 40 z" fill="#059669" />
    </svg>
  );
};
