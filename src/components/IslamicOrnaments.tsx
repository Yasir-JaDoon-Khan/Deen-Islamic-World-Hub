import React from 'react';

/** Golden Mosque Arch & Crescent brand emblem for the top header */
export const MosqueBrandEmblem: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg
    viewBox="0 0 64 56"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <defs>
      <linearGradient id="goldEmblemGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FBE69B" />
        <stop offset="55%" stopColor="#E4B64B" />
        <stop offset="100%" stopColor="#B88622" />
      </linearGradient>
    </defs>
    {/* Outer pointed Islamic arch */}
    <path
      d="M7 51C9 44 10 29 19 19C25 12 30 9 32 5C34 9 39 12 45 19C54 29 55 44 57 51"
      stroke="url(#goldEmblemGrad)"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M11 51H53"
      stroke="url(#goldEmblemGrad)"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    {/* Crescent above central dome */}
    <path
      d="M32 15.5C30 15.5 28.5 17 28.5 19C28.5 21 30 22.5 32 22.5C30.8 22 30 20.6 30 19C30 17.4 30.8 16 32 15.5Z"
      fill="url(#goldEmblemGrad)"
    />
    <circle cx="33.5" cy="18.2" r="1.1" fill="url(#goldEmblemGrad)" />
    {/* Central Dome */}
    <path
      d="M21 39C21 30.5 26 26 32 23C38 26 43 30.5 43 39V49H21V39Z"
      fill="url(#goldEmblemGrad)"
    />
    {/* Arched entrance cutout */}
    <path
      d="M28.5 49V41.5C28.5 39.2 30.1 37.5 32 36.2C33.9 37.5 35.5 39.2 35.5 41.5V49H28.5Z"
      fill="#053222"
    />
    {/* Twin Minarets */}
    <path d="M15.5 32L17 27L18.5 32V49H15.5V32Z" fill="url(#goldEmblemGrad)" />
    <path d="M45.5 32L47 27L48.5 32V49H45.5V32Z" fill="url(#goldEmblemGrad)" />
    {/* Base domes */}
    <path d="M11 49V43C11 40.5 12.8 39 14.5 39C16.2 39 18 40.5 18 43V49H11Z" fill="url(#goldEmblemGrad)" opacity="0.88" />
    <path d="M46 49V43C46 40.5 47.8 39 49.5 39C51.2 39 53 40.5 53 43V49H46Z" fill="url(#goldEmblemGrad)" opacity="0.88" />
  </svg>
);

/** Subtle golden curved arch bottom edge for the top royal header */
export const HeaderGoldWave: React.FC = () => (
  <div className="pointer-events-none absolute left-0 right-0 -bottom-[9px] h-[10px] overflow-hidden leading-none" aria-hidden="true">
    <svg
      viewBox="0 0 1440 24"
      preserveAspectRatio="none"
      className="w-full h-full block"
    >
      <defs>
        <linearGradient id="headerWaveGold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#B88622" />
          <stop offset="25%" stopColor="#F5DA82" />
          <stop offset="50%" stopColor="#E4B64B" />
          <stop offset="75%" stopColor="#F5DA82" />
          <stop offset="100%" stopColor="#B88622" />
        </linearGradient>
      </defs>
      <path d="M0 0H1440V5C1180 22 920 22 720 12C520 22 260 22 0 5V0Z" fill="#042C1D" />
      <path
        d="M0 5C260 22 520 22 720 12C920 22 1180 22 1440 5"
        fill="none"
        stroke="url(#headerWaveGold)"
        strokeWidth="3"
      />
    </svg>
  </div>
);

/** Ornate golden hairline flourish divider used above hero headline */
export const GoldOrnamentDivider: React.FC<{ className?: string }> = ({ className = 'w-full max-w-[260px]' }) => (
  <svg viewBox="0 0 280 18" fill="none" aria-hidden="true" className={className}>
    <defs>
      <linearGradient id="ornLineGold" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#E4B64B" stopOpacity="0" />
        <stop offset="30%" stopColor="#F3D67B" stopOpacity="0.9" />
        <stop offset="50%" stopColor="#FBE69B" stopOpacity="1" />
        <stop offset="70%" stopColor="#F3D67B" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#E4B64B" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d="M0 10H116M164 10H280" stroke="url(#ornLineGold)" strokeWidth="1.4" />
    <path
      d="M122 10C128 10 132 5 140 2.5C148 5 152 10 158 10C151 12 145 14.5 140 16C135 14.5 129 12 122 10Z"
      fill="url(#ornLineGold)"
      fillOpacity="0.25"
      stroke="url(#ornLineGold)"
      strokeWidth="1.2"
    />
    <circle cx="140" cy="9.5" r="2.2" fill="#FBE69B" />
  </svg>
);

/** Illuminated golden mosque framed inside an Islamic arch for Next Prayer banner */
export const NextPrayerDomeArt: React.FC<{ className?: string }> = ({ className = 'w-28 h-24 sm:w-36 sm:h-28' }) => (
  <svg viewBox="0 0 160 120" fill="none" aria-hidden="true" className={className}>
    <defs>
      <radialGradient id="domeGlow" cx="50%" cy="56%" r="50%">
        <stop offset="0%" stopColor="#FCE79C" stopOpacity="0.55" />
        <stop offset="55%" stopColor="#1E7B57" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#04281B" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="archStroke" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FBE69B" />
        <stop offset="60%" stopColor="#DFB043" />
        <stop offset="100%" stopColor="#9C6F19" />
      </linearGradient>
      <linearGradient id="goldenMosque" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFF0B8" />
        <stop offset="55%" stopColor="#E9BE57" />
        <stop offset="100%" stopColor="#B88622" />
      </linearGradient>
    </defs>
    {/* Arch glow */}
    <ellipse cx="80" cy="70" rx="60" ry="44" fill="url(#domeGlow)" />
    {/* Islamic scalloped arch border */}
    <path
      d="M14 114V78C14 55 34 40 54 34C65 28 74 18 80 8C86 18 95 28 106 34C126 40 146 55 146 78V114"
      stroke="url(#archStroke)"
      strokeWidth="2.4"
      fill="rgba(5, 48, 32, 0.45)"
    />
    {/* Tiny stars */}
    <circle cx="48" cy="48" r="1.1" fill="#FBE69B" opacity="0.85" />
    <circle cx="114" cy="44" r="1.3" fill="#FBE69B" opacity="0.75" />
    <circle cx="64" cy="30" r="0.9" fill="#FBE69B" opacity="0.7" />
    <circle cx="101" cy="32" r="1" fill="#FBE69B" opacity="0.7" />
    {/* Distant Minarets */}
    <path d="M36 62L39.5 48L43 62V108H36V62Z" fill="url(#goldenMosque)" opacity="0.88" />
    <path d="M117 62L120.5 48L124 62V108H117V62Z" fill="url(#goldenMosque)" opacity="0.88" />
    {/* Side Domes */}
    <path d="M44 108V82C44 74 50 69 57 69C64 69 70 74 70 82V108H44Z" fill="url(#goldenMosque)" opacity="0.8" />
    <path d="M90 108V82C90 74 96 69 103 69C110 69 116 74 116 82V108H90Z" fill="url(#goldenMosque)" opacity="0.8" />
    {/* Crescent */}
    <path d="M80 39C77.5 39 75.8 40.9 75.8 43.2C75.8 45.5 77.5 47.4 80 47.4C78.6 46.7 77.8 45.1 77.8 43.2C77.8 41.3 78.6 39.7 80 39Z" fill="#FFF3C2" />
    {/* Central Dome */}
    <path d="M56 108V76C56 59 68 52 80 46C92 52 104 59 104 76V108H56Z" fill="url(#goldenMosque)" />
    {/* Glowing arches inside mosque */}
    <path d="M73 108V89C73 84 76.2 81 80 79C83.8 81 87 84 87 89V108H73Z" fill="#053322" opacity="0.72" />
    <path d="M61 108V93C61 90 63 88 65.5 87C68 88 70 90 70 93V108H61Z" fill="#053322" opacity="0.55" />
    <path d="M90 108V93C90 90 92 88 94.5 87C97 88 99 90 99 93V108H90Z" fill="#053322" opacity="0.55" />
    {/* Ground silhouette */}
    <path d="M10 112Q45 103 80 109Q115 103 150 112V120H10V112Z" fill="#0B4A31" opacity="0.92" />
  </svg>
);

/** Subtle royal mosque skyline silhouette divider sitting above footer/dock */
export const MosqueSkylineBorder: React.FC<{ className?: string }> = ({ className = 'w-full h-12 sm:h-16' }) => (
  <svg
    viewBox="0 0 1200 72"
    preserveAspectRatio="xMidYMax slice"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M0 72V58Q24 44 48 56L56 34L62 56H86C88 45 96 38 106 38C116 38 124 45 126 56H148L152 28L158 56H186C190 42 204 34 218 34C232 34 246 42 250 56H282L286 38L292 56H330C336 46 346 41 356 41C366 41 376 46 382 56H412L418 24L424 56H454C462 34 484 22 508 22C532 22 554 34 562 56H590L596 20L602 56H638C644 43 656 36 668 36C680 36 692 43 698 56H734L740 30L746 56H776C782 40 798 30 814 30C830 30 846 40 852 56H886L892 24L898 56H936C942 45 952 38 964 38C976 38 986 45 992 56H1026L1032 36L1038 56H1068C1074 44 1086 37 1098 37C1110 37 1122 44 1128 56H1154L1160 28L1166 56H1200V72H0Z"
      fill="currentColor"
      className="text-[#0A4E35]/18 dark:text-[#2D8B67]/22"
    />
    <path
      d="M0 72V62C42 54 88 64 134 58C178 52 214 64 268 58C316 52 364 62 418 57C468 52 512 63 564 56C616 49 670 62 726 57C780 52 830 63 886 58C940 53 988 64 1044 58C1098 52 1148 60 1200 56V72H0Z"
      fill="currentColor"
      className="text-[#073D2A]/24 dark:text-[#1D6A4E]/28"
    />
  </svg>
);

/** Crisp emerald-and-gold dome icon for the Prayers quick tile */
export const DomeTileIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={className}>
    <path d="M18 4V8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M18 8C11.5 11.5 8 16.5 8 22V28H28V22C28 16.5 24.5 11.5 18 8Z" fill="currentColor" />
    <path d="M5 28H31" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M15 28V23C15 21.4 16.3 20.2 18 20.2C19.7 20.2 21 21.4 21 23V28H15Z" fill="#E8BF55" />
    <circle cx="11.5" cy="24.5" r="1.2" fill="#E8BF55" />
    <circle cx="24.5" cy="24.5" r="1.2" fill="#E8BF55" />
  </svg>
);

/** Crisp emerald-and-gold lantern icon for the Bayanat quick tile */
export const LanternTileIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={className}>
    <circle cx="18" cy="5.5" r="2" stroke="currentColor" strokeWidth="2" />
    <path d="M12 12C12 9 14.7 7.5 18 7.5C21.3 7.5 24 9 24 12H12Z" fill="currentColor" />
    <path d="M11 12H25L23.5 26H12.5L11 12Z" fill="currentColor" />
    <path d="M14.5 15.5H21.5L20.5 23H15.5L14.5 15.5Z" fill="#F3CE68" />
    <path d="M10 26.5H26L24.5 30H11.5L10 26.5Z" fill="currentColor" />
    <circle cx="18" cy="19.3" r="2" fill="#FFF7D6" />
  </svg>
);
