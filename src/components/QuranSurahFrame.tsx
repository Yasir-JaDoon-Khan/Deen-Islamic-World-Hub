import React, { useId } from 'react';
import { Bookmark, MessageCircle } from 'lucide-react';
import { BookmarkItem, CompanionMode } from '../types';

export interface FrameAyahItem {
  numberInSurah: number;
  arabic: string;
  translation: string;
  transliteration: string;
}

export interface FrameSurahMeta {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan';
}

interface QuranSurahFrameProps {
  meta: FrameSurahMeta;
  ayahs: FrameAyahItem[];
  arabicClass: string;
  showTranslit: boolean;
  showTranslation: boolean;
  selectedAyahNumber: number | null;
  onSelectAyah: (ayahNumber: number) => void;
  bookmarks: BookmarkItem[];
  onToggleBookmark: (item: Omit<BookmarkItem, 'savedAt'>) => void;
  onAskAi: (prompt: string, mode: CompanionMode) => void;
  stripLeadingBismillah: (text: string, surahNumber: number, ayahNumber: number) => string;
  toArabicDigits: (num: number) => string;
}

const GoldDiamond: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 28 28"
    className={className}
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M14 2L17.6 10.4L26 14L17.6 17.6L14 26L10.4 17.6L2 14L10.4 10.4L14 2Z"
      fill="#072B26"
      stroke="#E6C574"
      strokeWidth="1.6"
    />
    <path
      d="M14 7.5L16 12L20.5 14L16 16L14 20.5L12 16L7.5 14L12 12L14 7.5Z"
      fill="#F2D78E"
    />
  </svg>
);

const VerseMedallion: React.FC<{ numLabel: string; uid: string }> = ({ numLabel, uid }) => (
  <div
    aria-hidden="true"
    className="relative w-9 h-9 sm:w-11 sm:h-11 shrink-0 flex items-center justify-center"
  >
    <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-[0_0_8px_rgba(226,194,126,0.28)]">
      <defs>
        <linearGradient id={`${uid}-mg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FCE9AE" />
          <stop offset="50%" stopColor="#D8AF52" />
          <stop offset="100%" stopColor="#A97F2E" />
        </linearGradient>
      </defs>
      {/* 8-lobed scalloped Islamic seal */}
      <path
        d="M24 3 C27.2 3,29.5 6.4,32.5 7.4 C35.5 8.4,39.2 6.8,41.4 9.0 C43.6 11.2,42 14.9,43 17.9 C44 20.9,47 22.8,47 24 C47 25.2,44 27.1,43 30.1 C42 33.1,43.6 36.8,41.4 39.0 C39.2 41.2,35.5 39.6,32.5 40.6 C29.5 41.6,27.2 45,24 45 C20.8 45,18.5 41.6,15.5 40.6 C12.5 39.6,8.8 41.2,6.6 39.0 C4.4 36.8,6 33.1,5 30.1 C4 27.1,1 25.2,1 24 C1 22.8,4 20.9,5 17.9 C6 14.9,4.4 11.2,6.6 9.0 C8.8 6.8,12.5 8.4,15.5 7.4 C18.5 6.4,20.8 3,24 3 Z"
        fill="#062621"
        stroke={`url(#${uid}-mg)`}
        strokeWidth="2.3"
      />
      <circle
        cx="24"
        cy="24"
        r="15.5"
        fill="none"
        stroke="#E2C27E"
        strokeOpacity="0.45"
        strokeWidth="0.9"
      />
    </svg>
    <span className="font-arabic absolute inset-0 flex items-center justify-center text-[15px] sm:text-[18px] font-bold text-[#FCF3D4] leading-none pt-0.5 tabular-nums">
      {numLabel}
    </span>
  </div>
);

const HangingLantern: React.FC<{ className?: string; cordHeight?: number; uid: string }> = ({
  className = '',
  cordHeight = 42,
  uid,
}) => (
  <svg
    viewBox={`0 0 40 ${cordHeight + 62}`}
    className={`pointer-events-none select-none ${className}`}
    fill="none"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id={`${uid}-lg`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FFF5C8" stopOpacity="0.95" />
        <stop offset="55%" stopColor="#E6B84F" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#E6B84F" stopOpacity="0" />
      </radialGradient>
    </defs>
    {/* Glowing halo */}
    <circle cx="20" cy={cordHeight + 33} r="19" fill={`url(#${uid}-lg)`} />
    {/* Chain */}
    <line
      x1="20"
      y1="0"
      x2="20"
      y2={cordHeight}
      stroke="#E6C574"
      strokeWidth="1.2"
      strokeDasharray="2.5 2"
    />
    {/* Cap */}
    <path
      d={`M15 ${cordHeight + 10} Q20 ${cordHeight} 25 ${cordHeight + 10} Z`}
      fill="#D7AE52"
      stroke="#F7E2A5"
      strokeWidth="0.9"
    />
    <rect x="13" y={cordHeight + 10} width="14" height="3" rx="1.2" fill="#E8C776" />
    {/* Glass body */}
    <path
      d={`M13 ${cordHeight + 13} L10 ${cordHeight + 24} L10 ${cordHeight + 43} L14 ${cordHeight + 50} L26 ${cordHeight + 50} L30 ${cordHeight + 43} L30 ${cordHeight + 24} L27 ${cordHeight + 13} Z`}
      fill="#FCEBA9"
      fillOpacity="0.88"
      stroke="#C99B3B"
      strokeWidth="1.3"
    />
    {/* Lattice ribs */}
    <path
      d={`M16 ${cordHeight + 13} L14 ${cordHeight + 49} M24 ${cordHeight + 13} L26 ${cordHeight + 49} M20 ${cordHeight + 13} L20 ${cordHeight + 50}`}
      stroke="#9E7324"
      strokeWidth="0.9"
      strokeOpacity="0.7"
    />
    {/* Inner flame */}
    <ellipse cx="20" cy={cordHeight + 34} rx="3.2" ry="5.5" fill="#FFFDF0" />
    {/* Base finial */}
    <path
      d={`M13 ${cordHeight + 50} Q20 ${cordHeight + 59} 27 ${cordHeight + 50} Z`}
      fill="#C99B3B"
    />
    <circle cx="20" cy={cordHeight + 57.5} r="2" fill="#F2D78E" />
  </svg>
);

const StarFieldDots: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 overflow-hidden rounded-[26px]"
    style={{
      backgroundImage: [
        'radial-gradient(1.4px 1.4px at 8% 6%, rgba(252,238,195,0.85) 50%, transparent 100%)',
        'radial-gradient(1px 1px at 18% 12%, rgba(255,255,255,0.7) 50%, transparent 100%)',
        'radial-gradient(1.6px 1.6px at 31% 4%, rgba(252,238,195,0.9) 50%, transparent 100%)',
        'radial-gradient(1.2px 1.2px at 72% 5%, rgba(255,255,255,0.8) 50%, transparent 100%)',
        'radial-gradient(1.5px 1.5px at 85% 11%, rgba(252,238,195,0.85) 50%, transparent 100%)',
        'radial-gradient(1px 1px at 93% 6%, rgba(255,255,255,0.75) 50%, transparent 100%)',
        'radial-gradient(1.2px 1.2px at 12% 24%, rgba(252,238,195,0.5) 50%, transparent 100%)',
        'radial-gradient(1px 1px at 88% 28%, rgba(255,255,255,0.45) 50%, transparent 100%)',
        'radial-gradient(1.1px 1.1px at 6% 48%, rgba(252,238,195,0.38) 50%, transparent 100%)',
        'radial-gradient(1.1px 1.1px at 95% 56%, rgba(252,238,195,0.35) 50%, transparent 100%)',
      ].join(','),
    }}
  />
);

const OpenBookOrnament: React.FC = () => (
  <div className="flex items-center justify-center gap-2.5 px-4" aria-hidden="true">
    <div className="h-[1.5px] flex-1 max-w-[96px] bg-gradient-to-r from-transparent via-[#E2C27E] to-[#F7E2A5]" />
    <span className="w-2 h-2 rotate-45 bg-[#F2D78E] inline-block shrink-0" />
    <svg viewBox="0 0 64 36" className="w-12 h-7 sm:w-14 sm:h-8 shrink-0" fill="none">
      {/* Left pages */}
      <path
        d="M32 29 C23 23,12 23,4 26 L7 8 C15 5,25 7,32 13 Z"
        fill="#FCECC0"
        stroke="#C5983B"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Right pages */}
      <path
        d="M32 29 C41 23,52 23,60 26 L57 8 C49 5,39 7,32 13 Z"
        fill="#F6DF9C"
        stroke="#C5983B"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Outer cover base */}
      <path
        d="M3 26 L3 30 C13 27,23 27,32 33 C41 27,51 27,61 30 L61 26"
        stroke="#B3832D"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Page text hints */}
      <path
        d="M12 13 Q20 12 27 16 M11 18 Q19 17 26 20 M52 13 Q44 12 37 16 M53 18 Q45 17 38 20"
        stroke="#A4792B"
        strokeWidth="1"
        strokeOpacity="0.6"
        strokeLinecap="round"
      />
      <line x1="32" y1="13" x2="32" y2="30" stroke="#A4792B" strokeWidth="1.4" />
    </svg>
    <span className="w-2 h-2 rotate-45 bg-[#F2D78E] inline-block shrink-0" />
    <div className="h-[1.5px] flex-1 max-w-[96px] bg-gradient-to-l from-transparent via-[#E2C27E] to-[#F7E2A5]" />
  </div>
);

const MosqueSkylineFooter: React.FC<{ uid: string }> = ({ uid }) => (
  <svg
    viewBox="0 0 800 135"
    preserveAspectRatio="xMidYMax slice"
    className="pointer-events-none select-none w-full h-24 sm:h-32 block"
    fill="none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0B3E36" stopOpacity="0" />
        <stop offset="65%" stopColor="#0E4A40" stopOpacity="0.5" />
        <stop offset="100%" stopColor="#041915" stopOpacity="0.98" />
      </linearGradient>
      <radialGradient id={`${uid}-glow`} cx="50%" cy="88%" r="48%">
        <stop offset="0%" stopColor="#E6C574" stopOpacity="0.28" />
        <stop offset="65%" stopColor="#1D6E60" stopOpacity="0.1" />
        <stop offset="100%" stopColor="#062621" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width="800" height="135" fill={`url(#${uid}-sky)`} />
    <rect width="800" height="135" fill={`url(#${uid}-glow)`} />

    {/* Outer left & right minarets */}
    {[78, 178, 622, 722].map((mx, i) => {
      const tall = i === 1 || i === 2;
      const topY = tall ? 20 : 34;
      return (
        <g key={mx}>
          <rect x={mx - 5} y={topY + 18} width="10" height={117 - topY} fill="#062420" stroke="#D9B566" strokeOpacity="0.55" strokeWidth="1" />
          <path d={`M${mx - 8} ${topY + 32} L${mx + 8} ${topY + 32}`} stroke="#E2C27E" strokeWidth="1.5" strokeOpacity="0.7" />
          <path d={`M${mx - 7} ${topY + 18} Q${mx} ${topY + 2} ${mx + 7} ${topY + 18} Z`} fill="#0A3A33" stroke="#E2C27E" strokeOpacity="0.65" strokeWidth="1" />
          <line x1={mx} y1={topY - 6} x2={mx} y2={topY + 6} stroke="#F2D78E" strokeWidth="1.2" />
          <circle cx={mx} cy={topY - 8} r="2" fill="#F2D78E" />
          <rect x={mx - 2} y={topY + 21} width="4" height="6" rx="2" fill="#FBE39E" fillOpacity="0.85" />
        </g>
      );
    })}

    {/* Side domes */}
    {[248, 314, 486, 552].map((dx, i) => {
      const r = i === 1 || i === 2 ? 26 : 19;
      const baseY = 90;
      return (
        <g key={dx}>
          <path
            d={`M${dx - r} ${baseY} Q${dx - r} ${baseY - r - 12} ${dx} ${baseY - r - 18} Q${dx + r} ${baseY - r - 12} ${dx + r} ${baseY} Z`}
            fill="#072B26"
            stroke="#D9B566"
            strokeOpacity="0.5"
            strokeWidth="1"
          />
          <line x1={dx} y1={baseY - r - 25} x2={dx} y2={baseY - r - 18} stroke="#F2D78E" strokeWidth="1" />
        </g>
      );
    })}

    {/* Central Grand Dome */}
    <path
      d="M342 88 Q342 36 400 22 Q458 36 458 88 Z"
      fill="#08322C"
      stroke="#E6C574"
      strokeOpacity="0.78"
      strokeWidth="1.4"
    />
    <line x1="400" y1="8" x2="400" y2="23" stroke="#F5DC9B" strokeWidth="1.6" />
    <circle cx="400" cy="7" r="3" fill="#F5DC9B" />

    {/* Main prayer hall base */}
    <rect x="115" y="88" width="570" height="47" fill="#051E1A" stroke="#D9B566" strokeOpacity="0.4" strokeWidth="1" />
    {/* Warm glowing arched windows */}
    {[140, 168, 210, 238, 266, 302, 330, 470, 498, 534, 562, 590, 632, 660].map((wx) => (
      <path
        key={wx}
        d={`M${wx - 5} 126 L${wx - 5} 109 Q${wx} 101 ${wx + 5} 109 L${wx + 5} 126 Z`}
        fill="#F6D680"
        fillOpacity="0.62"
      />
    ))}
    {/* Central glowing arched entrance */}
    <path
      d="M376 135 L376 105 Q400 84 424 105 L424 135 Z"
      fill="#FCE9A7"
      fillOpacity="0.85"
      stroke="#D9B566"
      strokeWidth="1.3"
    />
    <path
      d="M385 135 L385 111 Q400 96 415 111 L415 135 Z"
      fill="#FFF6D6"
      fillOpacity="0.9"
    />
    {/* Ground shimmer reflection */}
    <rect x="0" y="130" width="800" height="5" fill="#031310" />
    <rect x="330" y="131" width="140" height="2" fill="#F2D78E" fillOpacity="0.35" />
  </svg>
);

export const QuranSurahFrame: React.FC<QuranSurahFrameProps> = ({
  meta,
  ayahs,
  arabicClass,
  showTranslit,
  showTranslation,
  selectedAyahNumber,
  onSelectAyah,
  bookmarks,
  onToggleBookmark,
  onAskAi,
  stripLeadingBismillah,
  toArabicDigits,
}) => {
  const uid = useId().replace(/:/g, '');
  const cleanArabicTitle = meta.name?.trim() || `سُورَةُ ${meta.number}`;

  return (
    <div className="relative max-w-3xl mx-auto overflow-hidden rounded-[26px] bg-gradient-to-b from-[#041A16] via-[#09362F] to-[#041814] shadow-[0_24px_64px_-24px_rgba(4,26,22,0.72)] border border-[#D9B566]/35">
      {/* Subtle atmospheric glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 left-4 w-44 h-44 rounded-full bg-[#F5DC9B]/14 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-4 right-0 w-40 h-40 rounded-full bg-[#E2C27E]/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-24 h-64 bg-radial from-[#15695A]/25 to-transparent"
      />

      <StarFieldDots />

      {/* Crescent Moon (top-left) */}
      <svg
        viewBox="0 0 64 64"
        className="pointer-events-none select-none absolute top-4 left-7 sm:left-14 w-11 h-11 sm:w-14 sm:h-14 drop-shadow-[0_0_16px_rgba(249,224,148,0.65)] z-10"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M42 10 A23 23 0 1 0 54 44 A18.5 18.5 0 1 1 42 10 Z"
          fill="#FCE8A6"
        />
      </svg>

      {/* Decorative Hanging Lanterns */}
      <HangingLantern
        uid={`${uid}-l1`}
        cordHeight={50}
        className="hidden sm:block absolute top-0 left-3 w-9 z-10"
      />
      <HangingLantern
        uid={`${uid}-l2`}
        cordHeight={34}
        className="absolute top-0 right-10 sm:right-14 w-7 sm:w-8 z-10"
      />
      <HangingLantern
        uid={`${uid}-l3`}
        cordHeight={60}
        className="hidden sm:block absolute top-0 right-2.5 w-9 z-10"
      />

      {/* Main Arched Content Container */}
      <div className="relative z-10 px-3 sm:px-6 pt-5 sm:pt-7 pb-0">
        {/* Ornate Pointed Arch Header */}
        <div className="relative mx-auto max-w-xl text-center pt-5 pb-3 px-5 sm:px-10">
          {/* SVG Arch Canopy Outline */}
          <svg
            viewBox="0 0 460 120"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`${uid}-ag`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#B88B36" />
                <stop offset="30%" stopColor="#F5DC9B" />
                <stop offset="50%" stopColor="#FFF0C4" />
                <stop offset="70%" stopColor="#F5DC9B" />
                <stop offset="100%" stopColor="#B88B36" />
              </linearGradient>
              <linearGradient id={`${uid}-af`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0C423A" stopOpacity="0.96" />
                <stop offset="100%" stopColor="#072B26" stopOpacity="0.96" />
              </linearGradient>
            </defs>
            <path
              d="M4 120 L4 92 C4 68,52 58,92 42 C142 22,196 22,230 4 C264 22,318 22,368 42 C408 58,456 68,456 92 L456 120 Z"
              fill={`url(#${uid}-af)`}
              stroke={`url(#${uid}-ag)`}
              strokeWidth="3"
            />
            <path
              d="M11 120 L11 94 C11 73,57 64,96 49 C145 30,198 29,230 12 C262 29,315 30,364 49 C403 64,449 73,449 94 L449 120"
              stroke="#E6C574"
              strokeOpacity="0.4"
              strokeWidth="1"
            />
          </svg>

          <div className="relative pt-3 sm:pt-4 pb-1 space-y-1.5">
            <h2
              dir="rtl"
              className="font-arabic text-3xl sm:text-[42px] font-bold leading-tight text-[#F7DC91] drop-shadow-[0_2px_10px_rgba(226,194,126,0.28)]"
            >
              {cleanArabicTitle}
            </h2>
            <OpenBookOrnament />
          </div>
        </div>

        {/* Framed Inner Emerald Sanctuary with Verses */}
        <div className="relative -mt-[2px] rounded-b-[24px] rounded-t-[10px] border-[2px] border-[#DFBC68]/90 bg-gradient-to-b from-[#072B26]/95 via-[#062520]/96 to-[#05201C]/96 shadow-[inset_0_0_32px_rgba(22,115,98,0.22)]">
          {/* Subtle inner gold hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[5px] rounded-b-[19px] rounded-t-[6px] border border-[#E6C574]/22"
          />

          <div className="relative px-3 sm:px-6 pt-3 pb-2">
            {/* Bismillah Header for Surahs other than 1 and 9 */}
            {meta.number !== 1 && meta.number !== 9 && (
              <div className="pt-1 pb-2.5 text-center">
                <p
                  dir="rtl"
                  className="font-arabic text-2xl sm:text-[32px] text-[#F5DC9B] leading-[1.7] drop-shadow-[0_1px_6px_rgba(226,194,126,0.2)]"
                >
                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                </p>
                <div className="mt-2.5 flex items-center justify-center gap-2">
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#DFBC68]/75 to-[#F7E2A5]" />
                  <GoldDiamond className="w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />
                  <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#DFBC68]/75 to-[#F7E2A5]" />
                </div>
              </div>
            )}

            {/* Illuminated Ayat Rows */}
            <div>
              {ayahs.map((ayah, idx) => {
                const bmId = `quran-${meta.number}-${ayah.numberInSurah}`;
                const saved = bookmarks.some((b) => b.id === bmId);
                const displayArabic = stripLeadingBismillah(
                  ayah.arabic,
                  meta.number,
                  ayah.numberInSurah
                );
                const isExpanded = selectedAyahNumber === ayah.numberInSurah;
                const isLast = idx === ayahs.length - 1;

                return (
                  <article key={ayah.numberInSurah}>
                    <div
                      className={`py-3 sm:py-3.5 px-1 sm:px-2 rounded-xl transition-colors ${
                        isExpanded ? 'bg-[#115046]/55' : 'hover:bg-[#0D4038]/35'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 sm:gap-4">
                        {/* Left Ornate Gold Scalloped Arabic-Indic Verse Medallion */}
                        <VerseMedallion
                          uid={`${uid}-v${ayah.numberInSurah}`}
                          numLabel={toArabicDigits(ayah.numberInSurah)}
                        />

                        {/* Center Radiant White Arabic + optional transliteration & meaning */}
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => onSelectAyah(ayah.numberInSurah)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectAyah(ayah.numberInSurah);
                            }
                          }}
                          className="flex-1 min-w-0 text-center space-y-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C574]/60 rounded-lg"
                        >
                          <p
                            dir="rtl"
                            className={`font-arabic text-center text-[#FCFDFC] leading-[1.85] tracking-[0.005em] drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)] ${arabicClass}`}
                          >
                            {displayArabic}
                          </p>

                          {showTranslit && ayah.transliteration && (
                            <p className="text-[12.5px] sm:text-[13.5px] italic text-[#9AD6C6] leading-snug max-w-2xl mx-auto">
                              {ayah.transliteration}
                            </p>
                          )}

                          {showTranslation && ayah.translation && (
                            <p className="text-[12.5px] sm:text-[13.5px] text-[#E1ECE8]/92 leading-snug max-w-2xl mx-auto">
                              {ayah.translation}
                            </p>
                          )}
                        </div>

                        {/* Right Bookmark Action */}
                        <button
                          type="button"
                          onClick={() =>
                            onToggleBookmark({
                              id: bmId,
                              kind: 'verse',
                              title: `${meta.englishName} (${meta.number}:${ayah.numberInSurah})`,
                              arabic: displayArabic,
                              transliteration: ayah.transliteration,
                              content: ayah.translation,
                              source: `Surah ${meta.englishName}`,
                            })
                          }
                          aria-label={saved ? 'Remove bookmark' : 'Bookmark verse'}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#E6C574]/75 hover:text-[#FCE8A6] hover:bg-white/10 shrink-0 cursor-pointer transition-colors"
                        >
                          <Bookmark
                            className={`w-4 h-4 ${
                              saved ? 'fill-[#F5DC9B] text-[#F5DC9B]' : ''
                            }`}
                          />
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="mt-2.5 pt-2.5 border-t border-[#E6C574]/20 flex flex-wrap items-center justify-center gap-3">
                          <span className="font-mono-num text-[11px] text-[#E6C574]/90 tabular-nums">
                            {meta.englishName} · {meta.number}:{ayah.numberInSurah}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onAskAi(
                                `Explain the meaning and reflection for Surah ${meta.englishName} (${meta.number}:${ayah.numberInSurah}): "${ayah.translation}"`,
                                'quran'
                              )
                            }
                            className="min-h-[34px] px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-[#E6C574]/18 hover:bg-[#E6C574]/28 border border-[#E6C574]/40 text-xs font-semibold text-[#FCECC0] whitespace-nowrap cursor-pointer transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            Reflect with AI
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Gold Diamond Divider between Ayahs */}
                    {!isLast && (
                      <div className="flex items-center justify-center gap-2 py-0.5" aria-hidden="true">
                        <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#DFBC68]/65 to-[#F7E2A5]/90" />
                        <GoldDiamond className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                        <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#DFBC68]/65 to-[#F7E2A5]/90" />
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {/* Bottom Gold Surah Title Plaque */}
            <div className="mt-5 mb-2 flex items-center justify-center gap-2 sm:gap-3">
              <div className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent via-[#DFBC68] to-[#F7E2A5]" />
              <GoldDiamond className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <div className="px-5 sm:px-7 py-2 rounded-xl bg-[#05211D] border-[1.5px] border-[#E6C574] text-center shadow-[0_0_18px_rgba(226,194,126,0.18)]">
                <p className="font-display text-lg sm:text-2xl font-semibold text-[#FCECC0] leading-tight whitespace-nowrap">
                  Surah {meta.englishName}
                </p>
                <p className="text-[11px] sm:text-xs font-medium text-[#C8DDD6] leading-tight mt-0.5 whitespace-nowrap">
                  {meta.englishNameTranslation} · {meta.numberOfAyahs} verses
                </p>
              </div>
              <GoldDiamond className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <div className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent via-[#DFBC68] to-[#F7E2A5]" />
            </div>
          </div>
        </div>
      </div>

      {/* Serene Mosque Skyline Silhouette Footer */}
      <div className="relative z-0 -mt-3">
        <MosqueSkylineFooter uid={`${uid}-msq`} />
      </div>
    </div>
  );
};
