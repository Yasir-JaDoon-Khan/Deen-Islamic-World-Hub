import { PrayerName } from '../types';

export interface WrittenPrayerStep {
  id: string;
  stepNumber: string;
  title: string;
  posture: string;
  whenToSay: string;
  arabic: string;
  transliteration: string;
  translation: string;
  repetitions?: string;
  note?: string;
}

export interface DailyPrayerGuide {
  name: PrayerName;
  arabicName: string;
  timeWindow: string;
  totalSummary: string;
  rakaat: {
    label: string;
    count: number;
    type: 'Sunnah' | 'Fard' | 'Nafl' | 'Witr';
  }[];
  recitationStyle: string;
  description: string;
}

export interface EssentialSurah {
  id: string;
  number: string;
  name: string;
  arabicName: string;
  meaning: string;
  versesCount: string;
  arabic: string;
  transliteration: string;
  translation: string;
  usageNote: string;
}

export const SALAH_STEPS: WrittenPrayerStep[] = [
  {
    id: 'takbir',
    stepNumber: '01',
    title: 'Takbir al-Ihram (Opening Takbir)',
    posture: 'Standing (Qiyam)',
    whenToSay: 'Raise both hands to ear level or shoulders and begin the prayer',
    arabic: 'اللَّهُ أَكْبَرُ',
    transliteration: 'Allahu Akbar',
    translation: 'Allah is the Greatest.',
    note: 'Make your silent intention (niyyah) in your heart for the specific prayer you are offering before saying the opening Takbir.',
  },
  {
    id: 'sana',
    stepNumber: '02',
    title: 'Opening Supplication (Sana / Istiftah)',
    posture: 'Standing (Qiyam)',
    whenToSay: 'Recited silently in the first rak’at right after Takbir',
    arabic: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ اسْمُكَ، وَتَعَالَى جَدُّكَ، وَلَا إِلَهَ غَيْرُكَ',
    transliteration:
      "Subhaanaka Allahumma wa bihamdika, wa tabaarakasmuka, wa ta'aalaa jadduka, wa laa ilaaha ghayruk.",
    translation:
      'Glory be to You, O Allah, and all praise is due to You. Blessed is Your name, exalted is Your majesty, and there is no deity worthy of worship besides You.',
    note: 'Other authentic opening supplications from the Sunnah are also recited in different schools of thought.',
  },
  {
    id: 'taawwudh-tasmiyah',
    stepNumber: '03',
    title: 'Ta’awwudh & Tasmiyah',
    posture: 'Standing (Qiyam)',
    whenToSay: 'Recited quietly before Surah Al-Fatihah',
    arabic: 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ ۝ بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ',
    transliteration: "A'oodhu billaahi minash-shaytaanir-rajeem. Bismillaahir-rahmaanir-raheem.",
    translation:
      'I seek refuge in Allah from the accursed Satan. In the name of Allah, the Most Compassionate, the Most Merciful.',
  },
  {
    id: 'fatihah',
    stepNumber: '04',
    title: 'Surah Al-Fatihah (The Opening)',
    posture: 'Standing (Qiyam)',
    whenToSay: 'Recited in every rak’at of every prayer',
    arabic:
      'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ ۝ آمِين',
    transliteration:
      "Alhamdu lillaahi Rabbil-'aalameen. Ar-Rahmaanir-Raheem. Maaliki yawmid-deen. Iyyaaka na'budu wa iyyaaka nasta'een. Ihdinas-siraatal-mustaqeem. Siraatal-ladheena an'amta 'alayhim, ghayril-maghdoobi 'alayhim wa lad-daalleen. Ameen.",
    translation:
      'All praise is due to Allah, Lord of all worlds — the Most Compassionate, the Most Merciful, Master of the Day of Judgment. You alone we worship, and You alone we ask for help. Guide us along the straight path — the path of those You have blessed, not of those who earned anger or went astray. Amen.',
    note: 'After Surah Al-Fatihah in the first two rak’ats of Fard (and all rak’ats of Sunnah/Nafl/Witr), recite any short Surah or a few verses from the Quran.',
  },
  {
    id: 'ruku',
    stepNumber: '05',
    title: 'Ruku (Bowing)',
    posture: 'Bowing with back straight and hands on knees',
    whenToSay: 'Say "Allahu Akbar" while bowing, then recite quietly',
    arabic: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ',
    transliteration: "Subhaana Rabbiyal-'Azeem",
    translation: 'Glory be to my Lord, the Most Great.',
    repetitions: 'Recite 3 times (or any odd number)',
  },
  {
    id: 'qiyam-rise',
    stepNumber: '06',
    title: 'Rising from Ruku (Qawmah)',
    posture: 'Standing upright briefly after bowing',
    whenToSay: 'Say the first phrase while rising, and the second once standing',
    arabic: 'سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ ۝ رَبَّنَا وَلَكَ الْحَمْدُ',
    transliteration: "Sami'Allahu liman hamidah. Rabbanaa wa lakal-hamd.",
    translation: 'Allah hears the one who praises Him. Our Lord, to You belongs all praise.',
  },
  {
    id: 'sujood',
    stepNumber: '07',
    title: 'Sujood (Prostration)',
    posture: 'Forehead, nose, palms, knees, and toes touching the ground',
    whenToSay: 'Say "Allahu Akbar" going down, then recite quietly',
    arabic: 'سُبْحَانَ رَبِّيَ الْأَعْلَى',
    transliteration: "Subhaana Rabbiyal-A'laa",
    translation: 'Glory be to my Lord, the Most High.',
    repetitions: 'Recite 3 times (or any odd number)',
    note: 'Each rak’at has two prostrations separated by a calm moment of sitting.',
  },
  {
    id: 'jalsah',
    stepNumber: '08',
    title: 'Sitting Between Prostrations (Jalsah)',
    posture: 'Seated calmly between the two sujoods',
    whenToSay: 'Say "Allahu Akbar" sitting up, then pause and ask forgiveness',
    arabic: 'رَبِّ اغْفِرْ لِي، رَبِّ اغْفِرْ لِي',
    transliteration: 'Rabbighfir lee, Rabbighfir lee.',
    translation: 'My Lord, forgive me; my Lord, forgive me.',
  },
  {
    id: 'tashahhud',
    stepNumber: '09',
    title: 'Tashahhud (At-Tahiyyat)',
    posture: 'Sitting after the 2nd rak’at and in the final rak’at',
    whenToSay: 'Recited silently while seated; raise the index finger at "ash-hadu"',
    arabic:
      'التَّحِيَّاتُ لِلَّهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
    transliteration:
      "At-tahiyyaatu lillaahi was-salawaatu wat-tayyibaat. As-salaamu 'alayka ayyuhan-nabiyyu wa rahmatullaahi wa barakaatuh. As-salaamu 'alaynaa wa 'alaa 'ibaadillaahis-saaliheen. Ash-hadu allaa ilaaha illallaah, wa ash-hadu anna Muhammadan 'abduhu wa rasooluh.",
    translation:
      'All greetings, prayers, and pure words belong to Allah. Peace be upon you, O Prophet, and the mercy of Allah and His blessings. Peace be upon us and upon the righteous servants of Allah. I bear witness that there is no deity worthy of worship except Allah, and I bear witness that Muhammad is His servant and messenger.',
  },
  {
    id: 'durood',
    stepNumber: '10',
    title: 'Durood Ibrahim (Salawat)',
    posture: 'Final sitting (Qa’dah Akhirah)',
    whenToSay: 'Recited right after Tashahhud in the final rak’at',
    arabic:
      'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ ۝ اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ',
    transliteration:
      "Allahumma salli 'alaa Muhammadin wa 'alaa aali Muhammadin kamaa sallayta 'alaa Ibraaheema wa 'alaa aali Ibraaheema innaka Hameedun Majeed. Allahumma baarik 'alaa Muhammadin wa 'alaa aali Muhammadin kamaa baarakta 'alaa Ibraaheema wa 'alaa aali Ibraaheema innaka Hameedun Majeed.",
    translation:
      'O Allah, send blessings upon Muhammad and upon the family of Muhammad, as You sent blessings upon Ibrahim and upon the family of Ibrahim; indeed You are Praiseworthy and Glorious. O Allah, bless Muhammad and the family of Muhammad, as You blessed Ibrahim and the family of Ibrahim; indeed You are Praiseworthy and Glorious.',
  },
  {
    id: 'dua-before-salam',
    stepNumber: '11',
    title: 'Supplication Before Ending Prayer',
    posture: 'Final sitting (Qa’dah Akhirah)',
    whenToSay: 'Recited after Durood Ibrahim before turning the head for Salam',
    arabic:
      'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    transliteration:
      "Rabbanaa aatinaa fid-dunyaa hasanatan wa fil-aakhirati hasanatan wa qinaa 'adhaaban-naar.",
    translation:
      'Our Lord, grant us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.',
  },
  {
    id: 'salam',
    stepNumber: '12',
    title: 'Taslim (Closing Salam)',
    posture: 'Turn head gently right, then left',
    whenToSay: 'Ends the prayer',
    arabic: 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ',
    transliteration: "As-salaamu 'alaykum wa rahmatullah.",
    translation: 'Peace be upon you, and the mercy of Allah.',
    repetitions: 'Once to the right, once to the left',
  },
];

export const DAILY_PRAYER_GUIDES: DailyPrayerGuide[] = [
  {
    name: 'Fajr',
    arabicName: 'الفجر',
    timeWindow: 'True dawn until just before sunrise',
    totalSummary: '2 Sunnah · 2 Fard',
    rakaat: [
      { label: '2 Sunnah (Mu’akkadah)', count: 2, type: 'Sunnah' },
      { label: '2 Fard (Obligatory)', count: 2, type: 'Fard' },
    ],
    recitationStyle: 'Recited aloud in both Fard rak’ats when praying in congregation or alone.',
    description:
      'The tranquil dawn prayer opening the day with remembrance and light. Offer the two emphasized Sunnah rak’ats first, followed by two Fard rak’ats.',
  },
  {
    name: 'Dhuhr',
    arabicName: 'الظهر',
    timeWindow: 'After the sun passes zenith until afternoon shadow length',
    totalSummary: '4 Sunnah · 4 Fard · 2 Sunnah · 2 Nafl',
    rakaat: [
      { label: '4 Sunnah (before)', count: 4, type: 'Sunnah' },
      { label: '4 Fard (Obligatory)', count: 4, type: 'Fard' },
      { label: '2 Sunnah (after)', count: 2, type: 'Sunnah' },
      { label: '2 Nafl (optional)', count: 2, type: 'Nafl' },
    ],
    recitationStyle: 'All rak’ats are recited silently (quietly).',
    description:
      'The midday pause restoring presence and gratitude in the middle of work and daily responsibilities. On Fridays, Dhuhr is replaced by Jumu’ah prayer in congregation.',
  },
  {
    name: 'Asr',
    arabicName: 'العصر',
    timeWindow: 'Mid-afternoon until just before sunset',
    totalSummary: '4 Sunnah (optional) · 4 Fard',
    rakaat: [
      { label: '4 Sunnah (Ghayr Mu’akkadah)', count: 4, type: 'Sunnah' },
      { label: '4 Fard (Obligatory)', count: 4, type: 'Fard' },
    ],
    recitationStyle: 'All rak’ats are recited silently.',
    description:
      'The afternoon prayer marking the turning of the day toward evening. Known in the Quran as a cherished prayer guarded with steady attention.',
  },
  {
    name: 'Maghrib',
    arabicName: 'المغرب',
    timeWindow: 'Right after sunset until twilight fades',
    totalSummary: '3 Fard · 2 Sunnah · 2 Nafl',
    rakaat: [
      { label: '3 Fard (Obligatory)', count: 3, type: 'Fard' },
      { label: '2 Sunnah (after)', count: 2, type: 'Sunnah' },
      { label: '2 Nafl (optional)', count: 2, type: 'Nafl' },
    ],
    recitationStyle: 'First 2 Fard rak’ats aloud; 3rd rak’at silently (Surah Al-Fatihah only).',
    description:
      'The sunset prayer offered promptly as daylight gives way to evening. Sit for Tashahhud after the second rak’at, then complete the third.',
  },
  {
    name: 'Isha',
    arabicName: 'العشاء',
    timeWindow: 'Nightfall until before true dawn',
    totalSummary: '4 Sunnah (opt.) · 4 Fard · 2 Sunnah · 2 Nafl · 3 Witr',
    rakaat: [
      { label: '4 Sunnah (optional)', count: 4, type: 'Sunnah' },
      { label: '4 Fard (Obligatory)', count: 4, type: 'Fard' },
      { label: '2 Sunnah (after)', count: 2, type: 'Sunnah' },
      { label: '2 Nafl (optional)', count: 2, type: 'Nafl' },
      { label: '3 Witr (with Dua Qunoot)', count: 3, type: 'Witr' },
    ],
    recitationStyle: 'First 2 Fard rak’ats aloud; 3rd and 4th rak’ats silently.',
    description:
      'The night prayer concluding the daily rhythm in peace, traditionally followed by the odd-numbered Witr prayer reciting Dua Qunoot.',
  },
];

export const ESSENTIAL_SURAHS: EssentialSurah[] = [
  {
    id: 'surah-ikhlas',
    number: '112',
    name: 'Surah Al-Ikhlas',
    arabicName: 'سورة الإخلاص',
    meaning: 'Sincerity / Pure Monotheism',
    versesCount: '4 verses',
    arabic:
      'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ ۝ قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
    transliteration:
      'Qul Huwallaahu Ahad. Allaahus-Samad. Lam yalid wa lam yoolad. Wa lam yakul-lahoo kufuwan ahad.',
    translation:
      'Say, He is Allah, the One. Allah, the Eternal Refuge. He neither begets nor is born, nor is there to Him any equivalent.',
    usageNote: 'Frequently recited in daily prayers and evening protection adhkar.',
  },
  {
    id: 'surah-kawthar',
    number: '108',
    name: 'Surah Al-Kawthar',
    arabicName: 'سورة الكوثر',
    meaning: 'Abundance',
    versesCount: '3 verses',
    arabic:
      'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ ۝ إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ ۝ فَصَلِّ لِرَبِّكَ وَانْحَرْ ۝ إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ',
    transliteration:
      "Innaa a'taynākal-kawthar. Fasalli lirabbika wanhar. Inna shaani'aka huwal-abtar.",
    translation:
      'Indeed, We have granted you abundance. So pray to your Lord and sacrifice. Indeed, your enemy is the one cut off.',
    usageNote: 'The shortest Surah of the Quran — easy to memorize and recite in Salah.',
  },
  {
    id: 'surah-asr',
    number: '103',
    name: 'Surah Al-Asr',
    arabicName: 'سورة العصر',
    meaning: 'The Declining Day / Time',
    versesCount: '3 verses',
    arabic:
      'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ ۝ وَالْعَصْرِ ۝ إِنَّ الْإِنسَانَ لَفِي خُسْرٍ ۝ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ',
    transliteration:
      "Wal-'asr. Innal-insaana lafee khusr. Illal-ladheena aamanoo wa 'amilus-saalihaati wa tawaasaw bil-haqqi wa tawaasaw bis-sabr.",
    translation:
      'By time, indeed humanity is in loss — except for those who believe, do righteous deeds, advise each other to truth, and advise each other to patience.',
    usageNote: 'A timeless reminder on valuing time, faith, good deeds, and patience.',
  },
  {
    id: 'surah-falaq',
    number: '113',
    name: 'Surah Al-Falaq',
    arabicName: 'سورة الفلق',
    meaning: 'The Daybreak',
    versesCount: '5 verses',
    arabic:
      'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ ۝ قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ',
    transliteration:
      "Qul a'oodhu birabbil-falaq. Min sharri maa khalaq. Wa min sharri ghaasiqin idhaa waqab. Wa min sharrin-naffaathaati fil-'uqad. Wa min sharri haasidin idhaa hasad.",
    translation:
      'Say, I seek refuge in the Lord of daybreak, from the evil of what He created, from the evil of darkness when it settles, from the evil of blowers in knots, and from the evil of an envier when he envies.',
    usageNote: 'One of the two Surahs of refuge (Al-Mu’awwidhatayn), recited in prayer and before sleep.',
  },
  {
    id: 'surah-nas',
    number: '114',
    name: 'Surah An-Nas',
    arabicName: 'سورة الناس',
    meaning: 'Mankind',
    versesCount: '6 verses',
    arabic:
      'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ ۝ قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ',
    transliteration:
      "Qul a'oodhu birabbin-naas. Malikin-naas. Ilaahin-naas. Min sharril-waswaasil-khannaas. Alladhee yuwaswisu fee sudoorin-naas. Minal-jinnati wan-naas.",
    translation:
      'Say, I seek refuge in the Lord of mankind, the Sovereign of mankind, the God of mankind, from the evil of the retreating whisperer who whispers into the breasts of mankind, from among the jinn and mankind.',
    usageNote: 'The closing Surah of the Quran — recited for spiritual protection and peace.',
  },
];

export const SPECIAL_WRITTEN_PRAYERS: WrittenPrayerStep[] = [
  {
    id: 'dua-qunoot',
    stepNumber: 'Witr',
    title: 'Dua Qunoot (Hanafi & Common Tradition)',
    posture: 'Standing in the 3rd rak’at of Witr',
    whenToSay: 'Recited after saying Takbir and raising hands following the Surah in the 3rd rak’at of Witr',
    arabic:
      'اللَّهُمَّ إِنَّا نَسْتَعِينُكَ وَنَسْتَغْفِرُكَ وَنُؤْمِنُ بِكَ وَنَتَوَكَّلُ عَلَيْكَ وَنُثْنِي عَلَيْكَ الْخَيْرَ، وَنَشْكُرُكَ وَلَا نَكْفُرُكَ، وَنَخْلَعُ وَنَتْرُكُ مَنْ يَفْجُرُكَ، اللَّهُمَّ إِيَّاكَ نَعْبُدُ وَلَكَ نُصَلِّي وَنَسْجُدُ، وَإِلَيْكَ نَسْعَى وَنَحْفِدُ، نَرْجُو رَحْمَتَكَ وَنَخْشَى عَذَابَكَ، إِنَّ عَذَابَكَ بِالْكُفَّارِ مُلْحِقٌ',
    transliteration:
      "Allahumma innaa nasta'eenuka wa nastaghfiruka wa nu'minu bika wa natawakkalu 'alayka wa nuthnee 'alaykal-khayr, wa nashkuruka wa laa nakfuruka, wa nakhla'u wa natruku man yafjuruk. Allahumma iyyaaka na'budu wa laka nusallee wa nasjudu, wa ilayka nas'aa wa nahfidu, narjoo rahmataka wa nakhshaa 'adhaabaka, inna 'adhaabaka bil-kuffaari mulhiq.",
    translation:
      'O Allah, we seek Your help, ask Your forgiveness, believe in You, rely upon You, and praise You with all goodness. We thank You and are not ungrateful to You, and we distance ourselves from whoever disobeys You. O Allah, You alone we worship, to You we pray and prostrate, toward You we hasten and serve. We hope for Your mercy and fear Your punishment; surely Your punishment overtakes those who reject truth.',
    note: 'In the Shafi’i and Hanbali traditions, the shorter prophetic Dua Qunoot ("Allahummah-dinee feeman hadayt…") is commonly recited.',
  },
  {
    id: 'ayatul-kursi',
    stepNumber: '2:255',
    title: 'Ayatul Kursi (The Verse of the Throne)',
    posture: 'After every Fard prayer & before sleep',
    whenToSay: 'Recommended to recite silently after completing each obligatory prayer',
    arabic:
      'اللَّهُ لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    transliteration:
      "Allahu laa ilaaha illaa huwal-hayyul-qayyoom. Laa ta'khudhuhu sinatun wa laa nawm. Lahu maa fis-samaawaati wa maa fil-ard. Man dhal-ladhee yashfa'u 'indahu illaa bi-idhnih. Ya'lamu maa bayna aydeehim wa maa khalfahum, wa laa yuheetoona bi-shay'im min 'ilmihi illaa bi-maa shaa'. Wasi'a kursiyyuhus-samaawaati wal-ard, wa laa ya'ooduhu hifzuhumaa, wa huwal-'aliyyul-'azeem.",
    translation:
      'Allah — there is no deity except Him, the Ever-Living, the Sustainer of all existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth. Who is it that can intercede with Him except by His permission? He knows what is before them and what will be after them, and they encompass nothing of His knowledge except what He wills. His Kursi extends over the heavens and the earth, and their preservation tires Him not. And He is the Most High, the Most Great.',
    note: 'Surah Al-Baqarah 2:255 — one of the most treasured verses in the Quran for protection and reflection.',
  },
  {
    id: 'post-salah-tasbih',
    stepNumber: 'After',
    title: 'Post-Prayer Remembrance (Tasbih Fatimah)',
    posture: 'Seated calmly after Salam',
    whenToSay: 'Recited immediately after concluding any obligatory prayer',
    arabic: 'أَسْتَغْفِرُ اللَّهَ (٣×) ۝ سُبْحَانَ اللَّهِ (٣٣×) ۝ الْحَمْدُ لِلَّهِ (٣٣×) ۝ اللَّهُ أَكْبَرُ (٣٤×)',
    transliteration:
      'Astaghfirullah (3×). SubhanAllah (33×). Alhamdulillah (33×). Allahu Akbar (34×).',
    translation:
      'I seek forgiveness from Allah (3×). Glory be to Allah (33×). All praise is due to Allah (33×). Allah is the Greatest (34×).',
    note: 'You can track these counts effortlessly inside the Tasbih tab.',
  },
];
