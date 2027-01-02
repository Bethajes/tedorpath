/**
 * Beginner (A1) and elementary (A2) lessons. Original material.
 *
 * words:    word = meaning = example
 * practise: one exercise a line, always with the right answer first
 *   question | right | wrong | wrong | why       multiple choice
 *   ? sentence with ___ | answer / other answer | why
 *   > A sentence to rebuild from its words.
 *   " A sentence to type after hearing it.
 */
export const A = [
  {
    slug: 'hello-and-be', level: 'A1', title: 'Hello! Who are you?', grammar: 'am, is, are',
    goal: 'Introduce yourself and say how you feel.',
    video: ['Rstjd4ipXvc', "Introduction to the verb 'to be'", 'EasyTeaching'],
    explain: [
      ['Use "be" to say who, what and how', 'The verb "be" has three forms in the present. Choose the form from the person.', ['I am Hana. / I’m Hana.', 'You are late. / You’re late.', 'She is a nurse. / She’s a nurse.', 'We are students. / We’re students.']],
      ['Make it negative with "not"', 'Put "not" after the verb. In speech we join the words.', ['I’m not tired.', 'He isn’t at home.', 'They aren’t ready.']],
      ['Ask a question by changing the order', 'Put "am", "is" or "are" before the person.', ['Are you from Adama?', 'Is he your brother?', 'Where are they?']],
    ],
    mistake: ['She nurse.', 'She is a nurse.'],
    words: `name = what people call you = My name is Dawit.
friend = a person you like and know well = Sara is my best friend.
tired = needing rest or sleep = I am tired after work.
hungry = wanting food = Are you hungry?
married = having a husband or wife = My sister is married.
neighbour = a person who lives near you = Our neighbour is a teacher.
late = after the right time = The bus is late.
ready = prepared = We are ready to go.`,
    practise: `My parents ___ from Gondar. | are | is | am | be | "My parents" means two people, so use "are".
I ___ seventeen years old. | am | have | is | are | English uses "be" for age, not "have".
___ your teacher kind? | Is | Are | Am | Do | "Your teacher" is one person.
Choose the correct sentence. | They aren’t at school today. | They not at school today. | They isn’t at school today. | They no are at school today. | "They" takes "are", and "not" comes after it.
"How are you?" "___" | I’m fine, thanks. | I’m Dawit. | I’m from Jimma. | I’m sixteen. | "How are you?" asks how you feel.
? She ___ not hungry. | is | One woman: "is".
? You and I ___ friends. | are | "You and I" means "we".
? Where ___ you from? | are | Questions put the verb before "you".
> My name is Hana and I am a student.
> Is your brother at home?
" We are ready to go.
" She isn’t my sister.`,
    speak: 'Introduce yourself in 30 seconds: your name, your age, where you are from and how you feel today.',
    write: ['Write 4 or 5 sentences about yourself and one friend. Use am, is and are.', 'My name is Meron. I am eighteen years old and I am from Hawassa. My best friend is Liya. She is funny and kind. We are students at the same school.'],
  },
  {
    slug: 'things-around-you', level: 'A1', title: 'Things around you', grammar: 'a, an, the, this, that and plurals',
    goal: 'Name and point to things near you and far from you.',
    video: ['KBUpLhPYV20', 'English Grammar A1: Articles', 'The Revision Station'],
    explain: [
      ['a or an?', 'Use "a" before a consonant sound and "an" before a vowel sound. Listen to the sound, not the letter.', ['a book, a house, a university', 'an egg, an orange, an hour']],
      ['the', 'Use "the" when both people know which one.', ['I have a dog. The dog is black.', 'Close the door, please.']],
      ['this, that, these, those', 'Near you: this (one), these (more than one). Far from you: that (one), those (more than one).', ['This is my phone.', 'Those are her keys.']],
      ['More than one', 'Most words add -s or -es. Some change completely.', ['book → books, bus → buses, baby → babies', 'child → children, man → men, foot → feet']],
    ],
    mistake: ['I am student.', 'I am a student.'],
    words: `key = a metal thing that opens a lock = Where are my keys?
umbrella = a thing that keeps rain off you = Take an umbrella.
wallet = a small case for money = My wallet is in my bag.
chair = a seat for one person = This chair is broken.
window = glass in a wall = Open the window, please.
notebook = a book with empty pages = I write new words in my notebook.
children = more than one child = The children are outside.
heavy = weighing a lot = That box is heavy.`,
    practise: `She is ___ engineer. | an | a | the | – | "Engineer" begins with a vowel sound.
I have ___ uniform for school. | a | an | – | these | "Uniform" begins with a "y" sound.
Look at ___ birds in that tree! | those | this | that | these | More than one, and far away.
There are two ___ in the garden. | children | childs | childrens | child | "Child" has an irregular plural.
I bought a shirt and a hat. ___ hat is red. | The | A | An | These | The second time, we know which hat.
Which word takes "an"? | hour | house | horse | hand | The "h" in "hour" is silent.
? This is ___ orange. | an | "Orange" begins with a vowel sound.
? One foot, two ___. | feet | Irregular plural.
? ___ are my shoes, here on my feet. | These | Near you, and more than one.
> That is an old umbrella.
> The keys are on the table.
" Those boxes are heavy.
" Is this your notebook?`,
    speak: 'Look around you. Name six things you can see. Say which are near you and which are far away.',
    write: ['Write 5 sentences about things in your room. Use a, an, the, this and those.', 'This is my desk. There is a lamp and an old clock on it. The clock is broken. Those books are my brother’s. The blue one is an English dictionary.'],
  },
  {
    slug: 'every-day', level: 'A1', title: 'Every day', grammar: 'Present simple',
    goal: 'Talk about your routine and ask about other people’s.',
    video: ['X6LuWwb9whM', 'How to use present tenses', 'BBC Learning English'],
    explain: [
      ['Habits and facts', 'Use the present simple for things that happen again and again, and for facts.', ['I drink coffee every morning.', 'Water boils at 100°C.']],
      ['he, she, it: add -s', 'With one other person or thing, the verb ends in -s or -es.', ['She works in a bank.', 'He watches football.', 'Liya studies at night.']],
      ['do and does', 'Use "don’t" and "doesn’t" for negatives, and "do" and "does" for questions. The main verb then has no -s.', ['I don’t eat meat on Fridays.', 'He doesn’t live here.', 'Does she speak English?']],
      ['How often?', 'Put always, usually, often, sometimes and never before the main verb, but after "be".', ['I usually walk to school.', 'She is never late.']],
    ],
    mistake: ['Does she works here?', 'Does she work here?'],
    words: `wake up = stop sleeping = I wake up at six.
breakfast = the first meal of the day = We eat breakfast together.
usually = most of the time = She usually takes the bus.
never = at no time = He never drinks coffee.
homework = school work you do at home = I do my homework after dinner.
early = before the usual time = My father gets up early.
weekend = Saturday and Sunday = What do you do at the weekend?
cook = make food = My brother cooks on Sundays.`,
    practise: `My sister ___ in a hospital. | works | work | working | is work | One other person: add -s.
___ your friends play football? | Do | Does | Are | Is | "Your friends" means "they".
He ___ like tea. | doesn’t | don’t | isn’t | not | "He" takes "doesn’t".
Choose the correct sentence. | She is always early. | She always is early. | Always she is early. | She is early always. | After "be", before other verbs.
What time ___ the lesson start? | does | do | is | has | "The lesson" is one thing.
Almaz ___ her hair every night. | washes | washs | wash | washing | Verbs ending in -sh add -es.
? Liya ___ (study) every evening. | studies | Consonant + y becomes -ies.
? We ___ (not / live) in the city centre. | don’t live / do not live | "We" takes "don’t".
? The shop ___ (open) at nine. | opens | One thing: add -s.
> I usually wake up at six o’clock.
> Does your mother speak English?
" He never eats breakfast.
" What do you do at the weekend?`,
    speak: 'Describe a normal day from morning to night. Say what you always, sometimes and never do.',
    write: ['Write 6 sentences about the daily routine of someone in your family.', 'My mother gets up at half past five. She makes breakfast and then she walks to work. She works in a school. She usually comes home at four. In the evening she watches the news. She never goes to bed late.'],
  },
  {
    slug: 'my-town', level: 'A1', title: 'My town', grammar: 'There is, there are and places',
    goal: 'Describe a place and ask for directions.',
    video: ['Pf3I7tNIFy8', 'There Is & There Are: a / some / any', 'Mark Kulek'],
    explain: [
      ['There is, there are', 'Use them to say that something exists. "There is" for one, "there are" for more.', ['There is a bank on this street.', 'There are two schools near my house.']],
      ['No and any', 'Use "any" in questions and negatives with plural words.', ['Is there a pharmacy near here?', 'There aren’t any buses at night.']],
      ['Where is it?', 'in, on, under, next to, between, opposite, behind, in front of.', ['The café is next to the bank.', 'The park is between the church and the market.']],
      ['Giving directions', 'Use the verb alone to tell someone the way.', ['Go straight on.', 'Turn left at the traffic lights.', 'It’s on your right.']],
    ],
    mistake: ['There is many shops.', 'There are many shops.'],
    words: `market = a place with many people selling things = The market is busy on Saturdays.
bridge = a road over a river = Cross the bridge and turn right.
corner = the place where two streets meet = The shop is on the corner.
opposite = across the street from = The bank is opposite the hotel.
between = with one thing on each side = I sit between my friends.
crowded = full of people = The bus station is crowded.
quiet = with little noise = My street is quiet at night.
straight = not turning = Go straight for two minutes.`,
    practise: `There ___ three hotels in this town. | are | is | be | have | Three hotels: plural.
___ there a hospital near here? | Is | Are | Do | Has | One hospital: "Is there…?"
There aren’t ___ trees in this street. | any | some | a | no | Negatives use "any".
The bank is ___ the café and the post office. | between | under | in | behind of | One thing on each side.
"Excuse me, where is the station?" "___" | Go straight on and turn left. | Yes, there is a station. | It is a big station. | I go to the station. | The question asks for the way.
The cat is ___ the table, on the floor. | under | on | in | between | It is on the floor, below the table.
? There ___ a new library in my town. | is / ’s | One library.
? Turn ___ at the corner: not right, the other way. | left | The opposite of right.
? ___ there any shops here? | Are | "Shops" is plural.
> There is a small park opposite my school.
> Turn right at the traffic lights.
" There aren’t any buses at night.
" The pharmacy is next to the bank.`,
    speak: 'Tell a visitor how to get from the nearest bus stop to your home. Name two places they will pass.',
    write: ['Describe your town or neighbourhood in 6 sentences.', 'I live in Bahir Dar. There is a big lake and there are many palm trees. My house is near the market. There is a small café opposite it. There aren’t any tall buildings in my street. It is quiet at night.'],
  },
  {
    slug: 'what-can-you-do', level: 'A1', title: 'What can you do?', grammar: 'can, can’t and polite requests',
    goal: 'Talk about skills and ask for things politely.',
    video: ['tbru3bW2kVE', "Using 'can', 'could', 'be able to' and 'manage to'", 'BBC Learning English'],
    explain: [
      ['Ability', '"Can" is the same for everyone. The next verb never has "to" or -s.', ['I can swim.', 'She can speak three languages.', 'He can’t drive.']],
      ['Questions', 'Put "can" first.', ['Can you play the guitar?', 'What can he cook?']],
      ['Asking politely', 'Use "can" to ask a friend, and "could" to be more polite.', ['Can I use your pen?', 'Could you help me, please?']],
      ['In the past', 'Use "could" for abilities you had before.', ['I could ride a bike when I was five.']],
    ],
    mistake: ['She can to sing.', 'She can sing.'],
    words: `swim = move through water = Can you swim?
drive = control a car = My aunt can drive a bus.
language = the words people of a place use = How many languages can you speak?
borrow = take and give back later = Can I borrow your pen?
repair = make something work again = He can repair phones.
carry = hold and take somewhere = I can’t carry this bag.
fast = quickly = She can run very fast.
instrument = a thing for making music = The krar is an instrument.`,
    practise: `My grandfather ___ speak Italian. | can | cans | can to | is can | "Can" never changes.
___ you repeat that, please? | Could | Are | Do you can | Have | "Could you…?" is a polite request.
I ___ hear you. It’s too noisy. | can’t | don’t can | not can | am not | The negative of "can" is "can’t".
When I was four, I ___ read. | couldn’t | can’t | don’t | am not | Past ability uses "could".
"Can I sit here?" "___" | Sure, go ahead. | Yes, I sit. | I can sit. | No, I’m not. | You are giving permission.
Choose the correct sentence. | He can play chess very well. | He can plays chess very well. | He can to play chess very well. | He cans play chess very well. | "Can" + verb with no ending.
? She can ___ (run) ten kilometres. | run | No -s after "can".
? ___ I borrow your dictionary, please? | Can / Could / May | Asking permission.
? Birds can fly, but dogs ___. | can’t / cannot | Short negative answer.
> Could you open the window, please?
> My brother can repair old phones.
" I can’t carry this bag.
" How many languages can you speak?`,
    speak: 'Say five things you can do and three things you can’t do yet but want to learn.',
    write: ['Write a short message asking a friend for help with something. Be polite.', 'Hi Samuel, could you help me on Saturday? My phone is broken and I can’t repair it. You can come at ten o’clock if you are free. Thank you!'],
  },
  {
    slug: 'food-and-shopping', level: 'A1', title: 'Food and shopping', grammar: 'some, any and have got',
    goal: 'Order food and buy things in a shop.',
    video: ['AwJi2omYp_w', 'How to Use A / AN / SOME / ANY', 'Sparkle English'],
    explain: [
      ['Things we count and things we don’t', 'We can count eggs: one egg, two eggs. We can’t count rice, water or money.', ['an apple, three apples', 'some rice, some water']],
      ['some and any', 'Use "some" in positive sentences and offers. Use "any" in questions and negatives.', ['I need some bread.', 'Do you have any milk?', 'There isn’t any sugar.']],
      ['have got', '"I’ve got" means "I have". "He’s got" means "he has".', ['I’ve got two sisters.', 'Has she got any money?']],
      ['In a shop or café', 'These phrases are always polite.', ['I’d like a coffee, please.', 'How much is this?', 'Can I have the bill, please?']],
    ],
    mistake: ['I have a money.', 'I have some money.'],
    words: `bread = food made from flour and baked = We need some bread.
cheap = not costing much = Tomatoes are cheap this month.
expensive = costing a lot = This phone is expensive.
price = how much something costs = What is the price?
bill = a paper showing what you must pay = Can I have the bill, please?
spicy = with a hot, strong taste = Doro wat is spicy.
change = money you get back = Here is your change.
kilo = one thousand grams = A kilo of onions, please.`,
    practise: `We haven’t got ___ eggs. | any | some | a | an | Negatives use "any".
I’d like ___ water, please. | some | a | any | two | We don’t count water.
How ___ is this shirt? | much | many | price | cost | We ask for a price with "how much".
Which one can you count? | tomato | rice | sugar | oil | One tomato, two tomatoes.
She ___ got a new bag. | has | have | is | does | "She has got" or "she’s got".
In a café you say: | I’d like a tea, please. | Give me tea. | I want tea now. | You bring tea. | "I’d like" is polite.
? Would you like ___ coffee? | some / a | Offers use "some"; "a coffee" means a cup.
? There isn’t ___ sugar in my tea. | any | Negative.
? This phone is not cheap. It is very ___. | expensive | The opposite of cheap.
> Can I have the bill, please?
> Do you have any fresh bread?
" How much is this?
" I’ve got some change in my wallet.`,
    speak: 'You are in a café. Order a drink and something to eat, ask the price, and ask for the bill.',
    write: ['Write a conversation of 6 lines between a shopkeeper and a customer.', 'A: Good morning. Can I help you?\nB: Yes, please. Have you got any oranges?\nA: Yes, they’re very fresh today.\nB: I’d like a kilo, please. How much is that?\nA: Ninety birr.\nB: Here you are. Thank you.'],
  },

  {
    slug: 'yesterday', level: 'A2', title: 'Yesterday', grammar: 'Past simple',
    goal: 'Tell someone about your day, your weekend or a trip.',
    video: ['PgsG98vByiw', 'The past simple tense', 'BBC Learning English'],
    explain: [
      ['Finished actions', 'Use the past simple for something that is finished, often with a time word.', ['I visited my uncle last week.', 'We arrived at six.']],
      ['Regular and irregular', 'Most verbs add -ed. Many common verbs change.', ['play → played, stop → stopped, study → studied', 'go → went, eat → ate, buy → bought, see → saw']],
      ['did and didn’t', 'Use "didn’t" and "did" with the verb in its first form.', ['She didn’t call me.', 'Did you see the match?']],
      ['was and were', '"Be" does not use "did".', ['I was at home.', 'Were they angry?']],
    ],
    mistake: ['I didn’t went.', 'I didn’t go.'],
    words: `arrive = reach a place = We arrived at midnight.
forget = not remember = I forgot my ticket.
journey = going from one place to another = The journey took six hours.
ago = before now = She left two days ago.
suddenly = quickly and without warning = Suddenly, the lights went out.
miss = be too late for = We missed the bus.
spend = use time or money = I spent a week in Harar.
borrow = take and return later = He borrowed my book last month.`,
    practise: `We ___ to Lalibela last year. | went | go | gone | were go | The past of "go" is "went".
I ___ see you at the party. | didn’t | wasn’t | don’t | not | Past negative with a main verb.
Where ___ you yesterday? | were | was | did | are | "You" takes "were".
Did she ___ the exam? | pass | passed | passes | passing | After "did", use the first form.
They ___ the bus, so they walked. | missed | miss | were miss | have miss | A finished past action.
Three years ___ I lived in Dire Dawa. | ago | before | last | past | "Ago" counts back from now.
? I ___ (buy) this phone in May. | bought | Irregular verb.
? He ___ (stop) the car and got out. | stopped | One short vowel: double the p.
? What time ___ you arrive? | did | Past question.
> She left the house two hours ago.
> Did you have a good journey?
" We spent a week in Harar.
" I forgot my ticket and missed the bus.`,
    speak: 'Tell the story of your last holiday or a special day. Say where you went, who was there and what happened.',
    write: ['Write 80 to 100 words about a day you will never forget.', 'Last January I went to Gondar with my family. We travelled by bus and the journey took a whole day. I was tired, but I was very excited. On the second day we visited the castles and took a lot of photos. Suddenly it started to rain, so we ran into a small café. The owner gave us free coffee and told us stories about the city. We didn’t see everything, but I loved it. I want to go back one day.'],
  },
  {
    slug: 'right-now', level: 'A2', title: 'Right now', grammar: 'Present continuous or present simple?',
    goal: 'Describe what is happening and what is different from usual.',
    video: ['xFsYrTIndhI', 'Present Simple and Present Continuous', 'BBC Learning English'],
    explain: [
      ['Happening now', 'Use am, is or are + verb-ing for an action in progress.', ['I’m reading a message.', 'They’re waiting outside.']],
      ['Now or usually?', 'The simple form is for habits; the continuous is for now or for a short time.', ['She works in a bank. (her job)', 'She’s working from home this week. (temporary)']],
      ['Verbs of thinking and feeling', 'know, like, want, need, believe and understand are not normally continuous.', ['I need some help.', 'I don’t understand this word.']],
      ['Spelling', 'Drop a final -e, and double the last letter after one short vowel.', ['make → making', 'run → running, sit → sitting']],
    ],
    mistake: ['I am knowing him.', 'I know him.'],
    words: `at the moment = now = He’s busy at the moment.
wear = have clothes on = She’s wearing a white dress.
wait = stay until something happens = We’re waiting for the doctor.
weather = sun, rain, wind and so on = The weather is changing.
noise = a loud sound = What is that noise?
laugh = make the sound of finding something funny = Why are you laughing?
temporary = only for a short time = It’s a temporary job.
improve = get better = Your English is improving.`,
    practise: `Be quiet, please. The baby ___. | is sleeping | sleeps | sleep | sleeping | It is happening now.
I usually ___ tea, but today I’m having juice. | drink | am drinking | drinks | drinking | "Usually" shows a habit.
I ___ what you mean. | understand | am understanding | understanding | understands | "Understand" is not normally continuous.
Why ___ you laughing? | are | do | is | does | Present continuous question.
Abel ___ with his cousin until he finds a flat. | is staying | stays | stay | staying | A temporary situation.
Choose the correct spelling. | sitting | siting | sitteing | siteing | One short vowel: double the t.
? Look! It ___ (rain). | is raining / ’s raining | Happening now.
? Water ___ (boil) at 100°C. | boils | A fact.
? She ___ (not / work) today. It’s her day off. | isn’t working / is not working / ’s not working | Today, not usually.
> We are waiting for the next bus.
> He isn’t wearing his glasses today.
" Your English is improving.
" What are you doing at the moment?`,
    speak: 'Look out of a window or at a photo. Describe what people are doing, what they are wearing and how the weather is.',
    write: ['Write a message to a friend describing where you are and what is happening around you.', 'Hi! I’m sitting in a café near the stadium. It’s raining, so a lot of people are coming in. A man next to me is talking very loudly on his phone. I’m waiting for Eden, but she’s late as usual. What are you doing? I normally go home at five, but today I’m staying until seven. Come and join us!'],
  },
  {
    slug: 'bigger-better-best', level: 'A2', title: 'Bigger, better, best', grammar: 'Comparatives and superlatives',
    goal: 'Compare people, places and things.',
    video: ['FAhpT7BH7GE', 'Comparatives and superlatives', 'BBC Learning English'],
    explain: [
      ['Two things', 'Short words add -er. Longer words use "more". Then use "than".', ['Hawassa is warmer than Debre Berhan.', 'This book is more interesting than that one.']],
      ['Three or more', 'Use "the" with -est or "most".', ['Ras Dashen is the highest mountain in Ethiopia.', 'It’s the most expensive hotel in town.']],
      ['Words that change', 'good → better → the best; bad → worse → the worst; far → further → the furthest.', ['Your idea is better than mine.']],
      ['The same or not the same', 'Use as … as.', ['She is as tall as her mother.', 'The bus isn’t as fast as the train.']],
    ],
    mistake: ['more bigger', 'bigger'],
    words: `height = how tall something is = What is the height of this building?
deep = going a long way down = The lake is very deep.
popular = liked by many people = Football is the most popular sport.
useful = helping you do something = This is the most useful app I have.
comfortable = pleasant to sit, sleep or wear = These shoes are more comfortable.
dangerous = able to hurt you = Driving is more dangerous at night.
similar = almost the same = The two sisters are similar.
worse = more bad = The traffic is worse today.`,
    practise: `My phone is ___ than yours. | cheaper | more cheap | cheapest | the cheaper | Short word: -er.
This is the ___ film I have ever seen. | worst | worse | baddest | most bad | "Bad" has special forms.
English is ___ than I thought. | easier | more easy | easyer | easiest | -y becomes -ier.
She isn’t as ___ as her sister. | tall | taller | tallest | more tall | as + normal form + as.
Which is the ___ city in the country? | largest | larger | most large | large | One from a whole group.
A lion is ___ than a cat. | more dangerous | dangerouser | most dangerous | as dangerous | A long word uses "more".
? Today is ___ (hot) than yesterday. | hotter | Double the t.
? He is the ___ (good) player in the team. | best | good, better, best.
? Your bag is as heavy ___ mine. | as | as … as.
> This chair is more comfortable than that one.
> What is the most popular sport here?
" The traffic is worse today.
" She is as tall as her mother.`,
    speak: 'Compare two cities or two phones you know. Which is better, cheaper, more useful? Say which you would choose and why.',
    write: ['Compare your town with another place in about 80 words.', 'I live in Adama and my cousin lives in Addis Ababa. Addis is much bigger and more crowded than Adama. It has the best universities and more jobs, but the rent is higher and the traffic is worse. Adama is warmer and quieter. It isn’t as modern as the capital, but the people are friendlier. For me, Adama is a better place to live, and Addis is a more exciting place to visit.'],
  },
  {
    slug: 'plans-and-dreams', level: 'A2', title: 'Plans and dreams', grammar: 'going to, will and present continuous for the future',
    goal: 'Talk about plans, promises and what you think will happen.',
    video: ['elPHkXNxi2g', 'How to talk about the future', 'BBC Learning English'],
    explain: [
      ['going to: a plan you already have', 'Use am, is or are + going to + verb.', ['I’m going to study medicine.', 'Look at those clouds. It’s going to rain.']],
      ['will: deciding now, promising, predicting', 'Use "will" when you decide as you speak, and for opinions about the future.', ['I’ll help you with that.', 'I think she’ll win.']],
      ['Arrangements', 'Use the present continuous when a time or place is fixed.', ['I’m meeting Sara at six.', 'We’re flying on Monday.']],
      ['Negative', '"Won’t" means "will not".', ['I won’t tell anyone.']],
    ],
    mistake: ['I will going to travel.', 'I am going to travel.'],
    words: `plan = something you have decided to do = What are your plans for the summer?
promise = say you will certainly do something = I promise I’ll call.
probably = likely to be true = It will probably rain.
career = the work you do over your life = She wants a career in law.
apply = ask for a job or place = I’m going to apply for a scholarship.
abroad = in another country = He’s going to study abroad.
tomorrow = the day after today = We’re leaving tomorrow.
hope = want something to happen = I hope you’ll come.`,
    practise: `"The phone is ringing." "I ___ it." | ’ll answer | am going to answer | answer | answering | You decide at this moment.
Look at that car! It ___ crash! | is going to | will to | goes to | is | You can see it about to happen.
We ___ the dentist at ten tomorrow. It’s booked. | are seeing | see to | will seeing | saw | A fixed arrangement.
I promise I ___ late. | won’t be | am not | don’t be | not will be | A promise uses "will" or "won’t".
She is going to ___ engineering. | study | studies | studying | studied | going to + first form.
I think people ___ live on Mars one day. | will | are | going to | do | An opinion about the future.
? He ___ going to apply for the job. | is / ’s | One person.
? Don’t worry, I ___ tell anyone. | won’t / will not | A promise not to do it.
? What are you going ___ do next year? | to | going to + verb.
> I am going to apply for a scholarship.
> We are meeting our teacher at nine.
" It will probably rain tomorrow.
" He’s going to study abroad.`,
    speak: 'Talk about your plans for next year and your dream for ten years from now.',
    write: ['Write about 90 words about your plans after you finish school or your current job.', 'When I finish Grade 12, I’m going to study computer science. I have already chosen two universities, and I’m meeting an adviser next Tuesday. I’m going to apply for a scholarship too, because the fees are high. It won’t be easy, but I will work hard. In five years I hope I’ll have a good job in a technology company. One day I’ll start my own business. I think it will create work for young people in my town.'],
  },
  {
    slug: 'how-much-how-many', level: 'A2', title: 'How much? How many?', grammar: 'much, many, a few, a little, too, enough',
    goal: 'Talk about quantities, health and habits.',
    video: ['XxGzMZZ_Hjc', 'Quantifiers: much, many, little/few, a lot of, some, every, any', 'Lingportal'],
    explain: [
      ['many and much', 'Use "many" with things you can count and "much" with things you can’t. "A lot of" works with both.', ['How many hours do you sleep?', 'How much water do you drink?', 'She has a lot of friends.']],
      ['a few and a little', '"A few" means some (countable). "A little" means some (uncountable).', ['I have a few questions.', 'Add a little salt.']],
      ['too much, too many', 'These mean more than is good.', ['There are too many cars.', 'I ate too much sugar.']],
      ['enough', 'Put it before a noun and after an adjective.', ['We have enough time.', 'You aren’t old enough to drive.']],
    ],
    mistake: ['too much people', 'too many people'],
    words: `healthy = good for your body = Fruit is healthy.
exercise = moving your body to stay strong = I need more exercise.
salt = white grains that add taste = Don’t use too much salt.
advice = an opinion about what someone should do = He gave me some good advice.
information = facts about something = I need some information.
enough = as much as you need = Is there enough food?
slice = a thin flat piece = Two slices of bread, please.
several = more than two but not many = I’ve read it several times.`,
    practise: `How ___ sugar do you take? | much | many | few | lot | We don’t count sugar.
There are too ___ people on this bus. | many | much | lot | enough | People can be counted.
I have ___ minutes before class. | a few | a little | much | any | Minutes can be counted.
He gave me ___ good advice. | some | an | many | a few | "Advice" is uncountable.
This bag isn’t big ___. | enough | too | much | very | After an adjective.
She speaks ___ French. | a little | a few | many | several | A language is uncountable here.
? How ___ brothers do you have? | many | Brothers can be counted.
? You drink too ___ coffee. | much | Coffee is uncountable here.
? We don’t have ___ money to buy it. We need more. | enough | The amount we need.
> There isn’t enough time to finish.
> How many hours do you sleep?
" I have a few questions.
" Don’t use too much salt.`,
    speak: 'Describe what you eat and drink in a normal day. What do you have too much of? What don’t you have enough of?',
    write: ['Give a friend advice about a healthier life in about 80 words.', 'I think you drink too much coffee and you don’t get enough sleep. How many hours do you sleep? Five isn’t enough! Try to go to bed a little earlier. You should also eat more vegetables and a few pieces of fruit every day. Don’t put too much salt in your food. You don’t need a lot of money to be healthy. A short walk every evening is free, and it makes a big difference.'],
  },
  {
    slug: 'rules-and-advice', level: 'A2', title: 'Rules and advice', grammar: 'must, have to, should',
    goal: 'Explain rules and give good advice.',
    video: ['HUXXgVElADg', "'Have to' and 'must'", 'BBC Learning English'],
    explain: [
      ['It’s necessary', '"Must" and "have to" both mean it is necessary. "Have to" is common for rules from other people.', ['You must see a doctor.', 'We have to wear a uniform.']],
      ['mustn’t is not don’t have to', '"Mustn’t" means it is not allowed. "Don’t have to" means you can choose.', ['You mustn’t smoke here. (not allowed)', 'You don’t have to come. (it’s your choice)']],
      ['Advice', 'Use "should" for a good idea and "shouldn’t" for a bad one.', ['You should rest.', 'You shouldn’t drive when you’re tired.']],
      ['Past', 'The past of both is "had to".', ['I had to work on Sunday.']],
    ],
    mistake: ['You should to rest.', 'You should rest.'],
    words: `rule = something that says what you can or can’t do = It’s a school rule.
allowed = when you can do it = Phones aren’t allowed here.
fine = money you pay for breaking a rule = He got a fine for parking there.
uniform = special clothes for school or work = We have to wear a uniform.
headache = a pain in your head = I have a terrible headache.
rest = stop and relax = You should rest today.
seat belt = a strap that keeps you safe in a car = You must wear a seat belt.
careful = trying not to have an accident = Be careful on the stairs.`,
    practise: `You ___ wear a seat belt. It’s the law. | must | should to | mustn’t | don’t have to | A law makes it necessary.
It’s Sunday. I ___ get up early. | don’t have to | mustn’t | must | have to | It isn’t necessary.
You ___ touch that wire. It’s dangerous! | mustn’t | don’t have to | should | have to | Not allowed.
She has a fever. She ___ see a doctor. | should | should to | shoulds | shouldn’t | Good advice.
Yesterday I ___ walk home because there was no bus. | had to | must | have to | should | The past of "must" is "had to".
___ we have to bring our books? | Do | Are | Must | Should | "Have to" makes questions with "do".
? You ___ eat so much sugar. It’s bad for you. | shouldn’t / should not | Advice against something.
? He ___ to work on Saturdays. | has | "He" takes "has to".
? You don’t have ___ pay. It’s free. | to | have to.
> We have to wear a uniform at school.
> You should drink more water.
" Phones aren’t allowed in the exam.
" You don’t have to come.`,
    speak: 'Explain the rules of your school, workplace or favourite sport to someone who is new.',
    write: ['A friend has an exam next week and is very nervous. Write advice in about 80 words.', 'Don’t worry! You still have a week. You should make a plan today and study a little every day. You don’t have to read every page again, but you must practise old questions. You shouldn’t study all night, because you have to sleep well to remember things. On the day, you have to be there early, and you mustn’t take your phone into the room. Eat a good breakfast and read every question twice. I’m sure you’ll pass.'],
  },
]
