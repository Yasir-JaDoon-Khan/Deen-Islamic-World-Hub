export type UrduNaatKind = 'Naat' | 'Hamd';

export interface UrduNaatTrack {
  id: string;
  title: string;
  urduTitle: string;
  reciter: string;
  kind: UrduNaatKind;
  durationLabel: string;
  note: string;
  audioUrl: string;
}

// All 11 stream URLs verified HTTP 200 audio/mpeg with Accept-Ranges: bytes.
export const URDU_NAAT_TRACKS: UrduNaatTrack[] = [
  {
    id: 'al-nabi-sallu-alai',
    title: 'Al-Nabi Sallu Alaih',
    urduTitle: 'النبی صلوا علیہ',
    reciter: 'Muhammad Owais Raza Qadri',
    kind: 'Naat',
    durationLabel: '17:00',
    note: 'Classic mehfil recitation sending salawat upon the Prophet ﷺ.',
    audioUrl:
      'https://archive.org/download/AlNabiSalluAlaiByOwaisRazaQadriPRAPMX11KAU/Al_Nabi_Sallu_Alai_By_Owais_Raza_Qadri_pRAPMX11KAU.mp3',
  },
  {
    id: 'aa-gaye-sarkar',
    title: 'Aa Gaye Sarkar',
    urduTitle: 'آ گئے سرکار',
    reciter: 'Muhammad Owais Raza Qadri',
    kind: 'Naat',
    durationLabel: '07:55',
    note: 'Uplifting Urdu Naat welcoming the mercy and light of the Prophet ﷺ.',
    audioUrl:
      'https://archive.org/download/NaatsOfRasool-Ul-ALLAHMuhammadOwaisRazaQadriCollectionOfMixNaats/001AAGAYESARKAR-OwaisQadri.mp3',
  },
  {
    id: 'aaye-aaqa-madni-aaqa',
    title: 'Aaye Aaqa Madni Aaqa',
    urduTitle: 'آئے آقا مدنی آقا',
    reciter: 'Muhammad Owais Raza Qadri',
    kind: 'Naat',
    durationLabel: '07:36',
    note: 'Devotional classic in praise of the Prophet of Madinah ﷺ.',
    audioUrl:
      'https://archive.org/download/NaatsOfRasool-Ul-ALLAHMuhammadOwaisRazaQadriCollectionOfMixNaats/002AaeyAaqaMadniAaqa-owaisQadri.mp3',
  },
  {
    id: 'aahista-chal',
    title: 'Aahista Chal (Madinah Journey)',
    urduTitle: 'آہستہ چل',
    reciter: 'Muhammad Owais Raza Qadri',
    kind: 'Naat',
    durationLabel: '07:48',
    note: 'Reflective kalam capturing longing and humility when approaching Madinah.',
    audioUrl:
      'https://archive.org/download/NaatsOfRasool-Ul-ALLAHMuhammadOwaisRazaQadriCollectionOfMixNaats/003Aahista_chal-owaisQadri.mp3',
  },
  {
    id: 'na-jane-kyun-diwana-tera',
    title: 'Na Jane Kyun Muhammad Diwana Tera',
    urduTitle: 'نہ جانے کیوں محمد دیوانہ تیرا',
    reciter: 'Traditional Urdu Naat',
    kind: 'Naat',
    durationLabel: '04:02',
    note: 'Gentle Urdu recitation filled with love and remembrance.',
    audioUrl:
      'https://archive.org/download/NAATUrduQasidaBurdaSharif/NaJaneKeuMuhammadDiwanaTera.mp3',
  },
  {
    id: 'aamna-ka-lal-aaya',
    title: 'Aamna Ka Lal Aaya',
    urduTitle: 'آمنہ کا لال آیا',
    reciter: 'Muhammad Farhan Ali Qadri',
    kind: 'Naat',
    durationLabel: '06:01',
    note: 'Beloved Urdu Naat celebrating the blessed birth of the Prophet ﷺ.',
    audioUrl:
      'https://archive.org/download/AlNabiSalluAlaiByOwaisRazaQadriPRAPMX11KAU/AAMNA_KA_LAL_AAYA___MUHAMMAD_FARHAN_ALI_QADRI___OFFICIAL_HD_VIDEO_ZrlUCpaa66o.mp3',
  },
  {
    id: 'allahumma-salli-ala',
    title: 'Allahumma Salli Ala',
    urduTitle: 'اللہم صل علی',
    reciter: 'Classic Urdu Salawat',
    kind: 'Naat',
    durationLabel: '09:10',
    note: 'Peaceful recitation sending blessings and peace upon the Prophet ﷺ.',
    audioUrl:
      'https://archive.org/download/AlNabiSalluAlaiByOwaisRazaQadriPRAPMX11KAU/Allah_Humma_Sallay_Ala_eHTr4_loRWc.mp3',
  },
  {
    id: 'aisa-lagta-hai-madeenay',
    title: 'Aisa Lagta Hai Madeenay Jald',
    urduTitle: 'ایسا لگتا ہے مدینے جلد',
    reciter: 'Haji Mushtaq Attari Qadri',
    kind: 'Naat',
    durationLabel: '08:10',
    note: 'Heartfelt kalam expressing hope to visit the city of the Prophet ﷺ.',
    audioUrl:
      'https://archive.org/download/AisaTujhayKhaliqNeHajiMushtaqQadriHazratOwaisRazaQadriC2R6KahQZw/Aisa_Lagta_Hai_Madeenay_Jald_Haji_Muhammad_Mushtaq_Attari_Qadiri__www_MushtaqAttari_com_gN21auCsuGM.mp3',
  },
  {
    id: 'labbaik-ya-rasulullah',
    title: 'Labbaik Ya Rasulullah',
    urduTitle: 'لبیک یا رسول اللہ',
    reciter: 'Hafiz Tahir Qadri',
    kind: 'Naat',
    durationLabel: '06:32',
    note: 'Devotional Urdu Naat with clear, melodic phrasing.',
    audioUrl:
      'https://archive.org/download/TahirQadri/Labbaik%20ya%20rasulullah_www.anibas.in.mp3',
  },
  {
    id: 'kabe-ki-rounaq',
    title: 'Kaabe Ki Rounaq (Allahu Akbar)',
    urduTitle: 'کعبے کی رونق اللہ اکبر',
    reciter: 'Hafiz Tahir Qadri',
    kind: 'Hamd',
    durationLabel: '06:32',
    note: 'Uplifting Hamd honoring the majesty of Allah and the Sacred House.',
    audioUrl:
      'https://archive.org/download/TahirQadri/Kabe%20ki%20rounak%20Allahu%20akbar_www.anibas.in.mp3',
  },
  {
    id: 'allah-hu-farhan',
    title: 'Allah Hu Allah Hu',
    urduTitle: 'اللہ ہو اللہ ہو',
    reciter: 'Muhammad Farhan Ali Qadri',
    kind: 'Hamd',
    durationLabel: '07:59',
    note: 'Serene Hamd centered on dhikr and gratitude.',
    audioUrl:
      'https://archive.org/download/AlNabiSalluAlaiByOwaisRazaQadriPRAPMX11KAU/Allah_Hu_Allah_Hu_Allah_Hu_Naat__Farhan_Ali_Qadri__Naat_2016__Naat_Allah_Allah_N-qk1z1i0IE.mp3',
  },
];
