import { EnglishLevel } from '../types/english';

export interface DialogueLine {
  speaker: string;
  text: string;
}

export interface LevelDialogueScript {
  lines: DialogueLine[];
  paragraph: string;
}

export interface ScenarioDialogue {
  title: string;
  participants: [string, string];
  byLevel: Record<EnglishLevel, LevelDialogueScript>;
}

export const SCENARIO_DIALOGUES: Record<string, ScenarioDialogue> = {
  'coffee-shop': {
    title: 'At the Coffee Shop: Waiter & Woman',
    participants: ['Waiter', 'Woman'],
    byLevel: {
      Beginner: {
        lines: [
          { speaker: 'Waiter', text: 'Hello! Welcome to our café.' },
          { speaker: 'Woman', text: 'Hi! Good morning.' },
          { speaker: 'Waiter', text: 'How are you today?' },
          { speaker: 'Woman', text: 'I am fine, thank you.' },
          { speaker: 'Waiter', text: 'What drink would you like?' },
          { speaker: 'Woman', text: 'I want a hot coffee, please.' },
          { speaker: 'Waiter', text: 'Small, medium, or big?' },
          { speaker: 'Woman', text: 'A medium cup, please.' },
          { speaker: 'Waiter', text: 'Do you want milk in it?' },
          { speaker: 'Woman', text: 'Yes, a little milk, please.' },
          { speaker: 'Waiter', text: 'Do you want sugar?' },
          { speaker: 'Woman', text: 'Only one spoon of sugar.' },
          { speaker: 'Waiter', text: 'Do you want food too?' },
          { speaker: 'Woman', text: 'Yes, one warm cake, please.' },
          { speaker: 'Waiter', text: 'Here you go. That is five dollars.' },
          { speaker: 'Woman', text: 'Here is the money. Thank you very much!' },
        ],
        paragraph:
          'In the morning, a woman walked into a café and said hello to the waiter. She felt good and asked for one hot medium coffee. The waiter asked about milk and sugar, and she asked for a little milk and one spoon of sugar. She also ordered one warm cake to eat. The waiter gave her the order and told her the price was five dollars. She paid with money and thanked the waiter kindly.',
      },
      Intermediate: {
        lines: [
          { speaker: 'Waiter', text: 'Good morning! Welcome to Sunrise Café. How are you doing today?' },
          { speaker: 'Woman', text: 'Good morning! I am doing well, thank you. It is chilly outside today.' },
          { speaker: 'Waiter', text: 'It really is! Would you like something warm to start your morning?' },
          { speaker: 'Woman', text: 'Yes, please. I would love either a latte or a cappuccino.' },
          { speaker: 'Waiter', text: 'Our cappuccino has extra foam, while the latte is smoother and creamier.' },
          { speaker: 'Woman', text: 'A latte sounds great. Could I get a medium hot latte, please?' },
          { speaker: 'Waiter', text: 'Sure! What kind of milk do you prefer — regular, oat, or almond?' },
          { speaker: 'Woman', text: 'I usually take oat milk because it tastes lightly sweet.' },
          { speaker: 'Waiter', text: 'Nice choice. Would you like vanilla, caramel, or hazelnut syrup?' },
          { speaker: 'Woman', text: 'Just a little vanilla would be lovely, and less sugar, please.' },
          { speaker: 'Waiter', text: 'No problem, I will make it half-sweet. Anything to eat with it?' },
          { speaker: 'Woman', text: 'Do you have fresh croissants or muffins this morning?' },
          { speaker: 'Waiter', text: 'Yes, our butter croissants just came out of the oven ten minutes ago.' },
          { speaker: 'Woman', text: 'That sounds delicious! Please add one warm croissant on a plate.' },
          { speaker: 'Waiter', text: 'Certainly! Are you drinking it here or taking it to go?' },
          { speaker: 'Woman', text: 'I will stay here by the window so I can relax and read.' },
          { speaker: 'Waiter', text: 'Wonderful. Your total is seven dollars and fifty cents. Your name, please?' },
          { speaker: 'Woman', text: 'My name is Sara. Here is my card — thank you so much!' },
        ],
        paragraph:
          'One chilly morning, a woman walked into Sunrise Café and smiled as the waiter greeted her warmly. She wanted something hot to start her day and wondered whether to choose a latte or a cappuccino. After hearing that the latte was smoother and creamier, she ordered a medium hot latte with oat milk and light vanilla syrup. Because fresh butter croissants had just come out of the oven, she added one warm croissant to enjoy beside the window. Before paying seven dollars and fifty cents by card, she gave her name as Sara and thanked the waiter for his kind help.',
      },
      Advanced: {
        lines: [
          { speaker: 'Waiter', text: 'Good morning, and welcome to Sunrise Café. May I interest you in our seasonal roast?' },
          { speaker: 'Woman', text: 'Good morning! That sounds intriguing — could you describe its flavor profile?' },
          { speaker: 'Waiter', text: 'Certainly. It is a single-origin Ethiopian blend with subtle notes of jasmine and dark chocolate.' },
          { speaker: 'Woman', text: 'I would love something smooth rather than overly acidic. Would it work well as a flat white?' },
          { speaker: 'Waiter', text: 'Exceptionally well. Steamed milk brings out the cocoa finish and softens the brightness.' },
          { speaker: 'Woman', text: 'Wonderful, let us go with a regular flat white made with barista-grade oat milk.' },
          { speaker: 'Waiter', text: 'An excellent pairing. Would you prefer it unsweetened, or with a touch of raw honey?' },
          { speaker: 'Woman', text: 'Unsweetened, please — I like to appreciate the natural richness of the espresso.' },
          { speaker: 'Waiter', text: 'I completely understand. Would you care to browse our pastry selection as well?' },
          { speaker: 'Woman', text: 'What would you personally recommend to complement a flat white?' },
          { speaker: 'Waiter', text: 'Our flaky almond croissant balances the roasted espresso notes remarkably well.' },
          { speaker: 'Woman', text: 'You have convinced me. Could you warm it slightly before serving?' },
          { speaker: 'Waiter', text: 'Of course. Will you be relaxing inside this morning or heading straight to work?' },
          { speaker: 'Woman', text: 'I have half an hour before a client call, so I would love a quiet corner table.' },
          { speaker: 'Waiter', text: 'The sunlit booth by the bookshelf is open — I will bring everything straight over.' },
          { speaker: 'Woman', text: 'That is wonderfully thoughtful. Could I settle the bill by contactless card now?' },
          { speaker: 'Waiter', text: 'Certainly, that comes to ten dollars and twenty-five cents. May I take your name?' },
          { speaker: 'Woman', text: 'It is Sara. I genuinely appreciate the recommendation — enjoy the rest of your morning!' },
        ],
        paragraph:
          'Stepping into Sunrise Café before an early client call, Sara asked the waiter to describe their seasonal single-origin roast. Intrigued by its subtle notes of jasmine and dark chocolate, she chose an unsweetened flat white with barista-grade oat milk so she could appreciate the espresso’s natural richness. Seeking a balanced pairing, she gladly accepted the waiter’s recommendation of a lightly warmed almond croissant and settled into a sunlit corner booth near the bookshelf. After paying ten dollars and twenty-five cents by contactless card, she praised the waiter’s thoughtful guidance and wished him a pleasant morning.',
      },
    },
  },
  'daily-small-talk': {
    title: 'Weekend Small Talk: Two Coworkers',
    participants: ['Daniel', 'Maya'],
    byLevel: {
      Beginner: {
        lines: [
          { speaker: 'Daniel', text: 'Hi Maya! Good morning.' },
          { speaker: 'Maya', text: 'Good morning, Daniel!' },
          { speaker: 'Daniel', text: 'How was your weekend?' },
          { speaker: 'Maya', text: 'It was very nice and calm.' },
          { speaker: 'Daniel', text: 'What did you do on Sunday?' },
          { speaker: 'Maya', text: 'I walked in the park with my sister.' },
          { speaker: 'Daniel', text: 'That sounds happy! Was it sunny?' },
          { speaker: 'Maya', text: 'Yes, the weather was warm and sunny.' },
          { speaker: 'Daniel', text: 'I helped my brother move house on Saturday.' },
          { speaker: 'Maya', text: 'Oh, wow! Were you very tired?' },
          { speaker: 'Daniel', text: 'Yes, but we ate pizza at night.' },
          { speaker: 'Maya', text: 'Nice! Let us get tea after work today.' },
        ],
        paragraph:
          'On Monday morning, Daniel and Maya greeted each other at work. Maya told him her weekend was calm and she walked in the sunny park with her sister on Sunday. Daniel shared that he helped his brother move on Saturday and ate pizza at night. They smiled and agreed to drink tea after work.',
      },
      Intermediate: {
        lines: [
          { speaker: 'Daniel', text: 'Hey Maya, happy Monday! How was your weekend?' },
          { speaker: 'Maya', text: 'Happy Monday, Daniel! It was really relaxing, honestly. How about yours?' },
          { speaker: 'Daniel', text: 'Busy but fun. I helped my brother move into a new apartment on Saturday.' },
          { speaker: 'Maya', text: 'Moving is tiring! Did everything fit into the new place?' },
          { speaker: 'Daniel', text: 'Almost everything — his big sofa took three tries to fit through the door.' },
          { speaker: 'Maya', text: 'Haha, I can imagine! At least you got a good workout.' },
          { speaker: 'Daniel', text: 'For sure! We ordered pizza afterward and watched the match.' },
          { speaker: 'Maya', text: 'That sounds great. On Sunday I took a long walk in the park.' },
          { speaker: 'Daniel', text: 'Sunday weather was perfect for walking. Did you go with friends?' },
          { speaker: 'Maya', text: 'My sister and I brought coffee and sat near the lake for an hour.' },
          { speaker: 'Daniel', text: 'That sounds peaceful. I should spend time outdoors next weekend too.' },
          { speaker: 'Maya', text: 'Let us grab tea after the ten o’clock meeting!' },
        ],
        paragraph:
          'On Monday morning, Daniel asked Maya how her weekend went. She explained that she enjoyed a peaceful Sunday walk with her sister by the lake, while Daniel laughed about spending Saturday moving his brother’s sofa through a narrow doorway before ordering pizza. They agreed to catch up over tea right after their ten o’clock meeting.',
      },
      Advanced: {
        lines: [
          { speaker: 'Daniel', text: 'Morning, Maya! Did you manage to recharge properly over the weekend?' },
          { speaker: 'Maya', text: 'Surprisingly well, actually. I deliberately unplugged from screens on Sunday.' },
          { speaker: 'Daniel', text: 'I admire that discipline. Mine was slightly hectic — I helped my brother relocate.' },
          { speaker: 'Maya', text: 'Relocating always takes twice as long as expected. Did everything go smoothly?' },
          { speaker: 'Daniel', text: 'Mostly, aside from wrestling an oversized sectional sofa up two flights of stairs.' },
          { speaker: 'Maya', text: 'Sounds like you earned yourself a very generous reward afterward!' },
          { speaker: 'Daniel', text: 'Indeed — pizza and late-night football felt thoroughly deserved. How did you spend Sunday?' },
          { speaker: 'Maya', text: 'My sister and I strolled around the lake with thermos coffee and just caught up.' },
          { speaker: 'Daniel', text: 'That kind of unhurried morning really resets your mindset for the week ahead.' },
          { speaker: 'Maya', text: 'Completely. Speaking of the week, are we aligned for the ten o’clock briefing?' },
          { speaker: 'Daniel', text: 'Almost there — I would love your quick perspective on the final two slides beforehand.' },
          { speaker: 'Maya', text: 'Happy to take a look right now, and let us grab tea once we wrap up.' },
        ],
        paragraph:
          'Catching up before Monday’s briefing, Maya told Daniel she had deliberately unplugged from screens on Sunday to stroll beside the lake with her sister and reset her mindset. Daniel chuckled about his far more hectic Saturday helping his brother relocate an oversized sofa up two flights of stairs, rewarded by pizza and football. They quickly aligned on reviewing two presentation slides and planned to relax over tea afterward.',
      },
    },
  },
  'airport-checkin': {
    title: 'Airport Check-In: Agent & Traveler',
    participants: ['Agent', 'Traveler'],
    byLevel: {
      Beginner: {
        lines: [
          { speaker: 'Agent', text: 'Hello! Where are you flying today?' },
          { speaker: 'Traveler', text: 'Hello! I am flying to London.' },
          { speaker: 'Agent', text: 'May I see your passport, please?' },
          { speaker: 'Traveler', text: 'Yes, here is my passport and ticket.' },
          { speaker: 'Agent', text: 'Do you have a big bag?' },
          { speaker: 'Traveler', text: 'Yes, I have one big bag.' },
          { speaker: 'Agent', text: 'Please put it on the scale.' },
          { speaker: 'Traveler', text: 'Okay, here it is.' },
          { speaker: 'Agent', text: 'Good! The weight is okay.' },
          { speaker: 'Traveler', text: 'Thank you! Can I sit by the window?' },
          { speaker: 'Agent', text: 'Yes, your seat is 14A at Gate B12.' },
          { speaker: 'Traveler', text: 'Great! Thank you for your help.' },
        ],
        paragraph:
          'At the airport, the traveler told the agent she was flying to London and showed her passport and ticket. She put one big bag on the scale, and the agent said the weight was fine. The traveler asked for a window seat and received seat 14A at Gate B12. She thanked the agent happily.',
      },
      Intermediate: {
        lines: [
          { speaker: 'Agent', text: 'Good afternoon! Where are you flying to today?' },
          { speaker: 'Traveler', text: 'Good afternoon! I am flying to London on flight BA204.' },
          { speaker: 'Agent', text: 'Could I please see your passport and booking confirmation?' },
          { speaker: 'Traveler', text: 'Of course, here is my passport and my mobile ticket.' },
          { speaker: 'Agent', text: 'Are you checking any suitcases today, or just carry-on?' },
          { speaker: 'Traveler', text: 'One large suitcase to check and this small backpack with me.' },
          { speaker: 'Agent', text: 'Please place your suitcase on the scale beside the counter.' },
          { speaker: 'Traveler', text: 'Sure — I hope it is not over the weight limit.' },
          { speaker: 'Agent', text: 'Right at twenty-one kilograms, so it is safely under the limit.' },
          { speaker: 'Traveler', text: 'What a relief! Could I get a window seat if one is available?' },
          { speaker: 'Agent', text: 'Yes, seat 14A is open. Boarding starts at four-fifteen from Gate B12.' },
          { speaker: 'Traveler', text: 'Thank you so much! I will head through security now.' },
        ],
        paragraph:
          'The traveler showed her passport and mobile ticket for flight BA204 to London. Relieved to learn her checked suitcase weighed twenty-one kilograms, safely beneath the limit, she requested a window seat and received 14A. With boarding scheduled at four-fifteen from Gate B12, she thanked the agent and headed to security.',
      },
      Advanced: {
        lines: [
          { speaker: 'Agent', text: 'Good afternoon. May I assist you with check-in for your London departure?' },
          { speaker: 'Traveler', text: 'Thank you. I am booked on BA204 and already checked in online, though I need to drop a bag.' },
          { speaker: 'Agent', text: 'Certainly — please hand over your passport so I can verify your reservation.' },
          { speaker: 'Traveler', text: 'Here you are. Also, is there any chance of relocating closer to the front of the cabin?' },
          { speaker: 'Agent', text: 'Let me take a quick look. Your bag weighs twenty-one kilograms, well within your allowance.' },
          { speaker: 'Traveler', text: 'Wonderful. I packed cautiously to avoid any excess baggage surprises.' },
          { speaker: 'Agent', text: 'I managed to secure window seat 14A, which offers extra legroom near the forward section.' },
          { speaker: 'Traveler', text: 'That is much appreciated, especially on a long-haul journey.' },
          { speaker: 'Agent', text: 'Do ensure all lithium batteries and valuables remain inside your carry-on backpack.' },
          { speaker: 'Traveler', text: 'Everything essential is right here with me. Has the departure gate been finalized?' },
          { speaker: 'Agent', text: 'Yes, Gate B12. Boarding commences promptly at four-fifteen.' },
          { speaker: 'Traveler', text: 'Perfect — thank you for making the process effortless.' },
        ],
        paragraph:
          'Having checked in online for flight BA204 to London, the traveler approached the bag-drop desk to check her twenty-one-kilogram suitcase and politely inquire about a forward cabin seat. The agent confirmed her baggage fell comfortably within allowance, reassigned her to spacious window seat 14A, and reminded her to keep valuables in her carry-on. With Gate B12 boarding set for four-fifteen, the traveler praised the effortless service.',
      },
    },
  },
  'doctor-visit': {
    title: 'Doctor’s Visit: Doctor & Patient',
    participants: ['Doctor', 'Patient'],
    byLevel: {
      Beginner: {
        lines: [
          { speaker: 'Doctor', text: 'Hello! Please sit down. How do you feel?' },
          { speaker: 'Patient', text: 'Hello, Doctor. My throat hurts.' },
          { speaker: 'Doctor', text: 'Do you have a cough too?' },
          { speaker: 'Patient', text: 'Yes, a small cough for three days.' },
          { speaker: 'Doctor', text: 'Do you have a fever?' },
          { speaker: 'Patient', text: 'No, no fever. I just feel tired.' },
          { speaker: 'Doctor', text: 'Let me check your throat now.' },
          { speaker: 'Patient', text: 'Okay, thank you.' },
          { speaker: 'Doctor', text: 'It is just a small cold.' },
          { speaker: 'Patient', text: 'What should I do at home?' },
          { speaker: 'Doctor', text: 'Drink warm water and rest tomorrow.' },
          { speaker: 'Patient', text: 'Thank you, Doctor! Goodbye.' },
        ],
        paragraph:
          'A patient visited the doctor because her throat hurt and she had a small cough for three days. She had no fever, only tiredness. After checking her throat, the doctor said it was just a simple cold and told her to drink warm water and rest at home. The patient thanked the doctor and felt better.',
      },
      Intermediate: {
        lines: [
          { speaker: 'Doctor', text: 'Good morning! Please come in. What brings you here today?' },
          { speaker: 'Patient', text: 'Good morning, Doctor. I have had a sore throat and cough for three days.' },
          { speaker: 'Doctor', text: 'Have you had a fever, headache, or trouble sleeping?' },
          { speaker: 'Patient', text: 'I had a mild headache last night, though no fever.' },
          { speaker: 'Doctor', text: 'Are you taking any medicine right now?' },
          { speaker: 'Patient', text: 'Just warm tea with honey and throat lozenges.' },
          { speaker: 'Doctor', text: 'Good start. Let me listen to your breathing and check your throat.' },
          { speaker: 'Patient', text: 'Of course, go right ahead.' },
          { speaker: 'Doctor', text: 'Your lungs sound clear — it looks like a mild seasonal cold.' },
          { speaker: 'Patient', text: 'Oh good, I was worried it might be serious. Should I stay home tomorrow?' },
          { speaker: 'Doctor', text: 'Yes, one extra day of rest and plenty of fluids will help.' },
          { speaker: 'Patient', text: 'Thank you so much, Doctor. I feel much calmer now!' },
        ],
        paragraph:
          'During a calm checkup, the patient described three days of a sore throat, light cough, and mild headache, noting she had been drinking warm tea with honey. After listening to her breathing, the doctor reassured her that her lungs were clear and she simply had a seasonal cold. Advising fluids and one extra rest day, the doctor helped her leave feeling relieved.',
      },
      Advanced: {
        lines: [
          { speaker: 'Doctor', text: 'Good morning. Could you walk me through when these symptoms first emerged?' },
          { speaker: 'Patient', text: 'Certainly. It started three days ago as a scratchy throat and gradually progressed to a persistent dry cough.' },
          { speaker: 'Doctor', text: 'Have you experienced any fever, body aches, or shortness of breath alongside it?' },
          { speaker: 'Patient', text: 'Only mild fatigue and a slight headache yesterday evening — nothing feverish.' },
          { speaker: 'Doctor', text: 'That is reassuring. Have you relied on any over-the-counter remedies so far?' },
          { speaker: 'Patient', text: 'Mostly warm herbal tea, honey, and saline throat lozenges to stay comfortable.' },
          { speaker: 'Doctor', text: 'Let us examine your throat and listen carefully to your chest to rule out infection.' },
          { speaker: 'Patient', text: 'Of course, please go ahead.' },
          { speaker: 'Doctor', text: 'Your lungs are completely clear, and inflammation is minimal — consistent with a viral cold.' },
          { speaker: 'Patient', text: 'I am relieved to hear that. Would resting tomorrow significantly speed up recovery?' },
          { speaker: 'Doctor', text: 'Undoubtedly. Hydration, vocal rest, and quality sleep remain your most effective approach.' },
          { speaker: 'Patient', text: 'Thank you for the clear explanation — I will follow up if anything changes.' },
        ],
        paragraph:
          'Explaining how her scratchy throat progressed into a persistent dry cough over three days, the patient confirmed she felt only mild fatigue without fever or breathlessness. Following a thorough chest and throat examination, the doctor ruled out infection and attributed the symptoms to a mild viral cold. Emphasizing hydration, vocal rest, and sleep, the doctor encouraged a follow-up visit only if symptoms unexpectedly lingered.',
      },
    },
  },
  'dining-out': {
    title: 'Restaurant Dinner: Server & Guest',
    participants: ['Server', 'Guest'],
    byLevel: {
      Beginner: {
        lines: [
          { speaker: 'Server', text: 'Hello! Welcome to Olive Bistro.' },
          { speaker: 'Guest', text: 'Hi! One table for two, please.' },
          { speaker: 'Server', text: 'Yes, please come this way.' },
          { speaker: 'Guest', text: 'Thank you! This table is nice.' },
          { speaker: 'Server', text: 'Here are your menus. Water?' },
          { speaker: 'Guest', text: 'Yes, cold water with lemon, please.' },
          { speaker: 'Server', text: 'Are you ready to order food?' },
          { speaker: 'Guest', text: 'Yes. Grilled fish for me and pasta for my friend.' },
          { speaker: 'Server', text: 'Do you have any food allergies?' },
          { speaker: 'Guest', text: 'Yes, please no nuts in the pasta.' },
          { speaker: 'Server', text: 'Okay, no nuts. I will tell the kitchen.' },
          { speaker: 'Guest', text: 'Thank you very much!' },
        ],
        paragraph:
          'A guest walked into Olive Bistro and asked the server for a table for two. She thanked the server for the menus and ordered cold water with lemon. Then she chose grilled fish for herself and pasta with no nuts for her friend. The server promised to tell the kitchen right away.',
      },
      Intermediate: {
        lines: [
          { speaker: 'Server', text: 'Good evening! Welcome to Olive Bistro. Do you have a reservation?' },
          { speaker: 'Guest', text: 'No reservation — do you have a table for two?' },
          { speaker: 'Server', text: 'Yes, right this way! Indoors or on the patio?' },
          { speaker: 'Guest', text: 'Indoors near the lamp would be lovely, thank you.' },
          { speaker: 'Server', text: 'Can I bring you sparkling or still water first?' },
          { speaker: 'Guest', text: 'Still water with lemon for both of us, please.' },
          { speaker: 'Server', text: 'Our chef’s special tonight is grilled salmon with garlic herbs.' },
          { speaker: 'Guest', text: 'That sounds wonderful! Does it come with vegetables or rice?' },
          { speaker: 'Server', text: 'Both — roasted seasonal vegetables and lemon butter rice.' },
          { speaker: 'Guest', text: 'I will take the salmon, and my friend would like the tomato pasta with no nuts.' },
          { speaker: 'Server', text: 'I will note that allergy carefully. Would you like dessert menus later?' },
          { speaker: 'Guest', text: 'Yes please, we would love to see them!' },
        ],
        paragraph:
          'Arriving at Olive Bistro without a reservation, the guest requested a cozy indoor table for two and still water with lemon. After learning the chef’s special salmon came with roasted vegetables and lemon butter rice, she ordered it alongside nut-free tomato pasta for her friend. The server noted the allergy carefully and offered to return with dessert menus later.',
      },
      Advanced: {
        lines: [
          { speaker: 'Server', text: 'Good evening, and welcome to Olive Bistro. Have you dined with us previously?' },
          { speaker: 'Guest', text: 'It is our first visit! We do not have a reservation, though we wondered if a table for two might be free.' },
          { speaker: 'Server', text: 'You are in luck — we have a quiet corner booth indoors or seating on the terrace.' },
          { speaker: 'Guest', text: 'The indoor booth sounds wonderfully intimate, thank you.' },
          { speaker: 'Server', text: 'Splendid. Shall we begin with still or sparkling water while you explore the menu?' },
          { speaker: 'Guest', text: 'Chilled still water with fresh lemon would be ideal. What stands out tonight?' },
          { speaker: 'Server', text: 'The kitchen is featuring wild-caught salmon finished with herb butter and charred vegetables.' },
          { speaker: 'Guest', text: 'That sounds exceptional. Could my companion order the heirloom tomato pasta instead?' },
          { speaker: 'Server', text: 'Of course. Before I submit the order, should I flag any dietary restrictions?' },
          { speaker: 'Guest', text: 'Yes, please ensure the pasta is strictly nut-free due to a severe allergy.' },
          { speaker: 'Server', text: 'I will alert the chef personally and oversee cross-contact precautions.' },
          { speaker: 'Guest', text: 'We sincerely appreciate that care — and do save room for us to browse dessert afterward.' },
        ],
        paragraph:
          'Visiting Olive Bistro for the first time without a reservation, the guest secured an intimate indoor booth and ordered chilled still water with lemon. Drawn to the evening’s wild-caught salmon with herb butter, she paired it with heirloom tomato pasta for her companion while flagging a strict nut allergy. The server assured her the chef would personally oversee kitchen precautions before returning later with dessert options.',
      },
    },
  },
  'job-interview': {
    title: 'Job Interview: Manager & Candidate',
    participants: ['Manager', 'Candidate'],
    byLevel: {
      Beginner: {
        lines: [
          { speaker: 'Manager', text: 'Hello! Thank you for coming today.' },
          { speaker: 'Candidate', text: 'Hello! Thank you for meeting me.' },
          { speaker: 'Manager', text: 'Please tell me about your work.' },
          { speaker: 'Candidate', text: 'I worked in customer help for three years.' },
          { speaker: 'Manager', text: 'Why do you want this job?' },
          { speaker: 'Candidate', text: 'I like your team and helping people.' },
          { speaker: 'Manager', text: 'What is your best skill?' },
          { speaker: 'Candidate', text: 'I am calm and I listen very well.' },
          { speaker: 'Manager', text: 'Do you like working in a team?' },
          { speaker: 'Candidate', text: 'Yes, I love sharing ideas with others.' },
          { speaker: 'Manager', text: 'Do you have any questions for me?' },
          { speaker: 'Candidate', text: 'Yes — what will I learn in my first month?' },
        ],
        paragraph:
          'At a job interview, the candidate greeted the manager politely and explained she had three years of customer help work. She shared that she wanted the job because she enjoys helping people and working calmly in a team. Before finishing, she asked what she would learn during her first month.',
      },
      Intermediate: {
        lines: [
          { speaker: 'Manager', text: 'Good morning! Thank you for taking the time to meet today.' },
          { speaker: 'Candidate', text: 'Good morning! Thank you for having me — I am excited about this role.' },
          { speaker: 'Manager', text: 'Could you tell me a little about your background?' },
          { speaker: 'Candidate', text: 'I have three years in customer support and love solving problems clearly.' },
          { speaker: 'Manager', text: 'Can you share a difficult problem you solved at work?' },
          { speaker: 'Candidate', text: 'Once a client missed a delivery, so I stayed calm and arranged same-day replacement.' },
          { speaker: 'Manager', text: 'How did the client respond after that?' },
          { speaker: 'Candidate', text: 'They thanked our team and renewed their contract the next month.' },
          { speaker: 'Manager', text: 'Impressive! What would you say is your biggest strength?' },
          { speaker: 'Candidate', text: 'Patience and listening carefully before giving a simple solution.' },
          { speaker: 'Manager', text: 'Do you have any questions about the position?' },
          { speaker: 'Candidate', text: 'Yes — what does success look like in the first three months here?' },
        ],
        paragraph:
          'During her job interview, the candidate spoke confidently about three years in customer support and described calmly turning a missed delivery into a renewed contract through same-day replacement. Highlighting patience and careful listening as her top strengths, she ended strong by asking how success is measured in the first three months.',
      },
      Advanced: {
        lines: [
          { speaker: 'Manager', text: 'Good morning. We were impressed by your background — tell us what drew you to this opportunity.' },
          { speaker: 'Candidate', text: 'Thank you. Your reputation for proactive customer retention aligns closely with how I approach service.' },
          { speaker: 'Manager', text: 'Walk me through a high-pressure situation where your judgment made a measurable difference.' },
          { speaker: 'Candidate', text: 'When a flagship account faced a critical shipment failure, I coordinated an expedited replacement within four hours.' },
          { speaker: 'Manager', text: 'How did you preserve trust throughout that delay?' },
          { speaker: 'Candidate', text: 'Transparent updates every thirty minutes and clear ownership prevented frustration from escalating.' },
          { speaker: 'Manager', text: 'And the long-term outcome?' },
          { speaker: 'Candidate', text: 'Not only did they renew annually, they upgraded their tier and referred two partner firms.' },
          { speaker: 'Manager', text: 'How would you characterize your collaboration style with product teams?' },
          { speaker: 'Candidate', text: 'I translate recurring client friction into concise feedback loops rather than isolated complaints.' },
          { speaker: 'Manager', text: 'That is a valuable perspective. What would you like to ask us?' },
          { speaker: 'Candidate', text: 'Which strategic bottleneck would you hope this hire resolves within the first ninety days?' },
        ],
        paragraph:
          'Highlighting her commitment to proactive customer retention, the candidate detailed how transparent updates and a four-hour expedited replacement saved a flagship account—ultimately leading to an upgraded renewal and two referrals. She also articulated how she bridges client insights with product teams before concluding with a sharp question about the department’s primary ninety-day bottleneck.',
      },
    },
  },
  'business-qa': {
    title: 'Team Meeting: Director & Speaker',
    participants: ['Director', 'Speaker'],
    byLevel: {
      Beginner: {
        lines: [
          { speaker: 'Director', text: 'Good job on your plan today!' },
          { speaker: 'Speaker', text: 'Thank you! I can answer questions now.' },
          { speaker: 'Director', text: 'Is there any big risk this month?' },
          { speaker: 'Speaker', text: 'Yes, late design notes can slow us down.' },
          { speaker: 'Director', text: 'How can we stop that problem?' },
          { speaker: 'Speaker', text: 'We can share early work every Tuesday.' },
          { speaker: 'Director', text: 'Are two people enough for testing?' },
          { speaker: 'Speaker', text: 'Yes, two engineers start on Monday.' },
          { speaker: 'Director', text: 'When is the short video guide ready?' },
          { speaker: 'Speaker', text: 'It will be ready two days before launch.' },
          { speaker: 'Director', text: 'Good plan! I approve this schedule.' },
          { speaker: 'Speaker', text: 'Great, I will email the summary today.' },
        ],
        paragraph:
          'After presenting a simple work plan, the speaker answered the director’s questions clearly. He noted that late design notes were the main risk and suggested sharing drafts every Tuesday. Confirming two engineers would start testing Monday and the video guide would be ready two days before launch, he earned quick approval.',
      },
      Intermediate: {
        lines: [
          { speaker: 'Director', text: 'Thanks for walking us through your launch plan. That was very clear.' },
          { speaker: 'Speaker', text: 'Thank you! Happy to answer any questions before we finalize the schedule.' },
          { speaker: 'Director', text: 'What do you see as the biggest risk during the first month?' },
          { speaker: 'Speaker', text: 'Tight design review timing, especially if feedback arrives late.' },
          { speaker: 'Director', text: 'How can we reduce that delay early on?' },
          { speaker: 'Speaker', text: 'Share rough drafts every Tuesday so everyone gives input before Friday.' },
          { speaker: 'Director', text: 'Do we have enough capacity on the testing team?' },
          { speaker: 'Speaker', text: 'Yes, two engineers are scheduled to start testing next Monday morning.' },
          { speaker: 'Director', text: 'Will support review the video guide before customers see it?' },
          { speaker: 'Speaker', text: 'Definitely — we booked a thirty-minute walkthrough on Thursday.' },
          { speaker: 'Director', text: 'Great planning. Let us approve this timeline and check in next week.' },
          { speaker: 'Speaker', text: 'Sounds good! I will send a summary note right after this call.' },
        ],
        paragraph:
          'Following his project launch presentation, the speaker outlined that late design feedback posed the primary first-month risk and proposed Tuesday draft checkpoints. With two engineers set for Monday testing and a Thursday support walkthrough scheduled for the training video, the director confidently approved the timeline.',
      },
      Advanced: {
        lines: [
          { speaker: 'Director', text: 'A remarkably crisp roadmap. Where do you foresee the highest execution exposure in month one?' },
          { speaker: 'Speaker', text: 'Approval bottlenecks during design QA — asynchronous sign-offs tend to compound delays.' },
          { speaker: 'Director', text: 'What structural safeguard keeps momentum intact without sacrificing quality?' },
          { speaker: 'Speaker', text: 'We instituted rolling Tuesday previews with a firm forty-eight-hour feedback window.' },
          { speaker: 'Director', text: 'Are engineering resources ring-fenced for regression testing?' },
          { speaker: 'Speaker', text: 'Yes, two senior engineers are fully allocated starting Monday, eliminating competing sprint priorities.' },
          { speaker: 'Director', text: 'How are we validating customer enablement materials prior to release?' },
          { speaker: 'Speaker', text: 'Support is running a Thursday dry run using the walkthrough video and one-page playbooks.' },
          { speaker: 'Director', text: 'And the rollout communication cadence?' },
          { speaker: 'Speaker', text: 'Segmented announcement Tuesday at nine a.m. to maximize open rates and buffer support load.' },
          { speaker: 'Director', text: 'Thorough mitigation across the board. Consider the timeline green-lit.' },
          { speaker: 'Speaker', text: 'Appreciate the backing — I will circulate action items and owners within the hour.' },
        ],
        paragraph:
          'Addressing executive questions around his launch roadmap, the speaker pinpointed asynchronous design approvals as the top risk and introduced rolling Tuesday previews with a forty-eight-hour feedback SLA. By dedicating two senior engineers exclusively to Monday regression testing, scheduling a Thursday enablement dry run, and staggering Tuesday morning communications, he secured immediate green-light approval.',
      },
    },
  },
  'ielts-part-2': {
    title: 'IELTS Practice: Examiner & Student',
    participants: ['Examiner', 'Student'],
    byLevel: {
      Beginner: {
        lines: [
          { speaker: 'Examiner', text: 'Please tell me about a nice place you visited.' },
          { speaker: 'Student', text: 'I visited a quiet mountain valley last year.' },
          { speaker: 'Examiner', text: 'Where is this place?' },
          { speaker: 'Student', text: 'It is in the north of my country.' },
          { speaker: 'Examiner', text: 'Who did you go with?' },
          { speaker: 'Student', text: 'I went there with two good friends.' },
          { speaker: 'Examiner', text: 'What did you see there?' },
          { speaker: 'Student', text: 'I saw tall white mountains and a blue river.' },
          { speaker: 'Examiner', text: 'What did you do every day?' },
          { speaker: 'Student', text: 'We walked on hills and drank hot tea.' },
          { speaker: 'Examiner', text: 'Do you want to go back again?' },
          { speaker: 'Student', text: 'Yes! I want to go again next spring.' },
        ],
        paragraph:
          'In speaking practice, the student described visiting a quiet mountain valley in the north with two close friends. They saw tall snowy mountains and a clear blue river, spent their days walking on hills, and drank hot tea together. The student smiled and said he wants to return next spring.',
      },
      Intermediate: {
        lines: [
          { speaker: 'Examiner', text: 'Describe a place you visited that left a lasting impression.' },
          { speaker: 'Student', text: 'I would love to talk about a peaceful mountain valley I visited last autumn.' },
          { speaker: 'Examiner', text: 'Where is it located, and who traveled with you?' },
          { speaker: 'Student', text: 'It is in northern Pakistan, and I went with my two closest friends.' },
          { speaker: 'Examiner', text: 'What made the scenery feel special to you?' },
          { speaker: 'Student', text: 'The snow-covered peaks, golden trees, and clear river felt calm.' },
          { speaker: 'Examiner', text: 'What did you spend most of your time doing?' },
          { speaker: 'Student', text: 'We hiked quiet trails, drank hot tea with locals, and took sunset photos.' },
          { speaker: 'Examiner', text: 'Why do people enjoy visiting natural places today?' },
          { speaker: 'Student', text: 'City life is fast and noisy, so nature helps people slow down and breathe.' },
          { speaker: 'Examiner', text: 'Does tourism help small mountain towns?' },
          { speaker: 'Student', text: 'Yes, it creates jobs, as long as visitors respect the environment.' },
        ],
        paragraph:
          'During an IELTS practice session, the student vividly recalled an autumn trip with close friends to a peaceful valley in northern Pakistan filled with golden trees and snow-capped peaks. Explaining why modern travelers seek nature, he noted that it balances busy city life while supporting rural economies—provided visitors care for the environment.',
      },
      Advanced: {
        lines: [
          { speaker: 'Examiner', text: 'Could you describe a destination that genuinely reshaped your perspective?' },
          { speaker: 'Student', text: 'Certainly — a remote alpine valley in northern Pakistan I explored with two lifelong friends last autumn.' },
          { speaker: 'Examiner', text: 'What particular qualities set the landscape apart?' },
          { speaker: 'Student', text: 'The stark interplay of glacial peaks, amber foliage, and glacial rivers created an almost meditative stillness.' },
          { speaker: 'Examiner', text: 'Is there a singular memory that remains especially vivid?' },
          { speaker: 'Student', text: 'Waking before dawn to pure acoustic serenity — solely birdsong and rushing water, utterly detached from notifications.' },
          { speaker: 'Examiner', text: 'Why do you think ecotourism resonates so powerfully with urban generations?' },
          { speaker: 'Student', text: 'As cities accelerate cognitively and visually, wilderness provides essential mental restoration.' },
          { speaker: 'Examiner', text: 'How should communities balance tourism revenue against ecological fragility?' },
          { speaker: 'Student', text: 'Through regulated visitor caps, locally owned lodgings, and strict waste-management standards.' },
          { speaker: 'Examiner', text: 'A remarkably nuanced view. Would you return under different seasons?' },
          { speaker: 'Student', text: 'Without hesitation — witnessing those meadows carpeted in spring wildflowers is high on my list.' },
        ],
        paragraph:
          'Reflecting on an autumn expedition to a remote alpine valley in northern Pakistan, the student captured its meditative contrast of glacial peaks and amber foliage, especially recalling dawn mornings free of digital noise. Turning to broader policy, he argued that wilderness fulfills a vital restorative role for urban dwellers while advocating visitor caps and local stewardship to protect fragile mountain ecosystems.',
      },
    },
  },
};
