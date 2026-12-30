import {
  CoachVoiceOption,
  PronunciationDrill,
  SpeakingScenario,
} from '../types/english';

export const COACH_VOICES: CoachVoiceOption[] = [
  { id: 'Kore', label: 'Kore', accentNote: 'Clear female' },
  { id: 'Puck', label: 'Puck', accentNote: 'Friendly male' },
  { id: 'Charon', label: 'Charon', accentNote: 'Calm tutor' },
  { id: 'Zephyr', label: 'Zephyr', accentNote: 'Bright female' },
];

export const FREE_TALK_PROMPTS: string[] = [
  'Tell me about your morning routine and how you like to start the day.',
  'Describe a movie, book, or place you enjoyed recently and why.',
  'What is one skill you would love to learn this year?',
  'Talk about your favorite meal and how it is usually made.',
];

export interface DailyVocabItem {
  id: string;
  word: string;
  phonetic: string;
  meaning: string;
  example: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
}

export const DAILY_VOCAB_ITEMS: DailyVocabItem[] = [
  {
    id: 'v-get-along',
    word: 'Get along with',
    phonetic: '/ɡet əˈlɒŋ wɪð/',
    meaning: 'To have a friendly, easy relationship with someone.',
    example: 'I really get along with everyone on my new team.',
    level: 'Beginner',
  },
  {
    id: 'v-catch-up',
    word: 'Catch up',
    phonetic: '/kætʃ ʌp/',
    meaning: 'To talk with a friend after time apart and share recent news.',
    example: 'Let’s grab coffee this weekend and catch up!',
    level: 'Beginner',
  },
  {
    id: 'v-figure-out',
    word: 'Figure out',
    phonetic: '/ˈfɪɡjər aʊt/',
    meaning: 'To understand or solve something after thinking about it.',
    example: 'Don’t worry — we will figure out the best plan together.',
    level: 'Intermediate',
  },
  {
    id: 'v-worth-while',
    word: 'Worthwhile',
    phonetic: '/ˌwɜːrθˈwaɪl/',
    meaning: 'Deserving the time, effort, or money spent on it.',
    example: 'Practicing English ten minutes a day is genuinely worthwhile.',
    level: 'Intermediate',
  },
  {
    id: 'v-silver-lining',
    word: 'Silver lining',
    phonetic: '/ˈsɪlvər ˈlaɪnɪŋ/',
    meaning: 'A hopeful or positive side inside a difficult situation.',
    example: 'The delay was frustrating, but the silver lining was meeting a kind stranger.',
    level: 'Advanced',
  },
  {
    id: 'v-articulate',
    word: 'Articulate',
    phonetic: '/ɑːrˈtɪkjələt/',
    meaning: 'Able to express thoughts clearly and effectively in speech.',
    example: 'She sounded calm and articulate during the final interview.',
    level: 'Advanced',
  },
];

export interface QuickQuizQuestion {
  id: string;
  situation: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const QUICK_ENGLISH_QUIZ: QuickQuizQuestion[] = [
  {
    id: 'q1',
    situation: 'You want to order a coffee politely at a cafe.',
    options: [
      'Give me one coffee now.',
      'Could I please get a medium latte?',
      'I am wanting one coffee.',
    ],
    correctIndex: 1,
    explanation: '“Could I please get…” is polite, natural, and used every day by fluent speakers.',
  },
  {
    id: 'q2',
    situation: 'Someone asks: “How long have you been learning English?”',
    options: [
      'I learn English since two years.',
      'I have been learning English for two years.',
      'I am learning English from two years.',
    ],
    correctIndex: 1,
    explanation: 'Use “have been + -ing” with “for” to talk about something continuing from the past to now.',
  },
  {
    id: 'q3',
    situation: 'You did not hear someone clearly on a phone call.',
    options: [
      'What? Speak loud!',
      'Sorry, could you say that again a little more slowly?',
      'Repeat your words please.',
    ],
    correctIndex: 1,
    explanation: 'Softening with “Sorry, could you…” keeps the conversation warm and respectful.',
  },
  {
    id: 'q4',
    situation: 'Talking about a trip you took yesterday.',
    options: [
      'Yesterday I go to the market with my brother.',
      'Yesterday I went to the market with my brother.',
      'Yesterday I gone to the market with my brother.',
    ],
    correctIndex: 1,
    explanation: 'Use the simple past “went” when mentioning a finished time like “yesterday.”',
  },
  {
    id: 'q5',
    situation: 'Agreeing warmly with a friend’s idea.',
    options: [
      'Yes, I am agree with you.',
      'That makes total sense — I’m in!',
      'Yes, my mind is same.',
    ],
    correctIndex: 1,
    explanation: 'Never say “I am agree” — say “I agree” or casually “That makes total sense!”',
  },
  {
    id: 'q6',
    situation: 'Ending a polite job interview.',
    options: [
      'Thanks for your time today — I’m looking forward to hearing from you.',
      'Thank you, tell me if I win job.',
      'Okay bye, call me soon.',
    ],
    correctIndex: 0,
    explanation: '“Looking forward to hearing from you” is the classic confident closing line.',
  },
];

export const SPEAKING_SCENARIOS: SpeakingScenario[] = [
  {
    id: 'coffee-shop',
    title: 'Ordering at a Coffee Shop',
    category: 'Daily Life',
    level: 'Beginner',
    durationMinutes: 5,
    goal: 'Order a drink, ask about options, customize milk or sugar, and pay politely.',
    starterLine: 'Good morning! Welcome in. What can I get started for you today?',
    systemPrompt:
      'Play a friendly barista at a busy neighborhood cafe. Keep turns short, polite, and realistic (ask about size, hot or iced, milk preference, or name for the cup).',
  },
  {
    id: 'daily-small-talk',
    title: 'Weekend Small Talk',
    category: 'Daily Life',
    level: 'Beginner',
    durationMinutes: 5,
    goal: 'Greet a coworker, share weekend plans naturally, and ask follow-up questions.',
    starterLine: 'Hey, happy Monday! How was your weekend? Did you get up to anything fun?',
    systemPrompt:
      'Play a warm coworker chatting by the office kitchen on Monday morning. React naturally and ask easy follow-up questions.',
  },
  {
    id: 'airport-checkin',
    title: 'Airport Check-In & Hotel Desk',
    category: 'Travel',
    level: 'Intermediate',
    durationMinutes: 7,
    goal: 'Handle baggage questions, ask for a window seat, and confirm check-in details.',
    starterLine:
      'Hello there! Could I please see your passport and booking confirmation? Are you checking any bags today?',
    systemPrompt:
      'Play an airline check-in agent helping an international traveler. Ask about luggage, seat preference, and carry-on items naturally.',
  },
  {
    id: 'doctor-visit',
    title: 'Doctor’s Appointment',
    category: 'Daily Life',
    level: 'Intermediate',
    durationMinutes: 7,
    goal: 'Describe symptoms clearly, explain how long they lasted, and ask care questions.',
    starterLine:
      'Hi, please have a seat. What brings you in today, and how long have you been feeling this way?',
    systemPrompt:
      'Play a calm, empathetic family doctor conducting a routine checkup. Do not give real medical diagnoses; stay in simple language-practice roleplay.',
  },
  {
    id: 'dining-out',
    title: 'Restaurant Reservation & Dining',
    category: 'Travel',
    level: 'Beginner',
    durationMinutes: 5,
    goal: 'Request a table, ask about dishes or allergies, and politely ask for the bill.',
    starterLine:
      'Good evening! Do you have a reservation with us, or would you like a table for walk-in dining?',
    systemPrompt:
      'Play a welcoming restaurant host/server. Offer seating, mention a daily special, and respond naturally to dietary questions.',
  },
  {
    id: 'job-interview',
    title: 'Job Interview Practice',
    category: 'Career',
    level: 'Intermediate',
    durationMinutes: 10,
    goal: 'Introduce yourself clearly, share a work achievement, and answer behavioral questions.',
    starterLine:
      'Thanks so much for joining us today. To get started, could you tell me a little bit about yourself and what interests you in this role?',
    systemPrompt:
      'Play a thoughtful hiring manager conducting a professional job interview. Ask one focused question at a time (strengths, teamwork, problem solving).',
  },
  {
    id: 'business-qa',
    title: 'Team Meeting & Presentation Q&A',
    category: 'Career',
    level: 'Advanced',
    durationMinutes: 10,
    goal: 'Present ideas concisely, defend timelines calmly, and handle tough follow-up questions.',
    starterLine:
      'Thanks for walking us through your proposal. Before we approve the timeline, what do you see as the biggest risk in the first month?',
    systemPrompt:
      'Play a constructive senior director in a cross-functional meeting. Ask clear, realistic business questions about priorities, trade-offs, and next steps.',
  },
  {
    id: 'ielts-part-2',
    title: 'IELTS Speaking Part 2 & 3',
    category: 'Exams',
    level: 'Advanced',
    durationMinutes: 10,
    goal: 'Organize ideas smoothly using past examples, clear transitions, and descriptive vocabulary.',
    starterLine:
      'I would like you to describe a place you visited that left a lasting impression on you. You can talk about where it was, who you went with, and why it stood out.',
    systemPrompt:
      'Play a calm, supportive IELTS speaking examiner. Ask structured Part 2/3 follow-up questions that invite longer, well-connected answers.',
  },
];

export const PRONUNCIATION_DRILLS: PronunciationDrill[] = [
  {
    id: 'th-1',
    group: 'TH Sounds',
    level: 'Beginner',
    sentence: 'I think this Thursday is the best day for both of us.',
    stressGuide: 'I THINK this THURS-day is the BEST day for BOTH of us.',
    tip: 'Place the tip of your tongue lightly between your front teeth and blow air softly for “th”.',
  },
  {
    id: 'th-2',
    group: 'TH Sounds',
    level: 'Intermediate',
    sentence: 'Although the weather changed, they gathered together smoothly.',
    stressGuide: 'Al-THOUGH the WEA-ther changed, they GA-thered to-GE-ther SMOOTH-ly.',
    tip: 'Use a gentle voiced vibration in your throat for “the”, “they”, “weather”, and “together”.',
  },
  {
    id: 'th-3',
    group: 'TH Sounds',
    level: 'Advanced',
    sentence: 'Three thoughtful authors discussed the theory thoroughly.',
    stressGuide: 'THREE THOUGHT-ful AU-thors dis-CUSSED the THEO-ry THOR-ough-ly.',
    tip: 'Keep the airflow continuous on voiceless “th” without turning it into a sharp “t” or “s”.',
  },
  {
    id: 'rl-1',
    group: 'R & L',
    level: 'Beginner',
    sentence: 'Really lovely red roses grew along the quiet river.',
    stressGuide: 'REAL-ly LOVE-ly RED RO-ses grew a-LONG the QUI-et RI-ver.',
    tip: 'For “l”, touch the tongue tip behind your top teeth; for “r”, pull it slightly back without touching.',
  },
  {
    id: 'rl-2',
    group: 'R & L',
    level: 'Intermediate',
    sentence: 'Please let me clearly explain our revised travel schedule.',
    stressGuide: 'PLEASE let me CLEAR-ly ex-PLAIN our re-VISED TRA-vel SCHE-dule.',
    tip: 'Slow down on clusters like “cl” and “pl” so neither consonant disappears.',
  },
  {
    id: 'rl-3',
    group: 'R & L',
    level: 'Advanced',
    sentence: 'Regular collaboration reliably improves overall productivity.',
    stressGuide: 'RE-gu-lar col-la-bo-RA-tion re-LI-a-bly im-PROVES o-ver-all pro-duc-TI-vi-ty.',
    tip: 'Anchor each word on its single stressed syllable while letting surrounding syllables stay light.',
  },
  {
    id: 'vw-1',
    group: 'V & W',
    level: 'Beginner',
    sentence: 'We visited a very warm village every winter.',
    stressGuide: 'We VI-si-ted a VE-ry WARM VIL-lage EV-ery WIN-ter.',
    tip: 'Touch your top teeth gently to your lower lip for “v”; round both lips forward for “w”.',
  },
  {
    id: 'vw-2',
    group: 'V & W',
    level: 'Intermediate',
    sentence: 'Valuable advice will always save you a week of extra work.',
    stressGuide: 'VAL-u-a-ble ad-VICE will AL-ways SAVE you a WEEK of EX-tra WORK.',
    tip: 'Hold the vibration slightly on “v” in “advice” and “save” so it sounds crisp and clear.',
  },
  {
    id: 'vw-3',
    group: 'V & W',
    level: 'Advanced',
    sentence: 'The interview went remarkably well despite a brief wave of nerves.',
    stressGuide: 'The IN-ter-view went re-MARK-a-bly WELL des-PITE a BRIEF wave of NERVES.',
    tip: 'Watch the contrast between “view” (v) and “went” (w) as you connect them smoothly.',
  },
  {
    id: 'sl-1',
    group: 'Stress & Linking',
    level: 'Beginner',
    sentence: 'Could I have a cup of coffee and a glass of water, please?',
    stressGuide: 'Could I have a CUP of COF-fee and a GLASS of WA-ter, PLEASE?',
    tip: 'Link “cup of” and “glass of” smoothly like “cup-uh” and “glass-uh” for natural rhythm.',
  },
  {
    id: 'sl-2',
    group: 'Stress & Linking',
    level: 'Intermediate',
    sentence: 'I am looking forward to hearing your thoughts on the update.',
    stressGuide: 'I am LOOK-ing FOR-ward to HEAR-ing your THOUGHTS on the UP-date.',
    tip: 'Reduce small words like “to” and “on” while keeping key verbs and nouns clear.',
  },
  {
    id: 'sl-3',
    group: 'Stress & Linking',
    level: 'Advanced',
    sentence: 'To be completely honest, we should prioritize quality over speed.',
    stressGuide: 'To be com-PLETE-ly HO-nest, we should pri-O-ri-tize QUA-li-ty o-ver SPEED.',
    tip: 'Drop your breath slightly after “honest” so the main recommendation lands with confidence.',
  },
];
