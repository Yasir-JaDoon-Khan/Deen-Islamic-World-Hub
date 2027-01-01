export type PolicyCategory =
  | 'Core & Legal'
  | 'Privacy & Data'
  | 'Content & Community'
  | 'Support & Platform';

export interface PolicySection {
  heading: string;
  body: string;
  bullets?: string[];
}

export interface PolicyDocument {
  id: string;
  title: string;
  shortLabel: string;
  category: PolicyCategory;
  summary: string;
  lastUpdated: string;
  sections: PolicySection[];
  interactiveWidget?: 'contact' | 'storage' | 'data-rights';
}

export const POLICY_CATEGORIES: Array<'All' | PolicyCategory> = [
  'All',
  'Core & Legal',
  'Privacy & Data',
  'Content & Community',
  'Support & Platform',
];

const UPDATED_DATE = 'January 1, 2027';

export const WEBSITE_POLICIES: PolicyDocument[] = [
  {
    id: 'privacy-policy',
    title: 'Privacy Policy',
    shortLabel: 'Privacy Policy',
    category: 'Privacy & Data',
    summary:
      'How Islamic AI Hub handles your preferences, prayer logs, bookmarks, audio caches, and optional AI questions.',
    lastUpdated: UPDATED_DATE,
    interactiveWidget: 'storage',
    sections: [
      {
        heading: 'Local-First Privacy',
        body: 'Islamic AI Hub is designed so your daily worship records stay on your own device. You do not need to create an account or submit personal identity details to read the Quran, view prayer times, use the Tasbih counter, listen to Bayanat or Naat, or browse Duas.',
      },
      {
        heading: 'Information Stored on Your Device',
        body: 'We store only the preferences you choose directly in your browser using localStorage and Cache Storage:',
        bullets: [
          'Selected city, prayer calculation method, Asr school, manual prayer time adjustments, and Azan settings.',
          'Daily prayer completion logs, Tasbih counts, saved bookmarks, theme (Light/Dark), and chosen language.',
          'Optional cached Surah text and offline Bayanat or Naat audio files that you explicitly save.',
        ],
      },
      {
        heading: 'Questions Sent to Online Features',
        body: 'When you choose to use Ask AI, Personal Dua Finder, speech transcription, or text-to-speech, your request is sent over HTTPS to our server endpoint solely to generate your response. Please avoid submitting sensitive personal, financial, or medical details inside prompts.',
      },
      {
        heading: 'What We Never Do',
        body: 'We do not sell your personal information, run invasive behavioral ad profiling, or require contact-list access to use the core spiritual features of the hub.',
      },
    ],
  },
  {
    id: 'terms-and-conditions',
    title: 'Terms & Conditions',
    shortLabel: 'Terms & Conditions',
    category: 'Core & Legal',
    summary:
      'Clear terms governing your respectful access to and use of Islamic AI Hub services and content.',
    lastUpdated: UPDATED_DATE,
    sections: [
      {
        heading: 'Acceptance of Terms',
        body: 'By accessing or using Islamic AI Hub, you agree to these Terms & Conditions and all linked policies on this page. If you do not agree, please discontinue use of the site.',
      },
      {
        heading: 'Permitted Personal Use',
        body: 'You may use the website for personal worship, learning, reading, listening, and educational sharing with proper attribution. Automated scraping, abusing API routes, attempting to disrupt service availability, or bypassing audio host protections is not permitted.',
      },
      {
        heading: 'Availability & Changes',
        body: 'We continually improve features, reciter lists, translations, and offline reliability. Features or external audio streams may occasionally change, pause, or be replaced when third-party hosts update their catalogs.',
      },
      {
        heading: 'Limitation of Liability',
        body: 'Islamic AI Hub is provided "as is" without warranties of uninterrupted availability. To the fullest extent permitted by law, we are not liable for indirect losses, missed prayer alerts caused by device battery or browser restrictions, or third-party stream outages.',
      },
    ],
  },
  {
    id: 'disclaimer',
    title: 'Disclaimer',
    shortLabel: 'Disclaimer',
    category: 'Core & Legal',
    summary:
      'Important guidance regarding prayer times, Qibla direction, religious scholarship, and AI-assisted responses.',
    lastUpdated: UPDATED_DATE,
    sections: [
      {
        heading: 'Religious & Scholarly Guidance',
        body: 'Islamic AI Hub is an educational and devotional companion—not a replacement for qualified Islamic scholars, local imams, or official fatwa councils. For complex personal, family, inheritance, or jurisprudence (fiqh) matters, always consult a trusted scholar in your community.',
      },
      {
        heading: 'Prayer Times & Qibla Accuracy',
        body: 'Prayer times are calculated astronomically using standard formulas and your selected city and calculation method. Local masjid timetables may differ due to horizon elevation, daylight saving adjustments, or moon-sighting conventions. Please use the manual adjustment controls in Settings when needed. Compass accuracy depends on your device sensors and nearby magnetic interference.',
      },
      {
        heading: 'AI-Assisted Content',
        body: 'Responses in Ask AI, reflections, and custom reminders are generated with automated language tools for informational support. Always verify exact Quranic references, Hadith gradings, and rulings with primary authentic sources.',
      },
    ],
  },
  {
    id: 'about-us',
    title: 'About Us',
    shortLabel: 'About Us',
    category: 'Core & Legal',
    summary:
      'Our mission to build a calm, fast, offline-ready Islamic companion accessible worldwide.',
    lastUpdated: UPDATED_DATE,
    sections: [
      {
        heading: 'Our Mission',
        body: 'Islamic AI Hub brings together daily prayer times, Azan reminders, the complete 114-Surah Quran with illuminated reading views and renowned tilawat voices, authentic Duas, a digital Tasbih with all 99 Names of Allah, Qibla guidance, worldwide Bayanat, and classic Naat & Nasheed in one peaceful, clutter-free web app.',
      },
      {
        heading: 'Built for Everyday Access',
        body: 'We prioritize speed, clean typography, mobile-first ergonomics, high legibility in both Light and Dark modes, broad world-language support, and dependable offline access so worship tools remain within reach even on weak connections.',
      },
      {
        heading: 'Our Principles',
        body: 'We strive for respect toward the Quran and Sunnah, honesty about how features work, zero dark patterns, and clear attribution for scholars, reciters, and public audio archives.',
      },
    ],
  },
  {
    id: 'contact-us',
    title: 'Contact Us',
    shortLabel: 'Contact Us',
    category: 'Support & Platform',
    summary:
      'Reach out about technical bugs, prayer time corrections, audio stream issues, or policy questions.',
    lastUpdated: UPDATED_DATE,
    interactiveWidget: 'contact',
    sections: [
      {
        heading: 'How to Reach Us',
        body: 'Use the message form below to report a broken audio link, suggest a scholar or reciter, flag a translation error, or ask a question about any policy. Messages you submit are stored in your local support log so you can copy and share them directly or review what you sent.',
      },
      {
        heading: 'What to Include for Faster Help',
        body: 'When reporting an issue, please include the tab name (for example, Quran, Prayers, Bayanat, or Naat), your device and browser type, the Surah or track title, and a brief description of what happened.',
      },
    ],
  },
  {
    id: 'help-and-support',
    title: 'Help & Support',
    shortLabel: 'Help & Support',
    category: 'Support & Platform',
    summary:
      'Quick troubleshooting answers for audio playback, offline downloads, prayer times, Qibla compass, and installing the app.',
    lastUpdated: UPDATED_DATE,
    sections: [
      {
        heading: 'Audio Won’t Play or Buffers Slowly',
        body: 'If a Surah, prayer step, Bayan, or Naat fails to stream, check your connection and tap Play once more—the app automatically retries through the built-in proxy when needed. For long Bayanat or favorite Naats, tap Save Offline while connected to play smoothly with zero buffering.',
      },
      {
        heading: 'Adjusting Prayer Times to Match Your Masjid',
        body: 'Open Settings from the footer or top bar, choose your city and calculation method (such as Karachi/Hanafi or ISNA), and fine-tune individual prayer times or shift all times by ±15 or ±30 minutes.',
      },
      {
        heading: 'Installing as an Offline App',
        body: 'In Chrome, Edge, or Android browsers, open Settings and tap Install App (or use your browser’s Add to Home Screen option on iPhone/iPad Safari). Core pages, Duas, Tasbih, opened Surahs, and saved offline MP3s remain available without internet.',
      },
      {
        heading: 'Compass Calibration',
        body: 'If Qibla direction appears inaccurate, move away from metal objects or magnets, enable location/motion permissions, and rotate your phone gently in a figure-8 pattern.',
      },
    ],
  },
  {
    id: 'feedback-policy',
    title: 'Feedback Policy',
    shortLabel: 'Feedback Policy',
    category: 'Support & Platform',
    summary:
      'How we welcome, review, and respect suggestions from readers and listeners worldwide.',
    lastUpdated: UPDATED_DATE,
    interactiveWidget: 'contact',
    sections: [
      {
        heading: 'Constructive Feedback Welcome',
        body: 'We welcome suggestions for new reciters, translations, accessibility improvements, prayer-time city updates, and bug fixes. Thoughtful community feedback helps keep Islamic AI Hub accurate and beneficial.',
      },
      {
        heading: 'Review & Moderation',
        body: 'Feedback containing respectful detail is prioritized. Submissions containing spam, abusive language, or promotional links may be ignored. Sending feedback grants us permission to use the idea to improve the site without obligation or compensation.',
      },
    ],
  },
  {
    id: 'copyright-policy',
    title: 'Copyright Policy',
    shortLabel: 'Copyright Policy',
    category: 'Content & Community',
    summary:
      'Respecting intellectual property, Quranic text integrity, reciters, scholars, and rights-holders.',
    lastUpdated: UPDATED_DATE,
    sections: [
      {
        heading: 'Original App Design & Code',
        body: 'The interface design, custom vector ornaments, layout, and original source code of Islamic AI Hub are protected under applicable copyright laws and may not be republished commercially as a cloned product without permission.',
      },
      {
        heading: 'Third-Party Audio & Texts',
        body: 'Quranic text, translations, transliterations, recitations, Bayanat, and Naat recordings remain the property of their respective reciters, translators, scholars, publishers, and public repositories (such as Internet Archive, AlQuran Cloud, MP3Quran, and EveryAyah).',
      },
      {
        heading: 'Takedown & Correction Requests',
        body: 'If you are a copyright owner or authorized representative and believe a specific stream or text should be removed or attributed differently, please submit a detailed request via Contact Us identifying the exact item title and proof of rights. Verified requests will be addressed promptly.',
      },
    ],
  },
  {
    id: 'cookie-policy',
    title: 'Cookie Policy',
    shortLabel: 'Cookie Policy',
    category: 'Privacy & Data',
    summary:
      'Plain-language explanation of browser storage, essential preferences, and offline caches used by the site.',
    lastUpdated: UPDATED_DATE,
    interactiveWidget: 'storage',
    sections: [
      {
        heading: 'Essential Browser Storage vs. Tracking Cookies',
        body: 'Islamic AI Hub primarily uses browser localStorage and Cache Storage—not advertising cookies—to remember your experience locally on your device.',
      },
      {
        heading: 'Storage Categories Used',
        body: 'The categories stored on your browser include:',
        bullets: [
          'Essential Preferences: Theme (Light/Dark), chosen language, city, calculation method, and Azan voice.',
          'Personal Progress: Bookmarks, daily prayer log, and Tasbih count.',
          'Offline Media Cache: Recently opened Quran Surahs and any Bayan or Naat MP3s you save offline.',
        ],
      },
      {
        heading: 'Managing Your Storage',
        body: 'You can inspect or clear cached data at any time using your browser settings or the local data management controls provided on this page.',
      },
    ],
  },
  {
    id: 'data-protection-policy',
    title: 'Data Protection Policy',
    shortLabel: 'Data Protection Policy',
    category: 'Privacy & Data',
    summary:
      'Data minimization, user control, export tools, and safeguards protecting your information.',
    lastUpdated: UPDATED_DATE,
    interactiveWidget: 'data-rights',
    sections: [
      {
        heading: 'Data Minimization',
        body: 'We collect and process the bare minimum data needed to serve your request. Most personal records—such as bookmarks, prayer logs, and Tasbih totals—never leave your browser.',
      },
      {
        heading: 'Retention & Export',
        body: 'Local records remain on your device until you clear them or clear your browser storage. You can export a portable JSON copy of your local Islamic AI Hub records below at any time.',
      },
      {
        heading: 'Cross-Border & Third-Party Processing',
        body: 'When you invoke online services (Quran API lookups, audio streams, or Ask AI), network requests transit over encrypted HTTPS connections to the relevant service providers.',
      },
    ],
  },
  {
    id: 'account-deletion-policy',
    title: 'Account Deletion Policy',
    shortLabel: 'Account Deletion',
    category: 'Privacy & Data',
    summary:
      'No central account is required—learn how to permanently delete all locally stored app data and offline audio in one step.',
    lastUpdated: UPDATED_DATE,
    interactiveWidget: 'data-rights',
    sections: [
      {
        heading: 'No Required Central Account',
        body: 'Islamic AI Hub operates without mandatory user accounts, passwords, or remote profiles. As a result, there is no locked remote account holding your personal prayer history or bookmarks.',
      },
      {
        heading: 'Instant One-Tap Local Deletion',
        body: 'You can permanently remove all locally stored bookmarks, prayer logs, Tasbih counts, saved preferences, cached Surahs, feedback notes, and offline audio files using the "Delete All My Local Data" control below. This action takes effect immediately and cannot be undone.',
      },
      {
        heading: 'Browser-Level Removal',
        body: 'You may also delete site storage and unregister the offline service worker at any time through your browser’s Privacy / Site Settings menu.',
      },
    ],
  },
  {
    id: 'childrens-privacy-policy',
    title: "Children's Privacy Policy",
    shortLabel: "Children's Privacy",
    category: 'Privacy & Data',
    summary:
      'Protecting young learners and encouraging safe, family-friendly Islamic education.',
    lastUpdated: UPDATED_DATE,
    sections: [
      {
        heading: 'Family-Friendly Design',
        body: 'Islamic AI Hub is intended to be a calm, respectful space suitable for families. We do not knowingly collect personally identifiable information (such as full names, home addresses, phone numbers, or photos) from children under 13.',
      },
      {
        heading: 'Parental Guidance',
        body: 'Because the hub includes optional interactive AI Q&A and external streaming audio catalogs, we encourage parents and guardians to supervise young children when using internet-connected features.',
      },
      {
        heading: 'Reporting Concerns',
        body: 'If a parent or guardian believes a child has shared personal data through any feedback or online prompt, please reach out through Contact Us or clear the device’s local data immediately using the Data Rights tool.',
      },
    ],
  },
  {
    id: 'security-policy',
    title: 'Security Policy',
    shortLabel: 'Security Policy',
    category: 'Privacy & Data',
    summary:
      'Practical technical safeguards including HTTPS, strict proxy allowlisting, safe rendering, and responsible disclosure.',
    lastUpdated: UPDATED_DATE,
    sections: [
      {
        heading: 'Core Security Controls',
        body: 'We apply defense-in-depth protections across the app and server routes:',
        bullets: [
          'Encrypted HTTPS transport for external API calls and audio streaming proxies.',
          'Strict hostname allowlisting on the same-origin audio proxy to prevent misuse or unsafe redirects.',
          'Safe framework rendering without raw untrusted HTML injection.',
          'Server-side secret handling so private API keys are never exposed in client-side code.',
        ],
      },
      {
        heading: 'Responsible Vulnerability Reporting',
        body: 'If you discover a security flaw, please share clear reproduction details responsibly via Contact Us without accessing or disrupting other users’ traffic.',
      },
    ],
  },
  {
    id: 'accessibility-policy',
    title: 'Accessibility Policy',
    shortLabel: 'Accessibility Policy',
    category: 'Support & Platform',
    summary:
      'Our commitment to readable typography, high contrast, RTL support, keyboard navigation, and mobile touch comfort.',
    lastUpdated: UPDATED_DATE,
    sections: [
      {
        heading: 'Inclusive Reading & Navigation',
        body: 'We design Islamic AI Hub so visitors of varying ages, devices, and visual needs can read and listen comfortably:',
        bullets: [
          'Adjustable Arabic font sizes (A-, A, A+) and optional Transliteration / Meaning toggles inside the Quran reader.',
          'Dedicated Light Mode and Dark Mode with strong text contrast and right-to-left (RTL) script support.',
          'Semantic buttons, keyboard-accessible controls, ARIA labels on icon buttons, and generous mobile tap targets.',
          'Clear text labels accompanying status icons so information is never conveyed by color alone.',
        ],
      },
      {
        heading: 'Ongoing Improvements',
        body: 'Accessibility is an ongoing commitment. If any screen, font contrast, or keyboard flow feels difficult to use, please let us know through Contact Us so we can improve it.',
      },
    ],
  },
  {
    id: 'third-party-services-policy',
    title: 'Third-Party Services Policy',
    shortLabel: 'Third-Party Services',
    category: 'Core & Legal',
    summary:
      'Transparency about the external APIs, audio hosts, and font services that help power optional features.',
    lastUpdated: UPDATED_DATE,
    sections: [
      {
        heading: 'Services We Connect To',
        body: 'To deliver authentic Quran text, diverse world reciters, Bayanat, Naats, and optional AI answers, the app may interact with external services:',
        bullets: [
          'AlQuran Cloud API for Quran text, translations, and transliterations across all 114 Surahs.',
          'MP3Quran, EveryAyah, Internet Archive, and public Naat archives for human audio recitations and lectures.',
          'Google Fonts for crisp Arabic (Amiri) and editorial display typography.',
          'Server-side AI and optional web search/translation endpoints when you actively invoke Ask AI, Dua Finder, or voice features.',
        ],
      },
      {
        heading: 'Independent Terms & Privacy',
        body: 'Third-party services operate under their own terms, availability, and privacy policies. We do not control outages, regional restrictions, or changes made by external hosts.',
      },
    ],
  },
  {
    id: 'refund-policy',
    title: 'Refund Policy (if applicable)',
    shortLabel: 'Refund Policy',
    category: 'Core & Legal',
    summary:
      'Clarification on payments and refunds: Islamic AI Hub is currently free to use with no paid subscriptions.',
    lastUpdated: UPDATED_DATE,
    sections: [
      {
        heading: 'Free Access Currently',
        body: 'Islamic AI Hub currently offers its Quran reader, prayer times, Azan alerts, Duas, Tasbih, Qibla compass, Bayanat, Naat library, and offline tools completely free of charge. No credit card, subscription, or in-app payment is required.',
      },
      {
        heading: 'Future Paid Features (If Introduced)',
        body: 'If optional paid offerings, donations, or premium plans are ever introduced in the future, clear pricing, billing cadence, cancellation steps, and refund eligibility windows will be published before any charge occurs.',
      },
      {
        heading: 'Billing Questions',
        body: 'Because we do not charge users on this platform, never enter payment details into unsolicited pop-ups claiming to represent Islamic AI Hub. Report suspicious claims via Contact Us.',
      },
    ],
  },
  {
    id: 'community-guidelines',
    title: 'Community Guidelines',
    shortLabel: 'Community Guidelines',
    category: 'Content & Community',
    summary:
      'Principles of adab (respect), sincerity, and kindness when using interactive features and sharing feedback.',
    lastUpdated: UPDATED_DATE,
    sections: [
      {
        heading: 'Respectful Conduct (Adab)',
        body: 'Users are expected to approach sacred texts, differing schools of thought (madhhabs), and fellow Muslims with courtesy, humility, and mutual respect.',
      },
      {
        heading: 'Unacceptable Behavior',
        body: 'The following behaviors are not permitted when interacting with our forms, AI prompts, or support channels:',
        bullets: [
          'Hate speech, sectarian hostility, harassment, threats, or mockery of faith.',
          'Deliberate misinformation, fabricated scriptural attributions, or harmful advice.',
          'Spam, phishing links, malware, or attempts to overload automated endpoints.',
        ],
      },
    ],
  },
  {
    id: 'content-policy',
    title: 'Content Policy',
    shortLabel: 'Content Policy',
    category: 'Content & Community',
    summary:
      'Standards for maintaining respectful, authentic, clearly sourced Islamic texts, recordings, and translations.',
    lastUpdated: UPDATED_DATE,
    sections: [
      {
        heading: 'Accuracy & Sourcing',
        body: 'We strive to source Quranic Arabic directly from established Uthmani editions, cite traditional references (such as Sahih al-Bukhari, Sahih Muslim, or Surah/Ayah numbers) for curated Duas, and match audio recitations accurately to the displayed prayer or Surah.',
      },
      {
        heading: 'Corrections & Updates',
        body: 'Human errors and broken third-party audio links can occasionally happen. When verified mistakes are reported—such as a mismatched recording or typo—we review and correct them promptly.',
      },
      {
        heading: 'Diverse Traditions',
        body: 'The hub includes recognized scholarly calculation methods (Karachi, ISNA, MWL, Umm al-Qura, Egypt) and Asr opinions (Standard and Hanafi) so users can follow their preferred tradition.',
      },
    ],
  },
  {
    id: 'user-rights-policy',
    title: 'User Rights Policy',
    shortLabel: 'User Rights Policy',
    category: 'Privacy & Data',
    summary:
      'Your rights to access, export, correct, control, and permanently erase your preferences and records.',
    lastUpdated: UPDATED_DATE,
    interactiveWidget: 'data-rights',
    sections: [
      {
        heading: 'Your Practical Controls',
        body: 'Depending on where you live (including frameworks such as GDPR, CCPA, and similar privacy laws), you may hold specific rights over your personal data. We make these rights directly actionable inside the app:',
        bullets: [
          'Access & Portability: Export your locally saved bookmarks, prayer logs, Tasbih counts, and settings as a JSON file below.',
          'Correction: Edit your city, prayer schedule, language, or notification settings anytime in Settings.',
          'Erasure: Permanently delete all locally stored data and offline audio caches in one click.',
          'Objection / Opt-Out: Disable notifications, Azan alerts, or optional AI features whenever you prefer.',
        ],
      },
    ],
  },
  {
    id: 'website-usage-policy',
    title: 'Website Usage Policy',
    shortLabel: 'Website Usage Policy',
    category: 'Core & Legal',
    summary:
      'Acceptable technical and fair-use expectations for keeping Islamic AI Hub fast and reliable for everyone.',
    lastUpdated: UPDATED_DATE,
    sections: [
      {
        heading: 'Fair Use & Reliability',
        body: 'Please use reasonable bandwidth when streaming or saving audio offline so that our proxy and public archive hosts stay fast and dependable for Muslims across all regions.',
      },
      {
        heading: 'Prohibited Technical Activity',
        body: 'Users may not attempt to reverse-engineer protected endpoints, bypass rate limits, inject malicious scripts, probe private server configuration, or mirror the entire audio catalog automatically through our proxy.',
      },
      {
        heading: 'Browser Compatibility',
        body: 'Islamic AI Hub works best on modern versions of Chrome, Safari, Edge, and Firefox. Keeping your browser updated ensures smooth audio playback, service-worker offline support, and compass accuracy.',
      },
    ],
  },
];
