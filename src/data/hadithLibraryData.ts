export type HadithCategory =
  | 'Faith & Intention'
  | 'Character & Manners'
  | 'Prayer & Worship'
  | 'Quran & Knowledge'
  | 'Mercy & Family'
  | 'Remembrance & Dua';

export interface AuthenticHadith {
  id: string;
  collection:
    | 'Sahih al-Bukhari'
    | 'Sahih Muslim'
    | "Jami' at-Tirmidhi"
    | 'Sunan Abi Dawud'
    | 'Sunan Ibn Majah'
    | "Al-Arba'in an-Nawawiyyah";
  reference: string;
  grade: 'Sahih' | 'Hasan Sahih';
  narrator: string;
  category: HadithCategory;
  title: string;
  arabic: string;
  transliteration: string;
  translation: string;
  reflectionNote: string;
}

export const HADITH_CATEGORIES: HadithCategory[] = [
  'Faith & Intention',
  'Character & Manners',
  'Prayer & Worship',
  'Quran & Knowledge',
  'Mercy & Family',
  'Remembrance & Dua',
];

export const AUTHENTIC_HADITHS: AuthenticHadith[] = [
  {
    id: 'h-intentions',
    collection: 'Sahih al-Bukhari',
    reference: 'Sahih al-Bukhari 1 (also Sahih Muslim 1907)',
    grade: 'Sahih',
    narrator: 'Umar ibn al-Khattab (may Allah be pleased with him)',
    category: 'Faith & Intention',
    title: 'Actions Are by Intentions',
    arabic: 'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى',
    transliteration: "Innamal-a'malu bin-niyyat, wa innama likullimri'in ma nawa.",
    translation:
      'Actions are judged only by intentions, and every person will have only what they intended.',
    reflectionNote:
      'Scholarly note: Classical scholars (such as Imam al-Nawawi in Sharh Sahih Muslim) place this hadith at the foundation of Islamic worship and everyday sincerity.',
  },
  {
    id: 'h-best-learn-quran',
    collection: 'Sahih al-Bukhari',
    reference: 'Sahih al-Bukhari 5027',
    grade: 'Sahih',
    narrator: 'Uthman ibn Affan (may Allah be pleased with him)',
    category: 'Quran & Knowledge',
    title: 'The Best Are Those Who Learn and Teach the Quran',
    arabic: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
    transliteration: "Khayrukum man ta'allamal-Qur'ana wa 'allamah.",
    translation: 'The best among you are those who learn the Quran and teach it.',
    reflectionNote:
      'Encourages lifelong study of recitation, meaning, and sharing beneficial Quranic guidance with family and community.',
  },
  {
    id: 'h-seek-knowledge',
    collection: 'Sahih Muslim',
    reference: 'Sahih Muslim 2699',
    grade: 'Sahih',
    narrator: 'Abu Hurairah (may Allah be pleased with him)',
    category: 'Quran & Knowledge',
    title: 'The Path to Paradise Through Knowledge',
    arabic: 'مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا، سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ',
    transliteration: "Man salaka tariqan yaltamisu fihi 'ilman, sahhalallahu lahu bihi tariqan ilal-jannah.",
    translation:
      'Whoever follows a path in pursuit of knowledge, Allah will make easy for him a path to Paradise.',
    reflectionNote:
      'Paired in the same narration with gathering to recite and study the Book of Allah, upon which tranquility (sakinah) descends.',
  },
  {
    id: 'h-religion-sincerity',
    collection: 'Sahih Muslim',
    reference: 'Sahih Muslim 55',
    grade: 'Sahih',
    narrator: 'Tamim ad-Dari (may Allah be pleased with him)',
    category: 'Faith & Intention',
    title: 'The Religion Is Sincere Advice',
    arabic: 'الدِّينُ النَّصِيحَةُ',
    transliteration: 'Ad-dinu an-nasihah.',
    translation:
      'The religion is sincerity (sincere good counsel) — toward Allah, His Book, His Messenger, the leaders of the Muslims, and the general people.',
    reflectionNote:
      'An-Nawawi noted that nasihah encompasses sincere love for truth, loyalty to guidance, and wishing good for others.',
  },
  {
    id: 'h-character-smile',
    collection: "Jami' at-Tirmidhi",
    reference: "Jami' at-Tirmidhi 1956",
    grade: 'Hasan Sahih',
    narrator: 'Abu Dharr (may Allah be pleased with him)',
    category: 'Character & Manners',
    title: 'Smiling Is Charity',
    arabic: 'تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ',
    transliteration: 'Tabassumuka fi wajhi akhika laka sadaqah.',
    translation: 'Your smiling in the face of your brother is charity for you.',
    reflectionNote:
      'Shows that kindness, warmth, and small everyday courtesies carry spiritual reward alongside formal charity.',
  },
  {
    id: 'h-best-character',
    collection: 'Sahih al-Bukhari',
    reference: 'Sahih al-Bukhari 3559',
    grade: 'Sahih',
    narrator: 'Abdullah ibn Amr (may Allah be pleased with them)',
    category: 'Character & Manners',
    title: 'The Best Among You in Character',
    arabic: 'إِنَّ مِنْ خِيَارِكُمْ أَحْسَنَكُمْ أَخْلَاقًا',
    transliteration: 'Inna min khiyarikum ahsanakum akhlaqa.',
    translation: 'Indeed, the best among you are those who have the best character.',
    reflectionNote:
      'In prophetic teaching, excellent character (husn al-khuluq) includes patience, truthfulness, gentleness, and restraint from harm.',
  },
  {
    id: 'h-speak-good',
    collection: 'Sahih al-Bukhari',
    reference: 'Sahih al-Bukhari 6018 (also Sahih Muslim 47)',
    grade: 'Sahih',
    narrator: 'Abu Hurairah (may Allah be pleased with him)',
    category: 'Character & Manners',
    title: 'Speak Good or Remain Silent',
    arabic: 'مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ',
    transliteration: "Man kana yu'minu billahi wal-yawmil-akhiri fal-yaqul khayran aw li-yasmut.",
    translation:
      'Whoever believes in Allah and the Last Day should speak what is good or remain silent.',
    reflectionNote:
      'A timeless safeguard against gossip, harshness, and careless speech—both in person and online.',
  },
  {
    id: 'h-prayer-pillar',
    collection: 'Sahih al-Bukhari',
    reference: 'Sahih al-Bukhari 8 (also Sahih Muslim 16)',
    grade: 'Sahih',
    narrator: 'Abdullah ibn Umar (may Allah be pleased with them)',
    category: 'Prayer & Worship',
    title: 'Islam Is Built Upon Five Pillars',
    arabic:
      'بُنِيَ الإِسْلاَمُ عَلَى خَمْسٍ شَهَادَةِ أَنْ لاَ إِلَهَ إِلاَّ اللَّهُ وَأَنَّ مُحَمَّدًا رَسُولُ اللَّهِ، وَإِقَامِ الصَّلاَةِ، وَإِيتَاءِ الزَّكَاةِ، وَالْحَجِّ، وَصَوْمِ رَمَضَانَ',
    transliteration:
      "Buniyal-Islamu 'ala khams: shahadati an la ilaha illallahu wa anna Muhammadan rasulullah, wa iqamis-salah, wa ita'iz-zakah, wal-hajj, wa sawmi Ramadan.",
    translation:
      'Islam is built upon five pillars: testifying that there is no god worthy of worship except Allah and that Muhammad is the Messenger of Allah, establishing prayer, paying zakah, performing Hajj, and fasting Ramadan.',
    reflectionNote:
      'Provides the core framework for daily worship and lifelong devotion.',
  },
  {
    id: 'h-cleanliness-faith',
    collection: 'Sahih Muslim',
    reference: 'Sahih Muslim 223',
    grade: 'Sahih',
    narrator: 'Abu Malik al-Ashari (may Allah be pleased with him)',
    category: 'Prayer & Worship',
    title: 'Purity Is Half of Faith',
    arabic: 'الطُّهُورُ شَطْرُ الإِيمَانِ وَالْحَمْدُ لِلَّهِ تَمْلأُ الْمِيزَانَ',
    transliteration: "At-tuhuru shatrul-iman, wal-hamdulillahi tamla'ul-mizan.",
    translation:
      'Purification is half of faith, and Alhamdulillah (all praise is for Allah) fills the scale.',
    reflectionNote:
      'Scholars explain that purification encompasses both physical cleanliness (wudu/ghusl) and inner purity of the heart.',
  },
  {
    id: 'h-light-words',
    collection: 'Sahih al-Bukhari',
    reference: 'Sahih al-Bukhari 6406 (also Sahih Muslim 2694)',
    grade: 'Sahih',
    narrator: 'Abu Hurairah (may Allah be pleased with him)',
    category: 'Remembrance & Dua',
    title: 'Two Words Light on the Tongue, Heavy on the Scale',
    arabic:
      'كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ، ثَقِيلَتَانِ فِي الْمِيزَانِ، حَبِيبَتَانِ إِلَى الرَّحْمَنِ: سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    transliteration:
      "Kalimatan khafifatan 'alal-lisan, thaqilatan fil-mizan, habibatan ilar-Rahman: SubhanAllahi wa bihamdihi, SubhanAllahil-'Azim.",
    translation:
      'Two words are light on the tongue, heavy on the scale, and beloved to the Most Merciful: Glory be to Allah and praise Him; Glory be to Allah the Almighty.',
    reflectionNote:
      'This is also the concluding narration of Imam al-Bukhari’s entire Sahih collection.',
  },
  {
    id: 'h-mercy-people',
    collection: 'Sahih al-Bukhari',
    reference: 'Sahih al-Bukhari 6013 (also Sahih Muslim 2319)',
    grade: 'Sahih',
    narrator: 'Jarir ibn Abdullah (may Allah be pleased with him)',
    category: 'Mercy & Family',
    title: 'Show Mercy to Receive Mercy',
    arabic: 'لَا يَرْحَمُ اللَّهُ مَنْ لَا يَرْحَمُ النَّاسَ',
    transliteration: 'La yarhamullahu man la yarhamun-nas.',
    translation: 'Allah will not be merciful to one who does not show mercy to people.',
    reflectionNote:
      'Mercy toward elders, children, neighbors, and even animals reflects sincere gratitude for Allah’s mercy.',
  },
  {
    id: 'h-mother-kindness',
    collection: 'Sahih al-Bukhari',
    reference: 'Sahih al-Bukhari 5971 (also Sahih Muslim 2548)',
    grade: 'Sahih',
    narrator: 'Abu Hurairah (may Allah be pleased with him)',
    category: 'Mercy & Family',
    title: 'Honoring Your Mother and Father',
    arabic: 'أُمُّكَ، ثُمَّ أُمُّكَ، ثُمَّ أُمُّكَ، ثُمَّ أَبُوكَ',
    transliteration: 'Ummuka, thumma ummuka, thumma ummuka, thumma abuk.',
    translation:
      'When asked who is most deserving of good companionship, the Prophet replied: "Your mother," then "Your mother," then "Your mother," then "Your father."',
    reflectionNote:
      'Highlights the immense honor and gentle care owed to parents throughout life.',
  },
  {
    id: 'h-ease-hardship',
    collection: 'Sahih Muslim',
    reference: 'Sahih Muslim 2699',
    grade: 'Sahih',
    narrator: 'Abu Hurairah (may Allah be pleased with him)',
    category: 'Mercy & Family',
    title: 'Relieving a Believer’s Hardship',
    arabic: 'وَاللَّهُ فِي عَوْنِ الْعَبْدِ مَا كَانَ الْعَبْدُ فِي عَوْنِ أَخِيهِ',
    transliteration: "Wallahu fi 'awnil-'abdi ma kanal-'abdu fi 'awni akhih.",
    translation:
      'Allah helps His servant as long as the servant continues to help his brother or sister.',
    reflectionNote:
      'Even relieving a small burden—through patience, guidance, or practical help—draws divine assistance.',
  },
  {
    id: 'h-moderation-deeds',
    collection: 'Sahih al-Bukhari',
    reference: 'Sahih al-Bukhari 6464 (also Sahih Muslim 2818)',
    grade: 'Sahih',
    narrator: 'Aisha (may Allah be pleased with her)',
    category: 'Prayer & Worship',
    title: 'Consistent Small Deeds Are Most Beloved',
    arabic: 'أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ',
    transliteration: "Ahabbul-a'mali ilallahi adwamuha wa in qall.",
    translation:
      'The deeds most beloved to Allah are those done consistently, even if they are small.',
    reflectionNote:
      'A gentle encouragement for daily Quran reading, dhikr, and timely prayer—steadiness beats short bursts.',
  },
  {
    id: 'h-dua-worship',
    collection: "Jami' at-Tirmidhi",
    reference: "Jami' at-Tirmidhi 3372 (also Sunan Abi Dawud 1479)",
    grade: 'Hasan Sahih',
    narrator: "An-Nu'man ibn Bashir (may Allah be pleased with him)",
    category: 'Remembrance & Dua',
    title: 'Supplication Is Worship',
    arabic: 'الدُّعَاءُ هُوَ الْعِبَادَةُ',
    transliteration: "Ad-du'a'u huwal-'ibadah.",
    translation: 'Supplication (dua) is the very essence of worship.',
    reflectionNote:
      'The Prophet then recited Surah Ghafir (40:60): "Call upon Me; I will respond to you."',
  },
  {
    id: 'h-do-not-be-angry',
    collection: 'Sahih al-Bukhari',
    reference: 'Sahih al-Bukhari 6116',
    grade: 'Sahih',
    narrator: 'Abu Hurairah (may Allah be pleased with him)',
    category: 'Character & Manners',
    title: 'Do Not Give In to Anger',
    arabic: 'لَا تَغْضَبْ',
    transliteration: 'La taghdab.',
    translation:
      'A man asked the Prophet for advice. He said: "Do not become angry." The man repeated his request several times, and each time he replied: "Do not become angry."',
    reflectionNote:
      'Emotional restraint protects relationships, clear judgment, and spiritual peace.',
  },
  {
    id: 'h-leave-doubt',
    collection: "Al-Arba'in an-Nawawiyyah",
    reference: "An-Nawawi's 40 Hadith #11 (Jami' at-Tirmidhi 2518)",
    grade: 'Hasan Sahih',
    narrator: 'Al-Hasan ibn Ali (may Allah be pleased with them)',
    category: 'Faith & Intention',
    title: 'Leave What Causes Doubt',
    arabic: 'دَعْ مَا يَرِيبُكَ إِلَى مَا لَا يَرِيبُكَ',
    transliteration: "Da' ma yaribuka ila ma la yaribuk.",
    translation: 'Leave that which makes you doubt for that which does not make you doubt.',
    reflectionNote:
      'Guides believers toward clarity, verified knowledge, and peace of conscience.',
  },
  {
    id: 'h-love-for-brother',
    collection: 'Sahih al-Bukhari',
    reference: 'Sahih al-Bukhari 13 (also Sahih Muslim 45)',
    grade: 'Sahih',
    narrator: 'Anas ibn Malik (may Allah be pleased with him)',
    category: 'Character & Manners',
    title: 'Love for Others What You Love for Yourself',
    arabic: 'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ',
    transliteration: "La yu'minu ahadukum hatta yuhibba li-akhihi ma yuhibbu li-nafsih.",
    translation:
      'None of you truly believes until he loves for his brother what he loves for himself.',
    reflectionNote:
      'Imam an-Nawawi notes this refers to universal good, compassion, and fairness.',
  },
];
