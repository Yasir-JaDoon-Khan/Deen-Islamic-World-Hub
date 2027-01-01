export type QuizTopic =
  | 'Quran Basics'
  | 'Pillars & Worship'
  | 'Prophets & Seerah'
  | 'Hadith & Character'
  | 'Islamic History';

export interface QuizQuestion {
  id: string;
  topic: QuizTopic;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  source: string;
}

export const QUIZ_TOPICS: QuizTopic[] = [
  'Quran Basics',
  'Pillars & Worship',
  'Prophets & Seerah',
  'Hadith & Character',
  'Islamic History',
];

export const ISLAMIC_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q-1',
    topic: 'Quran Basics',
    question: 'How many Surahs (chapters) are in the Noble Quran?',
    options: ['110 Surahs', '112 Surahs', '114 Surahs', '120 Surahs'],
    correctIndex: 2,
    explanation: 'The Quran consists of 114 Surahs, beginning with Surah Al-Fatihah and ending with Surah An-Nas.',
    source: 'Quranic Uthmani Mushaf consensus',
  },
  {
    id: 'q-2',
    topic: 'Quran Basics',
    question: 'Which Surah is known as "The Opening" and is recited in every rak’at of Salah?',
    options: ['Surah Al-Ikhlas', 'Surah Al-Fatihah', 'Surah Ya-Sin', 'Surah Al-Mulk'],
    correctIndex: 1,
    explanation: 'Surah Al-Fatihah (Chapter 1) has seven verses and is recited in every unit of daily prayer.',
    source: 'Quran 1:1–7 · Sahih al-Bukhari 756',
  },
  {
    id: 'q-3',
    topic: 'Quran Basics',
    question: 'Which Surah of the Quran is the only one that does NOT begin with Bismillah?',
    options: ['Surah Al-Anfal', 'Surah At-Tawbah', 'Surah Al-Baqarah', 'Surah Al-Kahf'],
    correctIndex: 1,
    explanation: 'Surah At-Tawbah (Chapter 9) is the only Surah without Bismillah at its opening.',
    source: 'Quran 9 (At-Tawbah)',
  },
  {
    id: 'q-4',
    topic: 'Quran Basics',
    question: 'Which verse in Surah Al-Baqarah is widely recited for protection and is called Ayat al-Kursi?',
    options: ['2:152', '2:185', '2:255', '2:286'],
    correctIndex: 2,
    explanation: 'Ayat al-Kursi is verse 255 of Surah Al-Baqarah, describing Allah’s absolute sovereignty and knowledge.',
    source: 'Quran 2:255 · Sahih Muslim 810',
  },
  {
    id: 'q-5',
    topic: 'Pillars & Worship',
    question: 'How many obligatory daily prayers (Fard Salah) are prescribed in Islam?',
    options: ['3 prayers', '4 prayers', '5 prayers', '7 prayers'],
    correctIndex: 2,
    explanation: 'The five daily prayers are Fajr, Dhuhr, Asr, Maghrib, and Isha.',
    source: 'Sahih al-Bukhari 8 · Sahih Muslim 16',
  },
  {
    id: 'q-6',
    topic: 'Pillars & Worship',
    question: 'In which Islamic lunar month do Muslims fast from dawn (Fajr) to sunset (Maghrib)?',
    options: ['Shawwal', 'Rajab', 'Ramadan', 'Dhul-Hijjah'],
    correctIndex: 2,
    explanation: 'Fasting during the month of Ramadan is the fourth pillar of Islam.',
    source: 'Quran 2:183–185',
  },
  {
    id: 'q-7',
    topic: 'Pillars & Worship',
    question: 'Which direction do Muslims face when performing Salah?',
    options: ['East', 'Toward the Kaaba in Makkah (Qibla)', 'North', 'Sunset'],
    correctIndex: 1,
    explanation: 'Muslims around the world face the Sacred Mosque (Masjid al-Haram) in Makkah.',
    source: 'Quran 2:144',
  },
  {
    id: 'q-8',
    topic: 'Prophets & Seerah',
    question: 'In which city was Prophet Muhammad (peace be upon him) born?',
    options: ['Madinah', 'Taif', 'Makkah', 'Jerusalem'],
    correctIndex: 2,
    explanation: 'Prophet Muhammad (peace be upon him) was born in Makkah and later migrated to Madinah (the Hijrah).',
    source: 'Established Seerah (Ibn Hisham / Al-Bukhari)',
  },
  {
    id: 'q-9',
    topic: 'Prophets & Seerah',
    question: 'Which Prophet was given the Zabur (Psalms)?',
    options: ['Prophet Musa (AS)', 'Prophet Dawud (AS)', 'Prophet Isa (AS)', 'Prophet Ibrahim (AS)'],
    correctIndex: 1,
    explanation: 'Allah states in the Quran that He gave the Zabur to Prophet Dawud (peace be upon him).',
    source: 'Quran 4:163 · 17:55',
  },
  {
    id: 'q-10',
    topic: 'Prophets & Seerah',
    question: 'Which Prophet built the Kaaba together with his son Ismail (peace be upon them)?',
    options: ['Prophet Nuh (AS)', 'Prophet Ibrahim (AS)', 'Prophet Yusuf (AS)', 'Prophet Sulayman (AS)'],
    correctIndex: 1,
    explanation: 'Prophet Ibrahim and Prophet Ismail raised the foundations of the House of Allah while praying for acceptance.',
    source: 'Quran 2:127',
  },
  {
    id: 'q-11',
    topic: 'Hadith & Character',
    question: 'According to Sahih al-Bukhari 1, what are actions judged by?',
    options: ['Speed', 'Wealth', 'Intentions (Niyyah)', 'Popularity'],
    correctIndex: 2,
    explanation: 'The Prophet (peace be upon him) taught: "Actions are judged only by intentions."',
    source: 'Sahih al-Bukhari 1 · Sahih Muslim 1907',
  },
  {
    id: 'q-12',
    topic: 'Hadith & Character',
    question: 'In Jami’ at-Tirmidhi 1956, what simple warm gesture is described as charity?',
    options: ['Smiling at your brother', 'Speaking loudly', 'Walking quickly', 'Sleeping early'],
    correctIndex: 0,
    explanation: 'The Prophet (peace be upon him) said: "Your smiling in the face of your brother is charity for you."',
    source: "Jami' at-Tirmidhi 1956",
  },
  {
    id: 'q-13',
    topic: 'Hadith & Character',
    question: 'According to Sahih al-Bukhari 6464, which deeds are most beloved to Allah?',
    options: ['Large rare deeds only', 'Consistent deeds, even if small', 'Deeds done for praise', 'Secretly delaying prayer'],
    correctIndex: 1,
    explanation: 'Steadiness and consistency in good habits outweigh brief bursts of effort.',
    source: 'Sahih al-Bukhari 6464 · Sahih Muslim 2818',
  },
  {
    id: 'q-14',
    topic: 'Islamic History',
    question: 'Which event marks Year 1 of the Islamic Hijri calendar?',
    options: ['The Battle of Badr', 'The Hijrah (migration) to Madinah', 'The Conquest of Makkah', 'First Revelation in Hira'],
    correctIndex: 1,
    explanation: 'The Hijri calendar begins from the migration (Hijrah) of the Prophet and his Companions from Makkah to Madinah.',
    source: 'Established Islamic history',
  },
  {
    id: 'q-15',
    topic: 'Islamic History',
    question: 'What was the name of the cave where the first Quranic revelation ("Iqra") descended?',
    options: ['Cave of Thawr', 'Cave of Hira', 'Mount Uhud', 'Safah'],
    correctIndex: 1,
    explanation: 'Angel Jibril delivered the first verses of Surah Al-Alaq (96:1–5) to the Prophet in Cave Hira.',
    source: 'Sahih al-Bukhari 3',
  },
];

export interface ArabicLetter {
  id: string;
  letter: string;
  name: string;
  arabicName: string;
  sound: string;
  exampleWord: string;
  exampleTranslit: string;
  exampleMeaning: string;
}

export const ARABIC_ALPHABET: ArabicLetter[] = [
  { id: 'alif', letter: 'ا', name: 'Alif', arabicName: 'أَلِف', sound: 'aa / a', exampleWord: 'اللَّه', exampleTranslit: 'Allah', exampleMeaning: 'God, the One' },
  { id: 'ba', letter: 'ب', name: 'Ba', arabicName: 'بَاء', sound: 'b', exampleWord: 'بِسْمِ', exampleTranslit: 'Bismi', exampleMeaning: 'In the name of' },
  { id: 'ta', letter: 'ت', name: 'Ta', arabicName: 'تَاء', sound: 't', exampleWord: 'تَوْبَة', exampleTranslit: 'Tawbah', exampleMeaning: 'Repentance' },
  { id: 'tha', letter: 'ث', name: 'Tha', arabicName: 'ثَاء', sound: 'th (thin)', exampleWord: 'ثَوَاب', exampleTranslit: 'Thawab', exampleMeaning: 'Reward' },
  { id: 'jim', letter: 'ج', name: 'Jim', arabicName: 'جِيم', sound: 'j', exampleWord: 'جَنَّة', exampleTranslit: 'Jannah', exampleMeaning: 'Paradise / Garden' },
  { id: 'ha', letter: 'ح', name: 'Ha', arabicName: 'حَاء', sound: 'h (deep)', exampleWord: 'حَمْد', exampleTranslit: 'Hamd', exampleMeaning: 'Praise' },
  { id: 'kha', letter: 'خ', name: 'Kha', arabicName: 'خَاء', sound: 'kh', exampleWord: 'خَيْر', exampleTranslit: 'Khayr', exampleMeaning: 'Goodness' },
  { id: 'dal', letter: 'د', name: 'Dal', arabicName: 'دَال', sound: 'd', exampleWord: 'دُعَاء', exampleTranslit: "Du'a", exampleMeaning: 'Supplication' },
  { id: 'dhal', letter: 'ذ', name: 'Dhal', arabicName: 'ذَال', sound: 'dh (this)', exampleWord: 'ذِكْر', exampleTranslit: 'Dhikr', exampleMeaning: 'Remembrance' },
  { id: 'ra', letter: 'ر', name: 'Ra', arabicName: 'رَاء', sound: 'r', exampleWord: 'رَحْمَة', exampleTranslit: 'Rahmah', exampleMeaning: 'Mercy' },
  { id: 'zay', letter: 'ز', name: 'Zay', arabicName: 'زَاي', sound: 'z', exampleWord: 'زَكَاة', exampleTranslit: 'Zakah', exampleMeaning: 'Purifying charity' },
  { id: 'sin', letter: 'س', name: 'Sin', arabicName: 'سِين', sound: 's', exampleWord: 'سَلَام', exampleTranslit: 'Salam', exampleMeaning: 'Peace' },
  { id: 'shin', letter: 'ش', name: 'Shin', arabicName: 'شِين', sound: 'sh', exampleWord: 'شُكْر', exampleTranslit: 'Shukr', exampleMeaning: 'Gratitude' },
  { id: 'sad', letter: 'ص', name: 'Sad', arabicName: 'صَاد', sound: 's (emphatic)', exampleWord: 'صَبْر', exampleTranslit: 'Sabr', exampleMeaning: 'Patience' },
  { id: 'dad', letter: 'ض', name: 'Dad', arabicName: 'ضَاد', sound: 'd (emphatic)', exampleWord: 'ضِيَاء', exampleTranslit: 'Diya', exampleMeaning: 'Radiance' },
  { id: 'tah', letter: 'ط', name: 'Ta (emphatic)', arabicName: 'طَاء', sound: 't (heavy)', exampleWord: 'طَيِّب', exampleTranslit: 'Tayyib', exampleMeaning: 'Pure & good' },
  { id: 'zah', letter: 'ظ', name: 'Za (emphatic)', arabicName: 'ظَاء', sound: 'dh (heavy)', exampleWord: 'ظِلّ', exampleTranslit: 'Zill', exampleMeaning: 'Shade' },
  { id: 'ayn', letter: 'ع', name: 'Ayn', arabicName: 'عَيْن', sound: "'a (throat)", exampleWord: 'عِلْم', exampleTranslit: "'Ilm", exampleMeaning: 'Knowledge' },
  { id: 'ghayn', letter: 'غ', name: 'Ghayn', arabicName: 'غَيْن', sound: 'gh', exampleWord: 'غَفُور', exampleTranslit: 'Ghafur', exampleMeaning: 'All-Forgiving' },
  { id: 'fa', letter: 'ف', name: 'Fa', arabicName: 'فَاء', sound: 'f', exampleWord: 'فَجْر', exampleTranslit: 'Fajr', exampleMeaning: 'Dawn' },
  { id: 'qaf', letter: 'ق', name: 'Qaf', arabicName: 'قَاف', sound: 'q (deep)', exampleWord: 'قَلْب', exampleTranslit: 'Qalb', exampleMeaning: 'Heart' },
  { id: 'kaf', letter: 'ك', name: 'Kaf', arabicName: 'كَاف', sound: 'k', exampleWord: 'كِتَاب', exampleTranslit: 'Kitab', exampleMeaning: 'Book' },
  { id: 'lam', letter: 'ل', name: 'Lam', arabicName: 'لَام', sound: 'l', exampleWord: 'لُطْف', exampleTranslit: 'Lutf', exampleMeaning: 'Gentle kindness' },
  { id: 'mim', letter: 'م', name: 'Mim', arabicName: 'مِيم', sound: 'm', exampleWord: 'مَسْجِد', exampleTranslit: 'Masjid', exampleMeaning: 'Mosque' },
  { id: 'nun', letter: 'ن', name: 'Nun', arabicName: 'نُون', sound: 'n', exampleWord: 'نُور', exampleTranslit: 'Nur', exampleMeaning: 'Light' },
  { id: 'hah', letter: 'ه', name: 'Ha (soft)', arabicName: 'هَاء', sound: 'h (soft)', exampleWord: 'هُدًى', exampleTranslit: 'Huda', exampleMeaning: 'Guidance' },
  { id: 'waw', letter: 'و', name: 'Waw', arabicName: 'وَاو', sound: 'w / oo', exampleWord: 'وَقْت', exampleTranslit: 'Waqt', exampleMeaning: 'Time' },
  { id: 'ya', letter: 'ي', name: 'Ya', arabicName: 'يَاء', sound: 'y / ee', exampleWord: 'يَقِين', exampleTranslit: 'Yaqin', exampleMeaning: 'Certainty' },
];

export interface QuranicVocabItem {
  id: string;
  arabic: string;
  transliteration: string;
  meaning: string;
  exampleRef: string;
  category: 'Core Faith' | 'Worship' | 'Character' | 'Everyday';
}

export const QURANIC_VOCABULARY: QuranicVocabItem[] = [
  { id: 'v-rabb', arabic: 'رَبّ', transliteration: 'Rabb', meaning: 'Lord, Sustainer, Nurturer', exampleRef: 'Quran 1:2', category: 'Core Faith' },
  { id: 'v-rahman', arabic: 'الرَّحْمٰن', transliteration: 'Ar-Rahman', meaning: 'The Most Merciful', exampleRef: 'Quran 1:1', category: 'Core Faith' },
  { id: 'v-huda', arabic: 'هُدًى', transliteration: 'Huda', meaning: 'Guidance', exampleRef: 'Quran 2:2', category: 'Core Faith' },
  { id: 'v-nur', arabic: 'نُور', transliteration: 'Nur', meaning: 'Light', exampleRef: 'Quran 24:35', category: 'Core Faith' },
  { id: 'v-salah', arabic: 'صَلَاة', transliteration: 'Salah', meaning: 'Ritual Prayer', exampleRef: 'Quran 2:43', category: 'Worship' },
  { id: 'v-dhikr', arabic: 'ذِكْر', transliteration: 'Dhikr', meaning: 'Remembrance', exampleRef: 'Quran 13:28', category: 'Worship' },
  { id: 'v-dua', arabic: 'دُعَاء', transliteration: "Du'a", meaning: 'Supplication / Calling upon Allah', exampleRef: 'Quran 40:60', category: 'Worship' },
  { id: 'v-tawbah', arabic: 'تَوْبَة', transliteration: 'Tawbah', meaning: 'Sincere Repentance', exampleRef: 'Quran 66:8', category: 'Worship' },
  { id: 'v-sabr', arabic: 'صَبْر', transliteration: 'Sabr', meaning: 'Steadfast Patience', exampleRef: 'Quran 2:153', category: 'Character' },
  { id: 'v-shukr', arabic: 'شُكْر', transliteration: 'Shukr', meaning: 'Gratitude / Thankfulness', exampleRef: 'Quran 14:7', category: 'Character' },
  { id: 'v-rahmah', arabic: 'رَحْمَة', transliteration: 'Rahmah', meaning: 'Mercy & Compassion', exampleRef: 'Quran 21:107', category: 'Character' },
  { id: 'v-salam', arabic: 'سَلَام', transliteration: 'Salam', meaning: 'Peace & Safety', exampleRef: 'Quran 59:23', category: 'Everyday' },
  { id: 'v-khayr', arabic: 'خَيْر', transliteration: 'Khayr', meaning: 'Goodness & Benefit', exampleRef: 'Quran 2:148', category: 'Everyday' },
  { id: 'v-ilm', arabic: 'عِلْم', transliteration: "'Ilm", meaning: 'Knowledge', exampleRef: 'Quran 20:114', category: 'Everyday' },
  { id: 'v-qalb', arabic: 'قَلْب', transliteration: 'Qalb', meaning: 'Heart', exampleRef: 'Quran 26:89', category: 'Everyday' },
  { id: 'v-sirat', arabic: 'صِرَاط', transliteration: 'Sirat', meaning: 'Straight Path', exampleRef: 'Quran 1:6', category: 'Core Faith' },
];
