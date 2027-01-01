import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ViewTab } from '../types';
import { EXTENDED_WORLD_LANGUAGES } from '../data/extendedLanguages';

export interface WorldLanguage {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
  rtl?: boolean;
  region: 'South Asia' | 'Middle East' | 'Southeast Asia' | 'Europe' | 'Africa' | 'Central Asia' | 'East Asia' | 'Global';
}

const CURATED_WORLD_LANGUAGES: WorldLanguage[] = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧', region: 'Global' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', flag: '🇵🇰', rtl: true, region: 'South Asia' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦', rtl: true, region: 'Middle East' },
  { code: 'ps', name: 'Pashto', nativeName: 'پښتو', flag: '🇦🇫', rtl: true, region: 'South Asia' },
  { code: 'pa', name: 'Punjabi', nativeName: 'پنجابی', flag: '🇵🇰', rtl: true, region: 'South Asia' },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', flag: '🇵🇰', rtl: true, region: 'South Asia' },
  { code: 'fa', name: 'Persian (Farsi)', nativeName: 'فارسی', flag: '🇮🇷', rtl: true, region: 'Middle East' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', flag: '🇧🇩', region: 'South Asia' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳', region: 'South Asia' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', flag: '🇮🇳', region: 'South Asia' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', flag: '🇮🇳', region: 'South Asia' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', flag: '🇹🇷', region: 'Middle East' },
  { code: 'ku', name: 'Kurdish', nativeName: 'کوردی', flag: '🇮🇶', rtl: true, region: 'Middle East' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', flag: '🇮🇩', region: 'Southeast Asia' },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', flag: '🇲🇾', region: 'Southeast Asia' },
  { code: 'tl', name: 'Filipino', nativeName: 'Tagalog', flag: '🇵🇭', region: 'Southeast Asia' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', flag: '🇹🇭', region: 'Southeast Asia' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', flag: '🇻🇳', region: 'Southeast Asia' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷', region: 'Europe' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸', region: 'Europe' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪', region: 'Europe' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', flag: '🇵🇹', region: 'Europe' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹', region: 'Europe' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', flag: '🇳🇱', region: 'Europe' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺', region: 'Europe' },
  { code: 'bs', name: 'Bosnian', nativeName: 'Bosanski', flag: '🇧🇦', region: 'Europe' },
  { code: 'sq', name: 'Albanian', nativeName: 'Shqip', flag: '🇦🇱', region: 'Europe' },
  { code: 'uz', name: 'Uzbek', nativeName: 'Oʻzbekcha', flag: '🇺🇿', region: 'Central Asia' },
  { code: 'kk', name: 'Kazakh', nativeName: 'Қазақша', flag: '🇰🇿', region: 'Central Asia' },
  { code: 'az', name: 'Azerbaijani', nativeName: 'Azərbaycan', flag: '🇦🇿', region: 'Central Asia' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', flag: '🇰🇪', region: 'Africa' },
  { code: 'ha', name: 'Hausa', nativeName: 'Hausa', flag: '🇳🇬', region: 'Africa' },
  { code: 'so', name: 'Somali', nativeName: 'Soomaali', flag: '🇸🇴', region: 'Africa' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', flag: '🇨🇳', region: 'East Asia' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵', region: 'East Asia' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', flag: '🇰🇷', region: 'East Asia' },
  { code: 'yue', name: 'Cantonese', nativeName: '廣東話', flag: '🇭🇰', region: 'East Asia' },
  { code: 'mn', name: 'Mongolian', nativeName: 'Монгол', flag: '🇲🇳', region: 'East Asia' },
  { code: 'bo', name: 'Tibetan', nativeName: 'བོད་སྐད་', flag: '🇨🇳', region: 'East Asia' },
  { code: 'ug', name: 'Uyghur', nativeName: 'ئۇيغۇرچە', flag: '🇨🇳', rtl: true, region: 'Central Asia' },
  { code: 'ky', name: 'Kyrgyz', nativeName: 'Кыргызча', flag: '🇰🇬', region: 'Central Asia' },
  { code: 'tg', name: 'Tajik', nativeName: 'Тоҷикӣ', flag: '🇹🇯', region: 'Central Asia' },
  { code: 'tk', name: 'Turkmen', nativeName: 'Türkmençe', flag: '🇹🇲', region: 'Central Asia' },
  { code: 'tt', name: 'Tatar', nativeName: 'Татарча', flag: '🇷🇺', region: 'Central Asia' },
  { code: 'ba', name: 'Bashkir', nativeName: 'Башҡортса', flag: '🇷🇺', region: 'Central Asia' },
  { code: 'ce', name: 'Chechen', nativeName: 'Нохчийн', flag: '🇷🇺', region: 'Central Asia' },
  { code: 'ks', name: 'Kashmiri', nativeName: 'کٲشُر', flag: '🇮🇳', rtl: true, region: 'South Asia' },
  { code: 'bal', name: 'Balochi', nativeName: 'بلوچی', flag: '🇵🇰', rtl: true, region: 'South Asia' },
  { code: 'skr', name: 'Saraiki', nativeName: 'سرائیکی', flag: '🇵🇰', rtl: true, region: 'South Asia' },
  { code: 'hnd', name: 'Hindko', nativeName: 'ہندکو', flag: '🇵🇰', rtl: true, region: 'South Asia' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', flag: '🇮🇳', region: 'South Asia' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', flag: '🇮🇳', region: 'South Asia' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', flag: '🇮🇳', region: 'South Asia' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', flag: '🇮🇳', region: 'South Asia' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', flag: '🇮🇳', region: 'South Asia' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', flag: '🇮🇳', region: 'South Asia' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', flag: '🇳🇵', region: 'South Asia' },
  { code: 'si', name: 'Sinhala', nativeName: 'සිංහල', flag: '🇱🇰', region: 'South Asia' },
  { code: 'dv', name: 'Dhivehi', nativeName: 'ދިވެހި', flag: '🇲🇻', rtl: true, region: 'South Asia' },
  { code: 'my', name: 'Burmese', nativeName: 'မြန်မာ', flag: '🇲🇲', region: 'Southeast Asia' },
  { code: 'km', name: 'Khmer', nativeName: 'ខ្មែរ', flag: '🇰🇭', region: 'Southeast Asia' },
  { code: 'lo', name: 'Lao', nativeName: 'ລາວ', flag: '🇱🇦', region: 'Southeast Asia' },
  { code: 'jv', name: 'Javanese', nativeName: 'Basa Jawa', flag: '🇮🇩', region: 'Southeast Asia' },
  { code: 'su', name: 'Sundanese', nativeName: 'Basa Sunda', flag: '🇮🇩', region: 'Southeast Asia' },
  { code: 'ace', name: 'Acehnese', nativeName: 'Basa Acèh', flag: '🇮🇩', region: 'Southeast Asia' },
  { code: 'ceb', name: 'Cebuano', nativeName: 'Cebuano', flag: '🇵🇭', region: 'Southeast Asia' },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', flag: '🌍', rtl: true, region: 'Middle East' },
  { code: 'hy', name: 'Armenian', nativeName: 'Հայերեն', flag: '🇦🇲', region: 'Middle East' },
  { code: 'ka', name: 'Georgian', nativeName: 'ქართული', flag: '🇬🇪', region: 'Middle East' },
  { code: 'am', name: 'Amharic', nativeName: 'አማርኛ', flag: '🇪🇹', region: 'Africa' },
  { code: 'om', name: 'Oromo', nativeName: 'Afaan Oromoo', flag: '🇪🇹', region: 'Africa' },
  { code: 'ti', name: 'Tigrinya', nativeName: 'ትግርኛ', flag: '🇪🇷', region: 'Africa' },
  { code: 'yo', name: 'Yoruba', nativeName: 'Yorùbá', flag: '🇳🇬', region: 'Africa' },
  { code: 'ig', name: 'Igbo', nativeName: 'Igbo', flag: '🇳🇬', region: 'Africa' },
  { code: 'ff', name: 'Fulani', nativeName: 'Fulfulde', flag: '🇸🇳', region: 'Africa' },
  { code: 'wo', name: 'Wolof', nativeName: 'Wolof', flag: '🇸🇳', region: 'Africa' },
  { code: 'bm', name: 'Bambara', nativeName: 'Bamanankan', flag: '🇲🇱', region: 'Africa' },
  { code: 'ber', name: 'Tamazight (Berber)', nativeName: 'ⵜⴰⵎⴰⵣⵉⵖⵜ', flag: '🇲🇦', region: 'Africa' },
  { code: 'zu', name: 'Zulu', nativeName: 'isiZulu', flag: '🇿🇦', region: 'Africa' },
  { code: 'xh', name: 'Xhosa', nativeName: 'isiXhosa', flag: '🇿🇦', region: 'Africa' },
  { code: 'af', name: 'Afrikaans', nativeName: 'Afrikaans', flag: '🇿🇦', region: 'Africa' },
  { code: 'rw', name: 'Kinyarwanda', nativeName: 'Ikinyarwanda', flag: '🇷🇼', region: 'Africa' },
  { code: 'lg', name: 'Luganda', nativeName: 'Luganda', flag: '🇺🇬', region: 'Africa' },
  { code: 'mg', name: 'Malagasy', nativeName: 'Malagasy', flag: '🇲🇬', region: 'Africa' },
  { code: 'sn', name: 'Shona', nativeName: 'chiShona', flag: '🇿🇼', region: 'Africa' },
  { code: 'ny', name: 'Chichewa', nativeName: 'Chichewa', flag: '🇲🇼', region: 'Africa' },
  { code: 'ak', name: 'Akan (Twi)', nativeName: 'Twi', flag: '🇬🇭', region: 'Africa' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', flag: '🇵🇱', region: 'Europe' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', flag: '🇺🇦', region: 'Europe' },
  { code: 'ro', name: 'Romanian', nativeName: 'Română', flag: '🇷🇴', region: 'Europe' },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', flag: '🇬🇷', region: 'Europe' },
  { code: 'cs', name: 'Czech', nativeName: 'Čeština', flag: '🇨🇿', region: 'Europe' },
  { code: 'sk', name: 'Slovak', nativeName: 'Slovenčina', flag: '🇸🇰', region: 'Europe' },
  { code: 'hu', name: 'Hungarian', nativeName: 'Magyar', flag: '🇭🇺', region: 'Europe' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska', flag: '🇸🇪', region: 'Europe' },
  { code: 'no', name: 'Norwegian', nativeName: 'Norsk', flag: '🇳🇴', region: 'Europe' },
  { code: 'da', name: 'Danish', nativeName: 'Dansk', flag: '🇩🇰', region: 'Europe' },
  { code: 'fi', name: 'Finnish', nativeName: 'Suomi', flag: '🇫🇮', region: 'Europe' },
  { code: 'bg', name: 'Bulgarian', nativeName: 'Български', flag: '🇧🇬', region: 'Europe' },
  { code: 'hr', name: 'Croatian', nativeName: 'Hrvatski', flag: '🇭🇷', region: 'Europe' },
  { code: 'sr', name: 'Serbian', nativeName: 'Српски', flag: '🇷🇸', region: 'Europe' },
  { code: 'sl', name: 'Slovenian', nativeName: 'Slovenščina', flag: '🇸🇮', region: 'Europe' },
  { code: 'mk', name: 'Macedonian', nativeName: 'Македонски', flag: '🇲🇰', region: 'Europe' },
  { code: 'ca', name: 'Catalan', nativeName: 'Català', flag: '🇪🇸', region: 'Europe' },
  { code: 'ga', name: 'Irish', nativeName: 'Gaeilge', flag: '🇮🇪', region: 'Europe' },
  { code: 'cy', name: 'Welsh', nativeName: 'Cymraeg', flag: '🏴', region: 'Europe' },
  { code: 'lt', name: 'Lithuanian', nativeName: 'Lietuvių', flag: '🇱🇹', region: 'Europe' },
  { code: 'lv', name: 'Latvian', nativeName: 'Latviešu', flag: '🇱🇻', region: 'Europe' },
  { code: 'et', name: 'Estonian', nativeName: 'Eesti', flag: '🇪🇪', region: 'Europe' },
  { code: 'is', name: 'Icelandic', nativeName: 'Íslenska', flag: '🇮🇸', region: 'Europe' },
  { code: 'mt', name: 'Maltese', nativeName: 'Malti', flag: '🇲🇹', region: 'Europe' },
  { code: 'mi', name: 'Māori', nativeName: 'Te Reo Māori', flag: '🇳🇿', region: 'Global' },
  { code: 'sm', name: 'Samoan', nativeName: 'Gagana Sāmoa', flag: '🇼🇸', region: 'Global' },
  { code: 'ht', name: 'Haitian Creole', nativeName: 'Kreyòl Ayisyen', flag: '🇭🇹', region: 'Global' },
  { code: 'qu', name: 'Quechua', nativeName: 'Runasimi', flag: '🇵🇪', region: 'Global' },
  { code: 'eo', name: 'Esperanto', nativeName: 'Esperanto', flag: '🌍', region: 'Global' },
];

export const WORLD_LANGUAGES: WorldLanguage[] = [
  ...CURATED_WORLD_LANGUAGES,
  ...EXTENDED_WORLD_LANGUAGES.map(([code, name, region]) => ({
    code,
    name,
    nativeName: name,
    flag: '🌐',
    rtl: /arabic|urdu|persian|farsi|pashto|sindhi|balochi|kashmiri|hebrew|yiddish|syriac|dhivehi|uyghur/i.test(name),
    region,
  })),
];

export interface UiStrings {
  nav: Record<ViewTab, string>;
  askAi: string;
  settings: string;
  language: string;
  chooseLanguage: string;
  searchLanguage: string;
  darkMode: string;
  lightMode: string;
  duasEyebrow: string;
  duasHeading: string;
  duasSubtitle: string;
  duasFinderTitle: string;
  duasFinderPlaceholder: string;
  duasFindBtn: string;
  duasSearchPlaceholder: string;
  translate: string;
  translating: string;
  showOriginal: string;
  transliteration: string;
  explain: string;
}

const EN_STRINGS: UiStrings = {
  nav: {
    today: 'Today',
    prayers: 'Prayers',
    quran: 'Quran',
    duas: 'Duas',
    tasbih: 'Tasbih',
    bayanat: 'Bayanat',
    naat: 'Naat',
    qibla: 'Qibla',
    ask: 'Ask AI',
    saved: 'Saved',
    hub: 'Learn & Hub',
    policies: 'Policies',
  },
  askAi: 'Ask AI',
  settings: 'Settings',
  language: 'Language',
  chooseLanguage: 'Choose World Language',
  searchLanguage: 'Search 1,000+ world languages…',
  darkMode: 'Dark mode',
  lightMode: 'Light mode',
  duasEyebrow: 'Duas & Daily Remembrance',
  duasHeading: 'Written supplications for every moment',
  duasSubtitle:
    'Browse prophetic and Quranic duas, or describe what is on your heart to receive a tailored written prayer.',
  duasFinderTitle: 'Personal Dua Finder',
  duasFinderPlaceholder:
    'e.g., Nervous before starting a new job, gratitude for family, seeking peace at night',
  duasFindBtn: 'Find a Dua',
  duasSearchPlaceholder: 'Search duas by keyword or meaning…',
  translate: 'Translate',
  translating: 'Translating…',
  showOriginal: 'Show English',
  transliteration: 'Transliteration',
  explain: 'Explain',
};

const TRANSLATIONS: Record<string, Partial<Omit<UiStrings, 'nav'>> & { nav?: Partial<Record<ViewTab, string>> }> = {
  ur: {
    nav: {
      today: 'آج',
      prayers: 'نمازیں',
      quran: 'قرآن',
      duas: 'دعائیں',
      tasbih: 'تسبیح',
      bayanat: 'بیانات',
      naat: 'نعت',
      qibla: 'قبلہ',
      ask: 'AI سے پوچھیں',
      saved: 'محفوظ',
    },
    askAi: 'AI پوچھیں',
    settings: 'ترتیبات',
    language: 'زبان',
    chooseLanguage: 'دنیا کی زبان منتخب کریں',
    searchLanguage: 'زبان تلاش کریں…',
    darkMode: 'ڈارک موڈ',
    lightMode: 'لائٹ موڈ',
    duasEyebrow: 'دعائیں اور روزمرہ اذکار',
    duasHeading: 'ہر لمحے کے لیے مستند دعائیں',
    duasSubtitle: 'مسنون اور قرآنی دعائیں پڑھیں یا اپنی کیفیت لکھ کر مناسب دعا حاصل کریں۔',
    duasFinderTitle: 'ذاتی دعا تلاش کریں',
    duasFinderPlaceholder: 'مثال: پریشانی، بیماری سے شفا، والدین کے لیے دعا',
    duasFindBtn: 'دعا حاصل کریں',
    duasSearchPlaceholder: 'دعا تلاش کریں…',
    translate: 'ترجمہ کریں',
    translating: 'ترجمہ ہو رہا ہے…',
    showOriginal: 'انگریزی دیکھیں',
    transliteration: 'تلفظ',
    explain: 'وضاحت',
  },
  ar: {
    nav: {
      today: 'اليوم',
      prayers: 'الصلوات',
      quran: 'القرآن',
      duas: 'الأدعية',
      tasbih: 'التسبيح',
      bayanat: 'الدروس',
      naat: 'الأناشيد',
      qibla: 'القبلة',
      ask: 'اسأل AI',
      saved: 'المحفوظات',
    },
    askAi: 'اسأل AI',
    settings: 'الإعدادات',
    language: 'اللغة',
    chooseLanguage: 'اختر لغة العالم',
    searchLanguage: 'ابحث عن لغة…',
    darkMode: 'الوضع الليلي',
    lightMode: 'الوضع النهاري',
    duasEyebrow: 'الأدعية والأذكار اليومية',
    duasHeading: 'أدعية مأثورة لكل لحظة',
    duasSubtitle: 'تصفح الأدعية القرآنية والنبوية أو اكتب ما في قلبك لتحصل على دعاء مناسب.',
    duasFinderTitle: 'باحث الدعاء الشخصي',
    duasFinderPlaceholder: 'مثال: القلق، الشفاء، شكر النعمة، راحة القلب',
    duasFindBtn: 'اعثر على دعاء',
    duasSearchPlaceholder: 'ابحث في الأدعية…',
    translate: 'ترجمة',
    translating: 'جارٍ الترجمة…',
    showOriginal: 'عرض الإنجليزية',
    transliteration: 'النطق',
    explain: 'شرح',
  },
  ps: {
    nav: {
      today: 'نن',
      prayers: 'لمونځونه',
      quran: 'قرآن',
      duas: 'دعاګانې',
      tasbih: 'تسبیح',
      bayanat: 'بیانات',
      naat: 'نعتونه',
      qibla: 'قبله',
      ask: 'AI پوښتنه',
      saved: 'خوندي',
    },
    askAi: 'AI پوښتنه',
    settings: 'ترتیبات',
    language: 'ژبه',
    chooseLanguage: 'د نړۍ ژبه غوره کړئ',
    searchLanguage: 'ژبه ولټوئ…',
    darkMode: 'تیاره حالت',
    lightMode: 'روښانه حالت',
    duasEyebrow: 'دعاګانې او ورځني اذکار',
    duasHeading: 'د هر وخت لپاره مسنون دعاګانې',
    duasSubtitle: 'قرآني او نبوي دعاګانې ولولئ یا خپله غوښتنه ولیکئ ترڅو مناسبه دعا ترلاسه کړئ.',
    duasFinderTitle: 'د دعا موندونکی',
    duasFinderPlaceholder: 'لکه: اندیښنه، د شفا دعا، د والدینو لپاره دعا',
    duasFindBtn: 'دعا ومومئ',
    duasSearchPlaceholder: 'دعاګانې ولټوئ…',
    translate: 'ژباړه',
    translating: 'ژباړل کېږي…',
    showOriginal: 'انګلیسي وګورئ',
    transliteration: 'تلفظ',
    explain: 'تشریح',
  },
  fa: {
    nav: {
      today: 'امروز',
      prayers: 'نمازها',
      quran: 'قرآن',
      duas: 'دعاها',
      tasbih: 'تسبیح',
      bayanat: 'سخنرانی',
      naat: 'نعت',
      qibla: 'قبله',
      ask: 'از AI بپرس',
      saved: 'ذخیره‌شده',
    },
    askAi: 'از AI بپرس',
    settings: 'تنظیمات',
    language: 'زبان',
    chooseLanguage: 'انتخاب زبان',
    searchLanguage: 'جستجوی زبان…',
    darkMode: 'حالت تاریک',
    lightMode: 'حالت روشن',
    duasEyebrow: 'دعاها و اذکار روزانه',
    duasHeading: 'دعاهای مستند برای هر لحظه',
    translate: 'ترجمه',
    translating: 'در حال ترجمه…',
    showOriginal: 'نمایش انگلیسی',
    transliteration: 'تلفظ',
    explain: 'توضیح',
  },
  bn: {
    nav: {
      today: 'আজ',
      prayers: 'নামাজ',
      quran: 'কুরআন',
      duas: 'দোয়া',
      tasbih: 'তাসবিহ',
      bayanat: 'বয়ান',
      naat: 'নাত',
      qibla: 'কিবলা',
      ask: 'AI জিজ্ঞাসা',
      saved: 'সংরক্ষিত',
    },
    askAi: 'AI জিজ্ঞাসা',
    settings: 'সেটিংস',
    language: 'ভাষা',
    chooseLanguage: 'বিশ্বের ভাষা বেছে নিন',
    searchLanguage: 'ভাষা খুঁজুন…',
    darkMode: 'ডার্ক মোড',
    lightMode: 'লাইট মোড',
    duasEyebrow: 'দোয়া ও দৈনিক জিকির',
    duasHeading: 'প্রতিটি মুহূর্তের জন্য দোয়া',
    translate: 'অনুবাদ',
    translating: 'অনুবাদ হচ্ছে…',
    showOriginal: 'ইংরেজি দেখুন',
    transliteration: 'উচ্চারণ',
    explain: 'ব্যাখ্যা',
  },
  hi: {
    nav: {
      today: 'आज',
      prayers: 'नमाज़',
      quran: 'क़ुरआन',
      duas: 'दुआएँ',
      tasbih: 'तस्बीह',
      bayanat: 'बयान',
      naat: 'नात',
      qibla: 'क़िबला',
      ask: 'AI से पूछें',
      saved: 'सहेजे गए',
    },
    askAi: 'AI पूछें',
    settings: 'सेटिंग्स',
    language: 'भाषा',
    chooseLanguage: 'भाषा चुनें',
    searchLanguage: 'भाषा खोजें…',
    darkMode: 'डार्क मोड',
    lightMode: 'लाइट मोड',
    duasEyebrow: 'दुआएँ और दैनिक ज़िक्र',
    duasHeading: 'हर पल के लिए प्रामाणिक दुआएँ',
    translate: 'अनुवाद',
    translating: 'अनुवाद हो रहा है…',
    showOriginal: 'अंग्रेज़ी देखें',
    transliteration: 'उच्चारण',
    explain: 'व्याख्या',
  },
  tr: {
    nav: {
      today: 'Bugün',
      prayers: 'Namaz',
      quran: 'Kuran',
      duas: 'Dualar',
      tasbih: 'Tesbih',
      bayanat: 'Sohbet',
      naat: 'İlahi',
      qibla: 'Kıble',
      ask: 'AI Sor',
      saved: 'Kayıtlı',
    },
    askAi: 'AI Sor',
    settings: 'Ayarlar',
    language: 'Dil',
    chooseLanguage: 'Dünya Dili Seçin',
    searchLanguage: 'Dil ara…',
    darkMode: 'Karanlık mod',
    lightMode: 'Aydınlık mod',
    duasEyebrow: 'Dualar ve Günlük Zikir',
    duasHeading: 'Her an için sahih dualar',
    translate: 'Çevir',
    translating: 'Çevriliyor…',
    showOriginal: 'İngilizceyi göster',
    transliteration: 'Okunuş',
    explain: 'Açıkla',
  },
  id: {
    nav: {
      today: 'Hari Ini',
      prayers: 'Sholat',
      quran: 'Quran',
      duas: 'Doa',
      tasbih: 'Tasbih',
      bayanat: 'Ceramah',
      naat: 'Sholawat',
      qibla: 'Kiblat',
      ask: 'Tanya AI',
      saved: 'Tersimpan',
    },
    askAi: 'Tanya AI',
    settings: 'Pengaturan',
    language: 'Bahasa',
    chooseLanguage: 'Pilih Bahasa Dunia',
    searchLanguage: 'Cari bahasa…',
    darkMode: 'Mode gelap',
    lightMode: 'Mode terang',
    duasEyebrow: 'Doa & Dzikir Harian',
    duasHeading: 'Doa-doa pilihan untuk setiap saat',
    translate: 'Terjemahkan',
    translating: 'Menerjemahkan…',
    showOriginal: 'Lihat Inggris',
    transliteration: 'Transliterasi',
    explain: 'Jelaskan',
  },
  ms: {
    nav: {
      today: 'Hari Ini',
      prayers: 'Solat',
      quran: 'Quran',
      duas: 'Doa',
      tasbih: 'Tasbih',
      bayanat: 'Tazkirah',
      naat: 'Nasyid',
      qibla: 'Kiblat',
      ask: 'Tanya AI',
      saved: 'Disimpan',
    },
    askAi: 'Tanya AI',
    settings: 'Tetapan',
    language: 'Bahasa',
    chooseLanguage: 'Pilih Bahasa Dunia',
    searchLanguage: 'Cari bahasa…',
    darkMode: 'Mod gelap',
    lightMode: 'Mod cerah',
    duasEyebrow: 'Doa & Zikir Harian',
    duasHeading: 'Doa pilihan untuk setiap detik',
    translate: 'Terjemah',
    translating: 'Menterjemah…',
    showOriginal: 'Tunjuk Inggeris',
    transliteration: 'Transliterasi',
    explain: 'Terangkan',
  },
  fr: {
    nav: {
      today: 'Aujourd’hui',
      prayers: 'Prières',
      quran: 'Coran',
      duas: 'Douas',
      tasbih: 'Tasbih',
      bayanat: 'Rappels',
      naat: 'Nasheeds',
      qibla: 'Qibla',
      ask: 'IA',
      saved: 'Favoris',
    },
    askAi: 'Demander à l’IA',
    settings: 'Paramètres',
    language: 'Langue',
    chooseLanguage: 'Choisir la langue',
    searchLanguage: 'Rechercher une langue…',
    darkMode: 'Mode sombre',
    lightMode: 'Mode clair',
    duasEyebrow: 'Douas et rappels quotidiens',
    duasHeading: 'Des invocations pour chaque instant',
    translate: 'Traduire',
    translating: 'Traduction…',
    showOriginal: 'Voir en anglais',
    transliteration: 'Translittération',
    explain: 'Expliquer',
  },
  es: {
    nav: {
      today: 'Hoy',
      prayers: 'Oraciones',
      quran: 'Corán',
      duas: 'Súplicas',
      tasbih: 'Tasbih',
      bayanat: 'Charlas',
      naat: 'Cantos',
      qibla: 'Qibla',
      ask: 'Preguntar IA',
      saved: 'Guardado',
    },
    askAi: 'Preguntar IA',
    settings: 'Ajustes',
    language: 'Idioma',
    chooseLanguage: 'Elegir idioma',
    searchLanguage: 'Buscar idioma…',
    darkMode: 'Modo oscuro',
    lightMode: 'Modo claro',
    duasEyebrow: 'Súplicas y recuerdo diario',
    duasHeading: 'Oraciones escritas para cada momento',
    translate: 'Traducir',
    translating: 'Traduciendo…',
    showOriginal: 'Ver en inglés',
    transliteration: 'Transliteración',
    explain: 'Explicar',
  },
  de: {
    nav: {
      today: 'Heute',
      prayers: 'Gebete',
      quran: 'Koran',
      duas: 'Bittgebete',
      tasbih: 'Tasbih',
      bayanat: 'Vorträge',
      naat: 'Nasheeds',
      qibla: 'Qibla',
      ask: 'KI fragen',
      saved: 'Gespeichert',
    },
    askAi: 'KI fragen',
    settings: 'Einstellungen',
    language: 'Sprache',
    chooseLanguage: 'Sprache wählen',
    searchLanguage: 'Sprache suchen…',
    darkMode: 'Dunkelmodus',
    lightMode: 'Hellmodus',
    translate: 'Übersetzen',
    translating: 'Übersetze…',
    showOriginal: 'Englisch zeigen',
    explain: 'Erklären',
  },
  pt: {
    nav: {
      today: 'Hoje',
      prayers: 'Orações',
      quran: 'Alcorão',
      duas: 'Súplicas',
      tasbih: 'Tasbih',
      bayanat: 'Lembretes',
      naat: 'Cânticos',
      qibla: 'Qibla',
      ask: 'IA',
      saved: 'Salvos',
    },
    askAi: 'Perguntar IA',
    settings: 'Definições',
    language: 'Idioma',
    chooseLanguage: 'Escolher idioma',
    searchLanguage: 'Procurar idioma…',
    translate: 'Traduzir',
    translating: 'Traduzindo…',
    showOriginal: 'Ver em inglês',
    explain: 'Explicar',
  },
  ru: {
    nav: {
      today: 'Сегодня',
      prayers: 'Намазы',
      quran: 'Коран',
      duas: 'Дуа',
      tasbih: 'Тасбих',
      bayanat: 'Лекции',
      naat: 'Нашиды',
      qibla: 'Кибла',
      ask: 'ИИ',
      saved: 'Сохранённые',
    },
    askAi: 'Спросить ИИ',
    settings: 'Настройки',
    language: 'Язык',
    chooseLanguage: 'Выбрать язык',
    searchLanguage: 'Поиск языка…',
    translate: 'Перевести',
    translating: 'Перевод…',
    showOriginal: 'На английском',
    explain: 'Объяснить',
  },
  zh: {
    nav: {
      today: '今天',
      prayers: '礼拜',
      quran: '古兰经',
      duas: '祈祷',
      tasbih: '赞珠',
      bayanat: '宣教',
      naat: '赞歌',
      qibla: '朝向',
      ask: '问AI',
      saved: '收藏',
    },
    askAi: '问 AI',
    settings: '设置',
    language: '语言',
    chooseLanguage: '选择语言',
    searchLanguage: '搜索语言…',
    translate: '翻译',
    translating: '翻译中…',
    showOriginal: '显示英文',
    explain: '解释',
  },
  ja: {
    nav: {
      today: '今日',
      prayers: '礼拝',
      quran: 'クルアーン',
      duas: 'ドゥア',
      tasbih: 'タスビーフ',
      bayanat: '講話',
      naat: 'ナート',
      qibla: 'キブラ',
      ask: 'AIに質問',
      saved: '保存済み',
    },
    askAi: 'AIに質問',
    settings: '設定',
    language: '言語',
    chooseLanguage: '言語を選択',
    searchLanguage: '言語を検索…',
    translate: '翻訳',
    translating: '翻訳中…',
    showOriginal: '英語を表示',
    explain: '解説',
  },
  ko: {
    nav: {
      today: '오늘',
      prayers: '예배',
      quran: '꾸란',
      duas: '두아',
      tasbih: '타스비',
      bayanat: '설교',
      naat: '나트',
      qibla: '키블라',
      ask: 'AI 질문',
      saved: '저장됨',
    },
    askAi: 'AI 질문',
    settings: '설정',
    language: '언어',
    chooseLanguage: '언어 선택',
    searchLanguage: '언어 검색…',
    translate: '번역',
    translating: '번역 중…',
    showOriginal: '영어 보기',
    explain: '설명',
  },
  sw: {
    nav: {
      today: 'Leo',
      prayers: 'Swala',
      quran: 'Qurani',
      duas: 'Dua',
      tasbih: 'Tasbihi',
      bayanat: 'Mawaidha',
      naat: 'Qaswida',
      qibla: 'Qibla',
      ask: 'Uliza AI',
      saved: 'Zilizohifadhiwa',
    },
    askAi: 'Uliza AI',
    settings: 'Mipangilio',
    language: 'Lugha',
    chooseLanguage: 'Chagua Lugha',
    searchLanguage: 'Tafuta lugha…',
    translate: 'Tafsiri',
    translating: 'Inatafsiri…',
    showOriginal: 'Onyesha Kiingereza',
    explain: 'Eleza',
  },
  so: {
    nav: {
      today: 'Maanta',
      prayers: 'Salaad',
      quran: 'Quraan',
      duas: 'Duco',
      tasbih: 'Tasbiix',
      bayanat: 'Muxaadaro',
      naat: 'Nashiid',
      qibla: 'Qibla',
      ask: 'Weydii AI',
      saved: 'Kaydsan',
    },
    askAi: 'Weydii AI',
    settings: 'Dejinta',
    language: 'Luqad',
    chooseLanguage: 'Dooro Luqad',
    searchLanguage: 'Raadi luqad…',
    translate: 'Turjun',
    translating: 'Turjumaya…',
    showOriginal: 'Muuji Ingiriisi',
    explain: 'Sharax',
  },
  ha: {
    nav: {
      today: 'Yau',
      prayers: 'Sallah',
      quran: 'Alqur’ani',
      duas: 'Addu’a',
      tasbih: 'Tasbihi',
      bayanat: 'Wa’azi',
      naat: 'Yabo',
      qibla: 'Alƙibla',
      ask: 'Tambayi AI',
      saved: 'Ajiyaye',
    },
    askAi: 'Tambayi AI',
    settings: 'Saiti',
    language: 'Harshe',
    chooseLanguage: 'Zaɓi Harshe',
    searchLanguage: 'Nemo harshe…',
    translate: 'Fassara',
    translating: 'Ana fassara…',
    showOriginal: 'Nuna Turanci',
    explain: 'Bayani',
  },
  bs: {
    nav: {
      today: 'Danas',
      prayers: 'Namaz',
      quran: 'Kur’an',
      duas: 'Dove',
      tasbih: 'Tespih',
      bayanat: 'Predavanja',
      naat: 'Ilahije',
      qibla: 'Kibla',
      ask: 'Pitaj AI',
      saved: 'Sačuvano',
    },
    askAi: 'Pitaj AI',
    settings: 'Postavke',
    language: 'Jezik',
    chooseLanguage: 'Odaberite jezik',
    searchLanguage: 'Pretraži jezik…',
    translate: 'Prevedi',
    translating: 'Prevodim…',
    showOriginal: 'Prikaži engleski',
    explain: 'Objasni',
  },
  sq: {
    nav: {
      today: 'Sot',
      prayers: 'Namazi',
      quran: 'Kurani',
      duas: 'Dua',
      tasbih: 'Tesbih',
      bayanat: 'Ligjërata',
      naat: 'Ilahi',
      qibla: 'Kibla',
      ask: 'Pyet AI',
      saved: 'Ruajtur',
    },
    askAi: 'Pyet AI',
    settings: 'Cilësimet',
    language: 'Gjuha',
    chooseLanguage: 'Zgjidhni gjuhën',
    searchLanguage: 'Kërko gjuhë…',
    translate: 'Përkthe',
    translating: 'Duke përkthyer…',
    showOriginal: 'Shfaq anglisht',
    explain: 'Shpjego',
  },
  uz: {
    nav: {
      today: 'Bugun',
      prayers: 'Namoz',
      quran: 'Qur’on',
      duas: 'Duolar',
      tasbih: 'Tasbeh',
      bayanat: 'Ma’ruzalar',
      naat: 'Nashid',
      qibla: 'Qibla',
      ask: 'AI so‘rang',
      saved: 'Saqlangan',
    },
    askAi: 'AI so‘rang',
    settings: 'Sozlamalar',
    language: 'Til',
    chooseLanguage: 'Tilni tanlang',
    searchLanguage: 'Til qidirish…',
    translate: 'Tarjima',
    translating: 'Tarjima…',
    showOriginal: 'Inglizcha ko‘rish',
    explain: 'Izoh',
  },
  pa: {
    nav: {
      today: 'اج',
      prayers: 'نمازاں',
      quran: 'قرآن',
      duas: 'دعاواں',
      tasbih: 'تسبیح',
      bayanat: 'بیان',
      naat: 'نعت',
      qibla: 'قبلہ',
      ask: 'AI پچھو',
      saved: 'محفوظ',
    },
    askAi: 'AI پچھو',
    settings: 'ترتیباں',
    language: 'زبان',
    chooseLanguage: 'زبان چنو',
    searchLanguage: 'زبان لبھو…',
    translate: 'ترجمہ',
    translating: 'ترجمہ ہو رہیا اے…',
    showOriginal: 'انگریزی ویکھو',
    explain: 'وضاحت',
  },
  sd: {
    nav: {
      today: 'اڄ',
      prayers: 'نمازون',
      quran: 'قرآن',
      duas: 'دعائون',
      tasbih: 'تسبيح',
      bayanat: 'بيان',
      naat: 'نعت',
      qibla: 'قبلو',
      ask: 'AI پڇو',
      saved: 'محفوظ',
    },
    askAi: 'AI پڇو',
    settings: 'سيٽنگس',
    language: 'ٻولي',
    chooseLanguage: 'ٻولي چونڊيو',
    searchLanguage: 'ٻولي ڳوليو…',
    translate: 'ترجمو',
    translating: 'ترجمو ٿي رهيو آهي…',
    showOriginal: 'انگريزي ڏسو',
    explain: 'وضاحت',
  },
};

const STORAGE_KEY = 'noor_app_language_v1';
const TX_CACHE_KEY = 'noor_tx_cache_v1';
const MAX_CACHE_ENTRIES = 160;

function loadSavedLangCode(): string {
  if (typeof window === 'undefined') return 'en';
  try {
    const code = window.localStorage.getItem(STORAGE_KEY);
    if (code && WORLD_LANGUAGES.some((l) => l.code === code)) return code;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

function loadTxCache(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(TX_CACHE_KEY);
    if (raw) return JSON.parse(raw) as Record<string, string>;
  } catch {
    // ignore parse errors
  }
  return {};
}

function persistTxCache(cache: Record<string, string>) {
  if (typeof window === 'undefined') return;
  try {
    const keys = Object.keys(cache);
    if (keys.length > MAX_CACHE_ENTRIES) {
      for (const k of keys.slice(0, keys.length - MAX_CACHE_ENTRIES)) {
        delete cache[k];
      }
    }
    window.localStorage.setItem(TX_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore quota errors
  }
}

export async function translateRemoteText(text: string, targetLanguageName: string): Promise<string> {
  const cleanText = text.trim();
  if (!cleanText || !targetLanguageName || targetLanguageName === 'English') return cleanText;

  const cacheKey = `${targetLanguageName}::${cleanText}`;
  const cache = loadTxCache();
  if (cache[cacheKey]) return cache[cacheKey];

  const resp = await fetch('/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: cleanText, targetLanguage: targetLanguageName }),
  });

  if (!resp.ok) {
    throw new Error('Translation unavailable right now.');
  }
  const data = (await resp.json()) as { translated?: string };
  const translated = String(data.translated || '').trim();
  if (!translated) return cleanText;

  cache[cacheKey] = translated;
  persistTxCache(cache);
  return translated;
}

interface LanguageContextValue {
  language: WorldLanguage;
  setLanguageByCode: (code: string) => void;
  t: UiStrings;
  isRtl: boolean;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: WORLD_LANGUAGES[0],
  setLanguageByCode: () => undefined,
  t: EN_STRINGS,
  isRtl: false,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [langCode, setLangCode] = useState<string>(() => loadSavedLangCode());

  const language = useMemo(
    () => WORLD_LANGUAGES.find((l) => l.code === langCode) ?? WORLD_LANGUAGES[0],
    [langCode]
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, language.code);
      document.documentElement.lang = language.code;
    } catch {
      // ignore
    }
  }, [language.code]);

  const setLanguageByCode = useCallback((code: string) => {
    if (WORLD_LANGUAGES.some((l) => l.code === code)) {
      setLangCode(code);
    }
  }, []);

  const t = useMemo<UiStrings>(() => {
    const partial = TRANSLATIONS[language.code];
    if (!partial) return EN_STRINGS;
    return {
      ...EN_STRINGS,
      ...partial,
      nav: {
        ...EN_STRINGS.nav,
        ...(partial.nav || {}),
      },
    };
  }, [language.code]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguageByCode,
      t,
      isRtl: Boolean(language.rtl),
    }),
    [language, setLanguageByCode, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
