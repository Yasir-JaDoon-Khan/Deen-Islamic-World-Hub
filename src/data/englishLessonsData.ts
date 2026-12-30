import { EnglishLevel } from '../types/english';

export interface EnglishLessonItem {
  id: string;
  level: EnglishLevel;
  title: string;
  topic: string;
  rule: string;
  pattern: string;
  examples: Array<{ en: string; tip: string }>;
  practicePrompt: string;
}

export const ENGLISH_LESSONS: EnglishLessonItem[] = [
  {
    id: 'l-beg-present',
    level: 'Beginner',
    title: 'Daily Habits (Present Simple)',
    topic: 'Grammar',
    rule: 'Use the base verb for I / you / we / they, and add -s for he / she / it when talking about daily routines.',
    pattern: 'Subject + base verb (+ s) + time',
    examples: [
      { en: 'I drink coffee every morning.', tip: 'Use base verb "drink" with I.' },
      { en: 'She works at a bank near the station.', tip: 'Add -s to "work" with she.' },
      { en: 'We practice English for fifteen minutes daily.', tip: 'Routine words: every day, daily, usually.' },
    ],
    practicePrompt: 'Tell me three things you do every morning using Present Simple.',
  },
  {
    id: 'l-beg-polite',
    level: 'Beginner',
    title: 'Polite Requests at Cafés & Shops',
    topic: 'Speaking',
    rule: 'Replace direct commands like "Give me" with "Could I have…" or "I would like…" to sound polite and friendly.',
    pattern: 'Could I have + item + please?',
    examples: [
      { en: 'Could I have a medium hot latte, please?', tip: 'Soft and natural everywhere.' },
      { en: 'I would like a glass of cold water.', tip: '"I would like" is softer than "I want".' },
      { en: 'Excuse me, how much is this sandwich?', tip: 'Use "Excuse me" to get attention politely.' },
    ],
    practicePrompt: 'Practice ordering a coffee and a snack politely.',
  },
  {
    id: 'l-beg-past',
    level: 'Beginner',
    title: 'Talking About Yesterday (Past Simple)',
    topic: 'Grammar',
    rule: 'Use regular -ed verbs or common irregular forms (went, saw, ate, made) for finished actions in the past.',
    pattern: 'Yesterday + subject + past verb',
    examples: [
      { en: 'Yesterday I went to the market with my brother.', tip: '"Go" becomes "went" in the past.' },
      { en: 'We watched a great movie last night.', tip: 'Regular verb: watch → watched.' },
      { en: 'She made warm tea for everyone.', tip: '"Make" becomes "made".' },
    ],
    practicePrompt: 'Tell me two things you did yesterday.',
  },
  {
    id: 'l-int-present-perf',
    level: 'Intermediate',
    title: 'For vs. Since (Present Perfect)',
    topic: 'Grammar',
    rule: 'Use "for" with a length of time (two years, ten minutes) and "since" with a starting point (2024, Monday).',
    pattern: 'have/has been + -ing + for / since',
    examples: [
      { en: 'I have been learning English for two years.', tip: 'Length of time → for.' },
      { en: 'He has worked here since January.', tip: 'Starting point → since.' },
      { en: 'Have you lived in this city for a long time?', tip: 'Common friendly small-talk question.' },
    ],
    practicePrompt: 'Make two sentences using "for" and "since" about your own life.',
  },
  {
    id: 'l-int-connectors',
    level: 'Intermediate',
    title: 'Smooth Speaking Connectors',
    topic: 'Fluency',
    rule: 'Link ideas smoothly using "Actually", "However", "As a result", and "On the other hand" instead of repeating "and".',
    pattern: 'Idea 1 + connector + Idea 2',
    examples: [
      { en: 'I was tired; however, I still finished my lesson.', tip: 'Shows gentle contrast.' },
      { en: 'Actually, I prefer tea over coffee in the evening.', tip: 'Politely corrects or adds detail.' },
      { en: 'She practiced daily, and as a result, her confidence grew.', tip: 'Shows clear outcome.' },
    ],
    practicePrompt: 'Share your opinion about working from home using two connectors.',
  },
  {
    id: 'l-int-conditionals',
    level: 'Intermediate',
    title: 'Real Plans & Advice (First Conditional)',
    topic: 'Grammar',
    rule: 'Use "If + present simple, will + base verb" to talk about likely future outcomes and practical advice.',
    pattern: 'If + present, subject + will + verb',
    examples: [
      { en: 'If you speak every day, your fluency will improve fast.', tip: 'Real, likely result.' },
      { en: 'If it rains tomorrow, we will stay inside and read.', tip: 'Do not use "will" inside the if-part.' },
      { en: 'I will call you if I finish the meeting early.', tip: 'You can reverse the two halves.' },
    ],
    practicePrompt: 'Give a friend advice about learning English using an "If…" sentence.',
  },
  {
    id: 'l-adv-soften',
    level: 'Advanced',
    title: 'Diplomatic Workplace Phrasing',
    topic: 'Business',
    rule: 'Soften disagreement or feedback in meetings by framing ideas as questions or shared goals rather than blunt statements.',
    pattern: 'Would it be worth considering… / From my perspective…',
    examples: [
      { en: 'Would it be worth considering a brief delay to verify quality?', tip: 'Sounds collaborative and calm.' },
      { en: 'From my perspective, our primary risk lies in late approvals.', tip: 'Clear ownership without blame.' },
      { en: 'I appreciate your point; could we also weigh the budget impact?', tip: 'Validates before pivoting.' },
    ],
    practicePrompt: 'Politely disagree with a rushed launch deadline in two sentences.',
  },
  {
    id: 'l-adv-nuance',
    level: 'Advanced',
    title: 'High-Impact Story Structure (STAR)',
    topic: 'Interviews',
    rule: 'Deliver crisp interview answers by stating Situation, Task, Action, and measurable Result in under 60 seconds.',
    pattern: 'Context → My Action → Measurable Result',
    examples: [
      { en: 'When a key shipment slipped, I coordinated an expedited replacement within four hours.', tip: 'Concrete action & speed.' },
      { en: 'Transparent updates every thirty minutes preserved the client’s trust.', tip: 'Explains why it worked.' },
      { en: 'As a result, the account renewed annually and referred two partners.', tip: 'Ends on impact.' },
    ],
    practicePrompt: 'Summarize one proud moment at work or school using Situation, Action, and Result.',
  },
];

export interface WordOrderGame {
  id: string;
  level: EnglishLevel;
  hint: string;
  words: string[];
  answer: string;
}

export const WORD_ORDER_GAMES: WordOrderGame[] = [
  {
    id: 'g1',
    level: 'Beginner',
    hint: 'Ask politely for a medium latte.',
    words: ['latte,', 'a', 'Could', 'please?', 'have', 'medium', 'I'],
    answer: 'Could I have a medium latte, please?',
  },
  {
    id: 'g2',
    level: 'Beginner',
    hint: 'Say where you went yesterday.',
    words: ['market', 'Yesterday', 'to', 'went', 'the', 'I'],
    answer: 'Yesterday I went to the market',
  },
  {
    id: 'g3',
    level: 'Intermediate',
    hint: 'Say how long you have been learning English.',
    words: ['two', 'learning', 'been', 'for', 'English', 'have', 'I', 'years.'],
    answer: 'I have been learning English for two years.',
  },
  {
    id: 'g4',
    level: 'Intermediate',
    hint: 'Ask someone politely to slow down.',
    words: ['slowly?', 'you', 'more', 'Could', 'that', 'say', 'again'],
    answer: 'Could you say that again more slowly?',
  },
  {
    id: 'g5',
    level: 'Advanced',
    hint: 'Offer a diplomatic alternative in a meeting.',
    words: ['prioritize', 'we', 'honest,', 'should', 'speed.', 'quality', 'over', 'To', 'be'],
    answer: 'To be honest, we should prioritize quality over speed.',
  },
];
