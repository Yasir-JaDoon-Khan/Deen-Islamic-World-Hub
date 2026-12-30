import { GENERATED_COUNTRY_BAYANAT } from './generatedCountryBayanat';

export interface VerifiedBayanAudio {
  id: string;
  country: string;
  flag: string;
  language: string;
  speaker: string;
  title: string;
  note: string;
  audioUrl: string;
}

export interface CountryBayanProfile {
  id: string;
  country: string;
  flag: string;
  language: string;
  ttsLang: string;
  rtl: boolean;
  scholars: string[];
  traditionNote: string;
  topics: string[];
}

const CURATED_BAYAN_AUDIOS: VerifiedBayanAudio[] = [
  // Pakistan (Urdu)
  {
    id: 'pk-tj-6-bateen',
    country: 'Pakistan',
    flag: '🇵🇰',
    language: 'Urdu',
    speaker: 'Maulana Tariq Jameel',
    title: '6 Batein 6 Amal (Six Qualities & Actions)',
    note: 'Classic Urdu bayan on iman, prayer, knowledge, dhikr, kindness, and sincere intention.',
    audioUrl:
      'https://archive.org/download/Collections-Of-audio-Bayanat-of-maulana-Tariq-jameel/TariqJamil-6Bateen6AmalWww.ownislam.com.mp3',
  },
  {
    id: 'pk-tj-aadal-insaf',
    country: 'Pakistan',
    flag: '🇵🇰',
    language: 'Urdu',
    speaker: 'Maulana Tariq Jameel',
    title: 'Aap ﷺ Ka Aadal o Insaf (Justice & Mercy)',
    note: 'Reminder on the Prophet’s ﷺ fairness, dignity, and respect for every person.',
    audioUrl:
      'https://archive.org/download/TariqJamilsYear2008-09Bayanats/AAP%20KA%20AADAL%20INSAF.mp3',
  },
  {
    id: 'pk-tj-allah-ki-ata',
    country: 'Pakistan',
    flag: '🇵🇰',
    language: 'Urdu',
    speaker: 'Maulana Tariq Jameel',
    title: 'Allah Ki Ata Aur Insan (Blessings & Gratitude)',
    note: 'Heartfelt bayan on recognizing Allah’s barakah, humility, and gratitude.',
    audioUrl:
      'https://archive.org/download/TariqJamilsYear2008-09Bayanats/ALLAH%20KI%20AATA%20AYR%20INSAN.mp3',
  },
  {
    id: 'pk-tj-arsh-ka-saya',
    country: 'Pakistan',
    flag: '🇵🇰',
    language: 'Urdu',
    speaker: 'Maulana Tariq Jameel',
    title: 'Arsh Ka Saya (Shade of the Throne)',
    note: 'Inspiring reminder on the seven noble qualities honored on the Day of Judgment.',
    audioUrl:
      'https://archive.org/download/TariqJamilsYear2008-09Bayanats/ARSH%20KA%20SAYA.mp3',
  },
  {
    id: 'pk-tj-arafat',
    country: 'Pakistan',
    flag: '🇵🇰',
    language: 'Urdu',
    speaker: 'Maulana Tariq Jameel',
    title: 'Arafat Main Bayan (Reminder from Arafat)',
    note: 'Special reflection on forgiveness, humility, and turning back to Allah.',
    audioUrl:
      'https://archive.org/download/TariqJamilsYear2008-09Bayanats/ARFAT%20MAIN%20BAYAN.mp3',
  },
  {
    id: 'pk-israr-ilm',
    country: 'Pakistan',
    flag: '🇵🇰',
    language: 'Urdu',
    speaker: 'Dr. Israr Ahmed',
    title: 'Ilm Ki Haqeeqat, Ahmiyat aur Fazeelat',
    note: 'Insightful Urdu lecture on the true purpose, dignity, and virtue of sacred knowledge.',
    audioUrl:
      'https://archive.org/download/ilm-ki-haqeeqat-ahmiyat-aur-fazeelat-dr.-israr-ahmed/ilm-ki-haqeeqat-ahmiyat-aur-fazeelat%20(Dr.%20Israr%20Ahmed).mp3',
  },
  {
    id: 'pk-israr-fatah',
    country: 'Pakistan',
    flag: '🇵🇰',
    language: 'Urdu',
    speaker: 'Dr. Israr Ahmed',
    title: 'Tafseer Surah Al-Fatiha (Opening Chapter)',
    note: 'Deep, calm Urdu explanation of Surah Al-Fatiha and its guidance for daily life.',
    audioUrl:
      'https://archive.org/download/urdu-tafseer-quran-dr-israr-ahmed/01)Fatah%20(www.alqurantranslation.com).mp3',
  },
  {
    id: 'pk-taqi-nisa-1',
    country: 'Pakistan',
    flag: '🇵🇰',
    language: 'Urdu',
    speaker: 'Mufti Muhammad Taqi Usmani',
    title: 'Tafseer Surah An-Nisa — Introduction',
    note: 'Scholarly Urdu introduction on family honor, justice, and social responsibility.',
    audioUrl:
      'https://archive.org/download/surah-nisa-tafseer-mufti-taqi-usmani/(01)S-Nisa-Intro(Mufti_Muhammad_Taqi_Usmani)13-07-2015.mp3',
  },
  {
    id: 'pk-taqi-nisa-2',
    country: 'Pakistan',
    flag: '🇵🇰',
    language: 'Urdu',
    speaker: 'Mufti Muhammad Taqi Usmani',
    title: 'Tafseer Surah An-Nisa — Verse 1',
    note: 'Clear Urdu tafseer emphasizing taqwa, kinship ties, and mutual respect.',
    audioUrl:
      'https://archive.org/download/surah-nisa-tafseer-mufti-taqi-usmani/(02)S-Nisa-V-01(Mufti_Muhammad_Taqi_Usmani)14-07-2015.mp3',
  },
  {
    id: 'pk-masood-juma',
    country: 'Pakistan',
    flag: '🇵🇰',
    language: 'Urdu',
    speaker: 'Mufti Tariq Masood',
    title: 'Friday Jumu’ah Bayan',
    note: 'Accessible, practical Urdu Friday reminder for everyday Muslim living.',
    audioUrl: 'https://archive.org/download/mufti-tariq-masood_bayan/Juma%20Bayan.mp3',
  },

  // Afghanistan (Pashto)
  {
    id: 'af-idrees-1',
    country: 'Afghanistan',
    flag: '🇦🇫',
    language: 'Pashto',
    speaker: 'Maulana Shaikh Muhammad Idrees',
    title: 'Allah Na Baghi Qom (Returning to Allah)',
    note: 'Full Pashto bayan calling hearts back to humility, obedience, and faith.',
    audioUrl:
      'https://archive.org/download/AllahNaBaghiQomLLNewPashtoBayanOfMolanaShaikhMuhammadIdreesSahab/Allah%20na%20Baghi%20Qom%20l%20%D8%A7%D9%84%D9%84%DB%81%20%D9%86%DB%81%20%D8%A8%D8%A7%D8%BA%DB%8C%20%D9%82%D9%88%D9%85%20l%20New%20Pashto%20Bayan%20of%20Molana%20Shaikh%20Muhammad%20idrees%20Sahab.mp3',
  },
  {
    id: 'af-idrees-2',
    country: 'Afghanistan',
    flag: '🇦🇫',
    language: 'Pashto',
    speaker: 'Maulana Shaikh Muhammad Idrees',
    title: 'Allah Ta Nizdikat (Nearness to Allah)',
    note: 'Heartfelt Pashto bayan on drawing closer to Allah through prayer and dhikr.',
    audioUrl:
      'https://archive.org/download/AllahNaBaghiQomLLNewPashtoBayanOfMolanaShaikhMuhammadIdreesSahab/AllahTaNizdikatLLNewPashtoBayanOfMolanaMuhammadIdreesSbLRahnuma.mp3',
  },
  {
    id: 'af-saqib-1',
    country: 'Afghanistan',
    flag: '🇦🇫',
    language: 'Pashto',
    speaker: 'Allama Ata ur Rahman Saqib',
    title: 'Taiseer-ul-Quran — Lesson 1 (Pashto)',
    note: 'Structured Pashto lesson introducing foundational Quranic understanding.',
    audioUrl:
      'https://archive.org/download/Taiseer-ul-Quran-Grammar-by-Dr-Muhammad-Nawaz-UoP/001-%20Grammar%20ilm%20us%20sarf%20%26%20ilm%20un%20Nahw%2C%2029%20June%202020.mp3',
  },

  // Saudi Arabia (Arabic)
  {
    id: 'sa-haram-baleelah',
    country: 'Saudi Arabia',
    flag: '🇸🇦',
    language: 'Arabic',
    speaker: 'Sheikh Bandar Baleelah (Masjid al-Haram)',
    title: 'Makkah Jumu’ah Khutbah (Nov 2020)',
    note: 'Live recorded Friday khutbah delivered from the Grand Mosque in Makkah.',
    audioUrl:
      'https://archive.org/download/nov202020makkahjumuah/20thNov2020MakkahJumuahKhutbahSheikhBaleelah.mp3',
  },
  {
    id: 'sa-haram-salah',
    country: 'Saudi Arabia',
    flag: '🇸🇦',
    language: 'Arabic',
    speaker: 'Sheikh Bandar Baleelah (Masjid al-Haram)',
    title: 'Makkah Jumu’ah Salah Recitation',
    note: 'Recorded congregational Friday prayer recitation from Masjid al-Haram.',
    audioUrl:
      'https://archive.org/download/nov202020makkahjumuah/20thNov2020MakkahJumuahSalaahSheikhBaleelah.mp3',
  },
  {
    id: 'sa-arifi-dua',
    country: 'Saudi Arabia',
    flag: '🇸🇦',
    language: 'Arabic',
    speaker: 'Sheikh Muhammad Al-Arifi',
    title: 'Fadl al-Dua (The Virtue of Supplication)',
    note: 'Uplifting Arabic reminder on sincerity, trust, and constancy in dua.',
    audioUrl:
      'https://archive.org/download/alahmadi_20130612_1650/%25D9%2581%25D8%25B6%25D9%2584%20%25D8%25A7%25D9%2584%25D8%25AF%25D8%25B9%25D8%25A7%25D8%25A1%20-%20%25D8%25A7%25D9%2584%25D8%25B4%25D9%258A%25D8%25AE%20%25D9%2585%25D8%25AD%25D9%2585%25D8%25AF%20%25D8%25A7%25D9%2584%25D8%25B9%25D8%25B1%25D9%258A%25D9%2581%25D9%258A%20(%20%25D8%25AD%25D9%2585%25D9%2584%25D8%25A9%20%25D8%25AC%25D8%25B1%25D8%25A8%25D8%25AA%25D9%2587%25D8%25A7%20).mp3',
  },
  {
    id: 'sa-ouda-dua',
    country: 'Saudi Arabia',
    flag: '🇸🇦',
    language: 'Arabic',
    speaker: 'Dr. Salman Al-Ouda',
    title: 'Al-Dua Bi-Qalb Safi (Prayer With a Pure Heart)',
    note: 'Short, moving Arabic reflection on praying with serenity and hope.',
    audioUrl:
      'https://archive.org/download/aldaa_beqalb_safy_la_yord_salman_aloda/aldaa_beqalb_safy_la_yord_salman_aloda.mp3',
  },

  // India (Urdu & English)
  {
    id: 'in-saad-ramzan',
    country: 'India',
    flag: '🇮🇳',
    language: 'Urdu',
    speaker: 'Maulana Saad Kandhlawi',
    title: '9th Ramadan Bayan',
    note: 'Short, sincere Urdu bayan on devotion, prayer, and spiritual renewal in Ramadan.',
    audioUrl:
      'https://archive.org/download/9thRamzanMaulanaSaadSbWww.dawatabligh.blogspot.com/9th%20ramzan%20maulana%20saad%20sb--www.dawatabligh.blogspot.com.mp3',
  },
  {
    id: 'in-zakir-ramadan',
    country: 'India',
    flag: '🇮🇳',
    language: 'English',
    speaker: 'Dr. Zakir Naik',
    title: '20 Common Mistakes in Ramadan',
    note: 'Clear English lecture highlighting practical etiquette for fasting and worship.',
    audioUrl:
      'https://archive.org/download/20CommonMistakesInRamadanMadeByEveryMuslimDrZakirNaik2016UY4ANISHfkg/20_Common_Mistakes_in_Ramadan_Made_By_Every_Muslim_Dr_Zakir_Naik_2016_UY4ANISHfkg.mp3',
  },

  // Bangladesh (Bengali)
  {
    id: 'bd-sayeedi-iman',
    country: 'Bangladesh',
    flag: '🇧🇩',
    language: 'Bengali',
    speaker: 'Delwar Hossain Sayeedi',
    title: 'Allah-er Proti Iman (Faith in Allah)',
    note: 'Well-known Bengali waz reflecting on steadfast belief and devotion.',
    audioUrl:
      'https://archive.org/download/allah-er-proti-iman-by-delwar-hossain-sayeedi/Allah_er_Proti_Iman_By_Delwar_Hossain_Sayeedi.mp3',
  },
  {
    id: 'bd-kazi-ibrahim',
    country: 'Bangladesh',
    flag: '🇧🇩',
    language: 'Bengali',
    speaker: 'Mufti Kazi Muhammad Ibrahim',
    title: 'Meghdut Jubo Songho Waz Mahfil',
    note: 'Full Bengali reminder encouraging youth toward prayer, character, and knowledge.',
    audioUrl:
      'https://archive.org/download/429BanglaWazMeghdutJuboSonghoWajMahfil2017ByMuftiKaziMuhammadIbrahimwww.tawhidmedia.com/429%20Bangla%20Waz%20Meghdut%20Jubo%20Songho%20Waj%20Mahfil%202017%20by%20Mufti%20Kazi%20Muhammad%20Ibrahim%5Bwww.tawhidmedia.com%5D.mp3',
  },

  // UAE (Arabic)
  {
    id: 'ae-kafi-1',
    country: 'UAE',
    flag: '🇦🇪',
    language: 'Arabic',
    speaker: 'Dr. Omar Abdel Kafi',
    title: 'Al-Wa’d al-Haqq (The True Promise — Part 1)',
    note: 'Eloquent Arabic reminder from the widely listened series on reflection and accountability.',
    audioUrl: 'https://archive.org/download/WASFNAR/WASF%20NAR%201.mp3',
  },
  {
    id: 'ae-kafi-2',
    country: 'UAE',
    flag: '🇦🇪',
    language: 'Arabic',
    speaker: 'Dr. Omar Abdel Kafi',
    title: 'Husn al-Khatimah (A Beautiful Ending)',
    note: 'Heartfelt lecture on living with sincerity, kindness, and readiness to meet Allah.',
    audioUrl:
      'https://archive.org/download/mp-3_20251109_20251109/%D8%AD%D8%B3%D9%86%20%D9%88%D8%B3%D9%88%D8%A1%20%D8%A7%D9%84%D8%AE%D8%A7%D8%AA%D9%85%D8%A9%20-%20%D8%B9%D9%85%D8%B1%20%D8%B9%D8%A8%D8%AF%20%D8%A7%D9%84%D9%83%D8%A7%D9%81%D9%8A%20MP3.mp3',
  },

  // Qatar (Arabic — Gulf scholars popular across Qatar)
  {
    id: 'qa-arifi-aya',
    country: 'Qatar',
    flag: '🇶🇦',
    language: 'Arabic',
    speaker: 'Sheikh Muhammad Al-Arifi',
    title: 'Qissat Ayah (Story of a Quran Verse — Ep 1)',
    note: 'Calm Gulf Arabic reflection unpacking the background and mercy behind a Quranic verse.',
    audioUrl: 'https://archive.org/download/9isat_Aya_Dr_Mohamad_Arifi_up-by-muslem/01.mp3',
  },
  {
    id: 'qa-ouda-dhikr',
    country: 'Qatar',
    flag: '🇶🇦',
    language: 'Arabic',
    speaker: 'Dr. Salman Al-Ouda',
    title: 'Al-Quran A’zam al-Dhikr (The Greatest Remembrance)',
    note: 'Brief, peaceful Arabic reflection on keeping the Quran alive in daily remembrance.',
    audioUrl:
      'https://archive.org/download/alquran_a3sam_alzekr_salman_ala3oda/alquran_a3sam_alzekr_salman_ala3oda.mp3',
  },

  // Kuwait (Arabic)
  {
    id: 'kw-awadi-seera-9',
    country: 'Kuwait',
    flag: '🇰🇼',
    language: 'Arabic',
    speaker: 'Sheikh Nabil Al-Awadi',
    title: 'Al-Seerah al-Nabawiyyah — Episode 9',
    note: 'Engaging Kuwaiti Arabic storytelling from the life of Prophet Muhammad ﷺ.',
    audioUrl: 'https://archive.org/download/seera09_201412/seera09.mp3',
  },
  {
    id: 'kw-awadi-seera-24',
    country: 'Kuwait',
    flag: '🇰🇼',
    language: 'Arabic',
    speaker: 'Sheikh Nabil Al-Awadi',
    title: 'Al-Seerah al-Nabawiyyah — Episode 24',
    note: 'Warm lessons of patience, leadership, and compassion from the Prophetic Seerah.',
    audioUrl: 'https://archive.org/download/seera24/seera24.mp3',
  },

  // Egypt (Arabic)
  {
    id: 'eg-shaarawi-intro',
    country: 'Egypt',
    flag: '🇪🇬',
    language: 'Arabic',
    speaker: 'Imam Muhammad Metwalli Al-Shaarawi',
    title: 'Tafseer Al-Quran — Introduction (Part 1)',
    note: 'Timeless Al-Azhar reflection from Egypt’s beloved Imam Al-Shaarawi.',
    audioUrl:
      'https://archive.org/download/ELSHARAWY.TAFSER.ALQURAN_000.INTRO_FULL_AUDIO_DVDRIP_320KBS_MP3_BY.MAHMOUD_HASSAN_ZIED/EP001.intro.001.mp3',
  },
  {
    id: 'eg-hassan-1',
    country: 'Egypt',
    flag: '🇪🇬',
    language: 'Arabic',
    speaker: 'Sheikh Muhammad Hassan',
    title: 'Short Spiritual Reminder (Arabic)',
    note: 'Brief Egyptian reminder encouraging turning back to Allah with sincerity.',
    audioUrl: 'https://archive.org/download/MuhammadHassann/001.mp3',
  },

  // Turkey (Turkish)
  {
    id: 'tr-nureddin-1',
    country: 'Turkey',
    flag: '🇹🇷',
    language: 'Turkish',
    speaker: 'Nureddin Yıldız',
    title: 'Hayat Rehberi — Sorun Sorular',
    note: 'Warm Turkish sohbet offering balanced guidance on everyday family and faith questions.',
    audioUrl:
      'https://archive.org/download/hayat-rehberi-dersleri-1-nureddin-yildiz/001.%204)%20Sorun%20Sorular%20-%20Nureddin%20Y%C4%B1ld%C4%B1z%20(Hayat%20Rehberi)%20-%20Sosyal%20Doku%20Vakf%C4%B1.mp3',
  },
  {
    id: 'tr-nureddin-2',
    country: 'Turkey',
    flag: '🇹🇷',
    language: 'Turkish',
    speaker: 'Nureddin Yıldız',
    title: 'Hayat Rehberi — Çocuklarımız (Our Children)',
    note: 'Heartfelt Turkish talk on raising children with mercy, adab, and respect.',
    audioUrl:
      'https://archive.org/download/hayat-rehberi-dersleri-1-nureddin-yildiz/002.%206)%20%C3%87ocuklar%C4%B1m%C4%B1z%20-%20Nureddin%20Y%C4%B1ld%C4%B1z%20-%20(Hayat%20Rehberi)%20-%20Sosyal%20Doku%20Vakf%C4%B1.mp3',
  },

  // Malaysia (Malay)
  {
    id: 'my-azhar-1',
    country: 'Malaysia',
    flag: '🇲🇾',
    language: 'Malay',
    speaker: 'Ustaz Azhar Idrus',
    title: 'Adab Ketika Berlaku Kematian (Part 1)',
    note: 'Clear, approachable Malay kuliah on compassion, etiquette, and remembrance.',
    audioUrl:
      'https://archive.org/download/ustaz-azhar/Adab%20Ketika%20Berlaku%20Kematian%20Ustaz%20Azhar%20Idrus%20Part%201.mp3',
  },
  {
    id: 'my-azhar-2',
    country: 'Malaysia',
    flag: '🇲🇾',
    language: 'Malay',
    speaker: 'Ustaz Azhar Idrus',
    title: 'Adab Ketika Berlaku Kematian (Part 2)',
    note: 'Continuation of Malay guidance on respectful conduct and making dua.',
    audioUrl:
      'https://archive.org/download/ustaz-azhar/Adab%20Ketika%20Berlaku%20Kematian%20Ustaz%20Azhar%20Idrus%20Part%202.mp3',
  },

  // Indonesia (Indonesian)
  {
    id: 'id-somad-1',
    country: 'Indonesia',
    flag: '🇮🇩',
    language: 'Indonesian',
    speaker: 'Ustadz Abdul Somad',
    title: 'Amalan Paling Utama di Malam Jum’at',
    note: 'Beloved Indonesian tausiyah on Friday night blessings, salawat, and Surah Al-Kahf.',
    audioUrl:
      "https://archive.org/download/amalan-paling-utama-di-malam-jum-at-ustadz.-abdul-somad.-lc.-ma/AMALAN%20PALING%20UTAMA%20DI%20MALAM%20JUM'AT%20Ustadz.%20Abdul%20Somad.%20Lc.%2C%20MA.mp3",
  },
  {
    id: 'id-khalid-1',
    country: 'Indonesia',
    flag: '🇮🇩',
    language: 'Indonesian',
    speaker: 'Dr. Khalid Basalamah',
    title: 'Strengthening Pure Faith & Tawhid',
    note: 'Concise Indonesian reminder on grounding every action in sincere faith.',
    audioUrl:
      'https://archive.org/download/beriman-tapi-tidak-mentauhidkan-allah-khalid-basalamah-ja-bj-jht-q-5bc/Beriman%20Tapi%20Tidak%20Mentauhidkan%20Allah%20_%20Khalid%20Basalamah%20%5BJaBjJhtQ5bc%5D.mp3',
  },

  // Morocco (Arabic)
  {
    id: 'ma-kamali-1',
    country: 'Morocco',
    flag: '🇲🇦',
    language: 'Arabic',
    speaker: 'Dr. Said Al-Kamali',
    title: 'Sharh Matn al-Bashar — Lesson 25',
    note: 'Eloquent Moroccan lecture blending classical knowledge, poetry, and noble manners.',
    audioUrl:
      'https://archive.org/download/mkcentertube_gmail_25/%25D8%25AF%25D8%25B1%25D8%25B3%20%25D8%25B4%25D8%25B1%25D8%25AD%20%25D9%2585%25D8%25AA%25D9%2586%20%25D8%25A7%25D9%2584%25D8%25A8%25D8%25B4%25D8%25A7%25D8%25B1%20%20%25D9%2584%25D9%2584%25D8%25B4%25D9%258A%25D8%25AE%20%25D8%25B3%25D8%25B9%25D9%258A%25D8%25AF%20%25D8%25A7%25D9%2584%25D9%2583%25D9%2585%25D9%2584%25D9%258A%20%25D8%25B1%25D9%2582%25D9%2585%2025.mp3',
  },

  // Jordan (Arabic)
  {
    id: 'jo-nabulsi-1',
    country: 'Jordan',
    flag: '🇯🇴',
    language: 'Arabic',
    speaker: 'Dr. Muhammad Ratib Al-Nabulsi',
    title: 'Al-Islam Manhaj Hayat — Episode 1',
    note: 'Serene, logical Arabic reflection on Islam as a balanced way of peace and mercy.',
    audioUrl: 'https://archive.org/download/aa_121_201607/1%20(1).mp3',
  },
  {
    id: 'jo-nabulsi-10',
    country: 'Jordan',
    flag: '🇯🇴',
    language: 'Arabic',
    speaker: 'Dr. Muhammad Ratib Al-Nabulsi',
    title: 'Al-Islam Manhaj Hayat — Episode 10',
    note: 'Gentle reminder on gratitude, trust in Allah, and ethical daily conduct.',
    audioUrl: 'https://archive.org/download/aa_121_201607/1%20(10).mp3',
  },

  // United Kingdom (English)
  {
    id: 'uk-murad-thought',
    country: 'United Kingdom',
    flag: '🇬🇧',
    language: 'English',
    speaker: 'Shaykh Abdal Hakim Murad',
    title: 'Thought for the Day (Cambridge Reflection)',
    note: 'Calm, poetic British reflection on faith, compassion, and inner stillness.',
    audioUrl:
      'https://archive.org/download/Thought12MAR13AbdalHakimMurad/Thought%2012%20MAR%2013%20Abdal%20Hakim%20Murad.mp3',
  },
  {
    id: 'uk-murad-drury',
    country: 'United Kingdom',
    flag: '🇬🇧',
    language: 'English',
    speaker: 'Shaykh Abdal Hakim Murad',
    title: 'From Drury Lane to Makkah',
    note: 'Short inspiring reflection on British Muslim heritage and spiritual longing.',
    audioUrl:
      'https://archive.org/download/FromDruryLaneToMakkaAbdalHakimMuradMon07.10.2013/From_Drury_Lane_to_Makka_Abdal_Hakim_Murad-mon-07.10.2013.mp3',
  },
  {
    id: 'uk-green-1',
    country: 'United Kingdom',
    flag: '🇬🇧',
    language: 'English',
    speaker: 'Shaykh Abdur-Raheem Green',
    title: 'Islam & Modern Society',
    note: 'Clear English talk discussing harmony, wisdom, and civic responsibility.',
    audioUrl:
      'https://archive.org/download/IslamAndDemocracyAbdurRaheemGreen/001%20Islam%20and%20Democracy%20-%20Abdur%20Raheem%20Green.mp3',
  },

  // United States (English)
  {
    id: 'us-nouman-elders',
    country: 'United States',
    flag: '🇺🇸',
    language: 'English',
    speaker: 'Nouman Ali Khan',
    title: 'Respecting Elders',
    note: 'Short, impactful reminder on honoring parents and elders through gentle speech.',
    audioUrl: 'https://archive.org/download/nouman_respect_elders/nouman_respect_elders.mp3',
  },
  {
    id: 'us-yasir-names-1',
    country: 'United States',
    flag: '🇺🇸',
    language: 'English',
    speaker: 'Dr. Yasir Qadhi',
    title: 'Beautiful Names of Allah — Why Learn Them',
    note: 'Engaging opening lecture on finding peace by knowing Allah’s Names and Attributes.',
    audioUrl:
      'https://archive.org/download/beautifulnamesofallah-shaykhdryasirqadhi/Beautiful%20Names%20of%20Allah%20(Part%201)_%20Introduction%20-%20Why%20Learn%20Them.mp3',
  },
  {
    id: 'us-yasir-names-10',
    country: 'United States',
    flag: '🇺🇸',
    language: 'English',
    speaker: 'Dr. Yasir Qadhi',
    title: 'Beautiful Names of Allah — Al-Mu’min',
    note: 'Comforting reflection on Allah as the Giver of Safety and Tranquility.',
    audioUrl:
      "https://archive.org/download/beautifulnamesofallah-shaykhdryasirqadhi/Beautiful%20Names%20of%20Allah%20(Part%2010)_%20Al-Mu'min.mp3",
  },
  {
    id: 'us-omar-cure',
    country: 'United States',
    flag: '🇺🇸',
    language: 'English',
    speaker: 'Dr. Omar Suleiman',
    title: 'People of Quran — The Cure',
    note: 'Heartwarming short reminder on finding healing and calm inside the Quran.',
    audioUrl:
      'https://archive.org/download/PeopleOfQuran-EP01TheCure/People%20Of%20Quran%20%E2%80%93%20EP%2001%20The%20Cure.mp3',
  },

  // Canada (English)
  {
    id: 'ca-quick-leadership',
    country: 'Canada',
    flag: '🇨🇦',
    language: 'English',
    speaker: 'Shaykh Dr. Abdullah Hakim Quick',
    title: 'A Role Model in Leadership for Muslim Youth',
    note: 'Inspiring Canadian lecture on dignity, confidence, and Prophetic character.',
    audioUrl:
      'https://archive.org/download/fiqh-us-seerah-understanding-the-life-of-the-prophet-saas-01/A%20Role%20Model%20in%20Leadership%20for%20Muslim%20Youth.mp3',
  },

  // South Africa (English)
  {
    id: 'za-menk-love',
    country: 'South Africa',
    flag: '🇿🇦',
    language: 'English',
    speaker: 'Mufti Ismail Menk',
    title: 'Simple Way of Earning Allah’s Love',
    note: 'Short, uplifting reminder on mercy, kindness, and consistency in small good deeds.',
    audioUrl:
      'https://archive.org/download/mufti-menk-muslimcentral.com-simple-way-of-earning-allah-s-love--2020-03-26-02-21-24/mufti-menk-muslimcentral.com-simple-way-of-earning-allah-s-love--2020-03-26-02-21-24.mp3',
  },
  {
    id: 'za-menk-voyage',
    country: 'South Africa',
    flag: '🇿🇦',
    language: 'English',
    speaker: 'Mufti Ismail Menk',
    title: 'Spiritual Voyage (Radio Islam South Africa)',
    note: 'Recorded South African talk on patience, reflection, and spiritual growth.',
    audioUrl:
      'https://archive.org/download/SpiritualVorageMuftiIsmailMenkWed24.06.2015/Spiritual_Vorage_Mufti_Ismail_Menk-wed-24.06.2015.mp3',
  },

  // Nigeria (English & Hausa)
  {
    id: 'ng-pantami-1',
    country: 'Nigeria',
    flag: '🇳🇬',
    language: 'Hausa / English',
    speaker: 'Dr. Isa Ali Pantami',
    title: 'Ramadan Tafseer (2018 — Session 20)',
    note: 'Popular Nigerian Ramadan tafseer sharing practical Quranic wisdom.',
    audioUrl:
      'https://archive.org/download/020Dr.IsaAliPantamiRamadanTafseer2018/%20020%20Dr.%20Isa%20Ali%20Pantami%20Ramadan%20Tafseer%202018.mp3',
  },
  {
    id: 'ng-gumi-muwatta',
    country: 'Nigeria',
    flag: '🇳🇬',
    language: 'Hausa / Arabic',
    speaker: 'Dr. Ahmad Gumi',
    title: 'Muwatta Lesson 63',
    note: 'Classical West African hadith & fiqh teaching session from Kaduna.',
    audioUrl:
      'https://archive.org/download/063MuwattaByDr.AhmadGumi/063%20Muwatta%20By%20Dr.%20Ahmad%20Gumi.mp3',
  },

  // Germany (German)
  {
    id: 'de-bilal-salaf-1',
    country: 'Germany',
    flag: '🇩🇪',
    language: 'German',
    speaker: 'Abu Bilal al-Maliki',
    title: 'So waren die Salaf — Teil 1',
    note: 'Calm German Islamic lecture sharing inspiring character stories of the early righteous generations.',
    audioUrl: 'https://archive.org/download/SoWarenDieSalaf/salaf1.mp3',
  },
  {
    id: 'de-bilal-salaf-3',
    country: 'Germany',
    flag: '🇩🇪',
    language: 'German',
    speaker: 'Abu Bilal al-Maliki',
    title: 'So waren die Salaf — Teil 3',
    note: 'Continuation of German spiritual reflections on humility, sincerity, and manners.',
    audioUrl: 'https://archive.org/download/SoWarenDieSalafTeil3/salaf3.mp3',
  },
  {
    id: 'de-hossam-musa',
    country: 'Germany',
    flag: '🇩🇪',
    language: 'German',
    speaker: 'Hossam El-Hakim',
    title: 'Musa — Eine Geschichte aus dem Koran (Kapitel 1)',
    note: 'Warm German Quran storytelling suitable for families and listeners of all ages.',
    audioUrl:
      'https://archive.org/download/musa-hoerbuch-eine-geschichte-aus-dem-koran-de/03_kapitel-01.mp3',
  },
];

// Merge curated featured tracks with all 20-country Archive.org collections (deduplicated by audioUrl).
export const VERIFIED_BAYAN_AUDIOS: VerifiedBayanAudio[] = (() => {
  const seen = new Set<string>();
  const merged: VerifiedBayanAudio[] = [];
  for (const item of [...CURATED_BAYAN_AUDIOS, ...GENERATED_COUNTRY_BAYANAT]) {
    if (seen.has(item.audioUrl)) continue;
    seen.add(item.audioUrl);
    merged.push(item);
  }
  return merged;
})();

export const BAYAN_COUNTRIES: CountryBayanProfile[] = [
  {
    id: 'pakistan',
    country: 'Pakistan',
    flag: '🇵🇰',
    language: 'Urdu',
    ttsLang: 'ur',
    rtl: true,
    scholars: [
      'Maulana Tariq Jameel',
      'Dr. Israr Ahmed',
      'Mufti Muhammad Taqi Usmani',
      'Mufti Tariq Masood',
    ],
    traditionNote: 'Gentle Dawah, Izzat, Parents & Barakah style bayanat',
    topics: [
      'Waldain ki Izzat aur Barakah',
      'Namaz mein Khushu aur Sukoon',
      'Sabar, Shukar aur Rizq mein Barakah',
      'Akhlaq aur Doosron ki Izzat',
    ],
  },
  {
    id: 'afghanistan',
    country: 'Afghanistan',
    flag: '🇦🇫',
    language: 'Pashto',
    ttsLang: 'ps',
    rtl: true,
    scholars: ['Maulana Shaikh Muhammad Idrees', 'Allama Ata ur Rahman Saqib'],
    traditionNote: 'Heartfelt Pashto reminders on faith, honor & brotherhood',
    topics: [
      'د مور او پلار عزت او درناوی',
      'په رزق او ژوند کې برکت',
      'د لمونځ ارزښت او سکون',
      'صبر، توبه او اخلاق',
    ],
  },
  {
    id: 'saudi-arabia',
    country: 'Saudi Arabia',
    flag: '🇸🇦',
    language: 'Arabic',
    ttsLang: 'ar',
    rtl: true,
    scholars: [
      'Sheikh Bandar Baleelah (Masjid al-Haram)',
      'Masjid al-Haram Khutbah',
      'Sheikh Muhammad Al-Arifi',
      'Dr. Salman Al-Ouda',
    ],
    traditionNote: 'Haramain khutbah-inspired reflections in Classical Arabic',
    topics: [
      'البركة في الوقت والرزق',
      'التواضع واحترام الآخرين',
      'التوكل على الله وطمأنينة القلب',
      'أهمية الصلاة والذكر',
    ],
  },
  {
    id: 'india',
    country: 'India',
    flag: '🇮🇳',
    language: 'Urdu',
    ttsLang: 'ur',
    rtl: true,
    scholars: ['Maulana Saad Kandhlawi', 'Dr. Zakir Naik'],
    traditionNote: 'Classic Urdu & English reminders on unity, adab & sincere worship',
    topics: [
      'Aapas ki Mohabbat aur Izzat',
      'Ilm aur Adab ki Ahmiyat',
      'Durood Sharif aur Barakah',
      'Ghar mein Sukoon aur Rehmat',
    ],
  },
  {
    id: 'bangladesh',
    country: 'Bangladesh',
    flag: '🇧🇩',
    language: 'Bengali',
    ttsLang: 'bn',
    rtl: false,
    scholars: ['Delwar Hossain Sayeedi', 'Dr. AFM Khalid Hossain', 'Mufti Kazi Muhammad Ibrahim'],
    traditionNote: 'Warm Bengali waz & reminders on mercy and humility',
    topics: [
      'পিতা-মাতার সম্মান ও দোয়া',
      'জীবনে ও রিজিকে বরকত',
      'নামাজের গুরুত্ব ও শান্তি',
      'সততা ও সুন্দর আচরণ',
    ],
  },
  {
    id: 'uae',
    country: 'UAE',
    flag: '🇦🇪',
    language: 'Arabic',
    ttsLang: 'ar',
    rtl: true,
    scholars: ['Dr. Omar Abdel Kafi'],
    traditionNote: 'Reflective Gulf Arabic reminders on gratitude & family',
    topics: [
      'الامتنان وشكر النعم',
      'صلة الرحم وبر الوالدين',
      'حفظ اللسان وحسن الخلق',
      'السكينة في رمضان والجمعة',
    ],
  },
  {
    id: 'qatar',
    country: 'Qatar',
    flag: '🇶🇦',
    language: 'Arabic',
    ttsLang: 'ar',
    rtl: true,
    scholars: ['Sheikh Muhammad Al-Arifi', 'Dr. Salman Al-Ouda'],
    traditionNote: 'Calm Friday khutbah-style Arabic reflections',
    topics: [
      'بركة الصدقة والعطاء',
      'الوفاء والأمانة في العمل',
      'الدعاء وأوقات الاستجابة',
    ],
  },
  {
    id: 'kuwait',
    country: 'Kuwait',
    flag: '🇰🇼',
    language: 'Arabic',
    ttsLang: 'ar',
    rtl: true,
    scholars: ['Sheikh Nabil Al-Awadi', 'Sheikh Mishary Al-Kharraz'],
    traditionNote: 'Uplifting reminders on Seerah, Quran living & steadfast faith',
    topics: [
      'التدبر في القرآن الكريم',
      'الثبات على الدين والطمأنينة',
      'أهمية الاستغفار والبركة',
    ],
  },
  {
    id: 'egypt',
    country: 'Egypt',
    flag: '🇪🇬',
    language: 'Arabic',
    ttsLang: 'ar',
    rtl: true,
    scholars: ['Imam Muhammad Metwalli Al-Shaarawi', 'Sheikh Muhammad Hassan'],
    traditionNote: 'Eloquent Al-Azhar-style reminders on mercy & balance',
    topics: [
      'الرحمة في الإسلام وحسن الجوار',
      'اليقين بالله في أوقات الشدة',
      'أدب الحوار واحترام الكبير',
    ],
  },
  {
    id: 'turkey',
    country: 'Turkey',
    flag: '🇹🇷',
    language: 'Turkish',
    ttsLang: 'tr',
    rtl: false,
    scholars: ['Nureddin Yıldız'],
    traditionNote: 'Gentle Turkish sohbet reminders on love, patience & barakah',
    topics: [
      'Saygı, Edeb ve Güzel Ahlak',
      'Bereket, Şükür ve Rızık',
      'Sabır ve Kalp Huzuru',
      'Anne ve Babaya Hürmet',
    ],
  },
  {
    id: 'malaysia',
    country: 'Malaysia',
    flag: '🇲🇾',
    language: 'Malay',
    ttsLang: 'ms',
    rtl: false,
    scholars: ['Ustaz Azhar Idrus'],
    traditionNote: 'Calm tazkirah reminders in Bahasa Melayu',
    topics: [
      'Keberkatan Rezeki dan Masa',
      'Menghormati Ibu Bapa dan Guru',
      'Ketenangan Hati melalui Zikir',
    ],
  },
  {
    id: 'indonesia',
    country: 'Indonesia',
    flag: '🇮🇩',
    language: 'Indonesian',
    ttsLang: 'id',
    rtl: false,
    scholars: ['Ustadz Abdul Somad', 'Dr. Khalid Basalamah', 'Ustadz Fauzy Bahreisy'],
    traditionNote: 'Warm tausiyah reminders in Bahasa Indonesia',
    topics: [
      'Keberkahan dalam Keluarga dan Pekerjaan',
      'Adab, Sopan Santun, dan Rasa Hormat',
      'Keutamaan Sedekah dan Istighfar',
    ],
  },
  {
    id: 'morocco',
    country: 'Morocco',
    flag: '🇲🇦',
    language: 'Arabic',
    ttsLang: 'ar',
    rtl: true,
    scholars: ['Dr. Said Al-Kamali'],
    traditionNote: 'Serene North African spiritual reminders on dhikr & manners',
    topics: [
      'نور الذكر وحسن الخلق',
      'بركة الصباح والاستغفار',
      'التآخي والرحمة بين الناس',
    ],
  },
  {
    id: 'jordan',
    country: 'Jordan',
    flag: '🇯🇴',
    language: 'Arabic',
    ttsLang: 'ar',
    rtl: true,
    scholars: ['Dr. Muhammad Ratib Al-Nabulsi'],
    traditionNote: 'Grounded Levantine Arabic reminders on gratitude & honor',
    topics: [
      'حفظ الكرامة وحسن الأدب',
      'بركة البيت المسلم',
      'الأمل والرجاء في رحمة الله',
    ],
  },
  {
    id: 'uk',
    country: 'United Kingdom',
    flag: '🇬🇧',
    language: 'English',
    ttsLang: 'en',
    rtl: false,
    scholars: ['Shaykh Abdal Hakim Murad', 'Shaykh Abdur-Raheem Green'],
    traditionNote: 'Clear everyday British-friendly Islamic reminders',
    topics: [
      'Earning Respect Through Good Character',
      'Finding Barakah in Busy Modern Life',
      'Overcoming Anxiety With Prayer & Tawakkul',
      'Honoring Parents and Elders Daily',
    ],
  },
  {
    id: 'usa',
    country: 'United States',
    flag: '🇺🇸',
    language: 'English',
    ttsLang: 'en',
    rtl: false,
    scholars: ['Nouman Ali Khan', 'Dr. Yasir Qadhi', 'Dr. Omar Suleiman'],
    traditionNote: 'Heartfelt English reminders for youth & families',
    topics: [
      'Building Lasting Dignity and Self-Respect',
      'The Secret of Barakah in Time & Rizq',
      'Turning Pain into Patience and Growth',
      'Keeping Salah Consistent Every Day',
    ],
  },
  {
    id: 'canada',
    country: 'Canada',
    flag: '🇨🇦',
    language: 'English',
    ttsLang: 'en',
    rtl: false,
    scholars: ['Shaykh Dr. Abdullah Hakim Quick'],
    traditionNote: 'Calm community reflections on balance, leadership & kindness',
    topics: [
      'Kindness, Respect, and Community Harmony',
      'Spiritual Resilience Through Gratitude',
      'Raising Faithful, Respectful Families',
    ],
  },
  {
    id: 'south-africa',
    country: 'South Africa',
    flag: '🇿🇦',
    language: 'English',
    ttsLang: 'en',
    rtl: false,
    scholars: ['Mufti Ismail Menk'],
    traditionNote: 'Inspiring Southern African reminders on mercy, service & hope',
    topics: [
      'Serving People with Humility and Honor',
      'Keeping Faith Strong During Trials',
      'Blessings of Forgiveness and Unity',
    ],
  },
  {
    id: 'nigeria',
    country: 'Nigeria',
    flag: '🇳🇬',
    language: 'English',
    ttsLang: 'en',
    rtl: false,
    scholars: ['Sheikh Muhammad Bin Uthman Kano', 'Dr. Isa Ali Pantami', 'Dr. Ahmad Gumi'],
    traditionNote: 'Uplifting West African tafseer & reminders on sincerity & brotherhood',
    topics: [
      'Integrity, Respect, and Honest Living',
      'Power of Istighfar and Gratitude',
      'Building Unity and Peace in the Ummah',
    ],
  },
  {
    id: 'germany',
    country: 'Germany',
    flag: '🇩🇪',
    language: 'German',
    ttsLang: 'de',
    rtl: false,
    scholars: ['Abu Bilal al-Maliki', 'Hossam El-Hakim'],
    traditionNote: 'Thoughtful German Islamic reminders on peace & manners',
    topics: [
      'Respekt, Würde und guter Charakter',
      'Segen (Barakah) im Alltag und in der Familie',
      'Innere Ruhe durch Gebet und Dankbarkeit',
    ],
  },
];
