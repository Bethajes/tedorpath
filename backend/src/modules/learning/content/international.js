/**
 * Original practice material in the style of international exams. Nothing here
 * is taken from a real paper, and no result is an official score.
 * `questions` uses the one-line format described in lessons-a.js.
 */
const choose = (sentence, right, wrong, why) => `Which choice completes the text so that it follows the rules of standard English? “${sentence}” | ${right} | ${wrong.join(' | ')} | ${why}`

export const satReading = [
  { passage: ['', 'For decades, biologists assumed that the forest elephants of one reserve wandered at random. By tracking twelve animals with radio collars, Lidya Bekele’s team found instead that each herd returned to the same salt springs within a few days of the same date every year.'], questions: 'Which choice best states the main idea of the text? | Tracking showed that the elephants’ movements follow a regular yearly pattern. | Radio collars are the best way to study large animals. | Elephants need salt more than other animals do. | The herds were smaller than biologists had assumed. | The text contrasts an old belief (random) with the finding (regular returns).' },
  { passage: ['', 'The novelist’s early reviews were ______: critics praised her dialogue but complained that her plots went nowhere.'], questions: 'Which choice completes the text with the most logical and precise word? | mixed | glowing | hostile | brief | Praise and complaint together make the reviews mixed.' },
  { passage: ['', 'Although the bridge looks delicate, its thin cables are remarkably ______, able to carry loads many times the weight of the deck.'], questions: 'Which choice completes the text with the most logical and precise word? | robust | ornate | flexible | costly | “Although” sets up a contrast with “delicate”.' },
  { passage: ['', 'The mayor did not reject the proposal outright. Her response was more ______: she asked for a second cost estimate and delayed the vote until spring.'], questions: 'Which choice completes the text with the most logical and precise word? | cautious | enthusiastic | furious | indifferent | Asking for more information and delaying are cautious acts.' },
  { passage: ['', 'Some economists argue that raising the price of water reduces waste. In a 2019 trial, a city doubled the price for one district and left it unchanged in another. After a year, household use had fallen by 3% in both districts.'], questions: 'What do the results most strongly suggest? | The price rise was probably not the cause of the fall in use. | Doubling the price cut use by half. | Households do not know how much water they use. | Water was wasted more in the second district. | Use fell equally where the price did not change, so something else explains it.' },
  { passage: ['', 'A researcher claims that bees can recognise human faces. In her experiment, bees were given sugar water near a photo of one person and plain water near photos of others.'], questions: 'Which finding, if true, would most directly support the claim? | When the food was removed, the bees still flew to the first person’s photo. | The bees preferred sugar water to plain water. | The bees flew faster in the afternoon. | Bees from another hive ignored all the photos. | It shows the bees learned the face itself, not just where the sugar was.' },
  { passage: ['', 'The following text is from a short story. “Marta folded the letter along its old creases, though she no longer needed to read it. She knew where each word sat on the page, the way one knows the furniture of a dark room.”'], questions: `What does the comparison in the last sentence suggest? | Marta has read the letter many times. | Marta cannot see well. | The letter is difficult to read. | Marta is afraid of the dark. | Knowing a dark room by heart comes from long familiarity.
As used in the text, what does “sat” most nearly mean? | was placed | rested | stayed quiet | was seated | It describes the position of the words on the page.` },
  { passage: ['', 'Text 1: Cities should plant more trees along busy roads, since leaves trap dust and cool the air.\n\nText 2: Dense rows of trees on narrow streets can hold polluted air close to the ground. The width of the street decides whether trees help or harm.'], questions: 'How would the author of Text 2 most likely respond to Text 1? | By saying that the advice ignores an important condition. | By agreeing that every road needs trees. | By denying that leaves trap dust. | By arguing that cities have too many parks. | Text 2 says that the result depends on the width of the street.' },
  { passage: ['', 'While studying the ruins, archaeologists found clay pots from a region 800 kilometres away. The pots were not luxury goods but ordinary cooking pots, worn from use. This suggests that ______'], questions: 'Which choice most logically completes the text? | people from the distant region had lived at the site. | the pots were bought as decoration. | local people did not know how to make pots. | the site was abandoned early. | Everyday worn pots point to residents who brought them, not to luxury trade.' },
  { passage: ['', 'A survey of 1,200 readers found that 64% finished a printed novel they had started, compared with 41% for e-books and 58% for audiobooks.'], questions: 'Which statement is best supported by the data? | Readers were more likely to finish audiobooks than e-books. | Most readers prefer printed novels. | E-books are longer than audiobooks. | Fewer than half of readers finished printed novels. | 58% is greater than 41%. The survey did not ask about preference or length.' },
  { passage: ['', 'The coral recovered faster than expected. ______ the number of fish species on the reef doubled in only four years.'], questions: 'Which choice completes the text with the most logical transition? | In fact, | However, | Instead, | Otherwise, | The second sentence strengthens the first.' },
  { passage: ['', 'Early maps of the river showed it flowing north. ______ every modern survey shows that it turns sharply east before reaching the lake.'], questions: 'Which choice completes the text with the most logical transition? | By contrast, | Similarly, | For example, | As a result, | Modern surveys disagree with the early maps.' },
  { passage: ['', 'The dye fades quickly in sunlight. ______ museums display the cloth in dim rooms.'], questions: 'Which choice completes the text with the most logical transition? | For this reason, | Nevertheless, | Meanwhile, | In other words, | The fading is the cause of the dim lighting.' },
  { passage: ['', 'Notes: • The krar is a string instrument from Ethiopia and Eritrea. • It usually has five or six strings. • The begena is a larger string instrument. • It usually has ten strings. • Both have been played for centuries.'], questions: 'A student wants to emphasise a difference between the two instruments. Which choice best uses the notes? | The krar usually has five or six strings, whereas the larger begena usually has ten. | Both the krar and the begena have been played for centuries. | The krar is a string instrument from Ethiopia and Eritrea. | String instruments such as the begena are popular. | Only this choice states a contrast.' },
  { passage: ['', 'Unlike most spiders, the species does not build a web. It waits beside a flower and seizes insects as they land. Its pale body, which slowly changes to match the petals, makes it almost impossible to see.'], questions: 'According to the text, how does the spider catch its food? | It hides near a flower and attacks insects that land there. | It builds a web between petals. | It follows insects back to their nests. | It uses a bright colour to attract insects. | The text says it waits beside a flower and seizes insects as they land.' },
  { passage: ['', ''], questions: [
    choose('The results of the experiment, which was repeated three times, ______ published in June.', 'were', ['was', 'has been', 'is'], 'The subject is “results”, which is plural.'),
    choose('The committee reviewed the ______ findings before the vote.', 'scientists’', ['scientists', 'scientist’s’', 'scientists’s'], 'More than one scientist: the apostrophe follows the s.'),
    choose('The lake is home to rare ______ many of them found nowhere else.', 'birds,', ['birds;', 'birds', 'birds. And'], 'What follows is not a full sentence, so a comma is needed.'),
    choose('The engineer had one ______ to make the pump cheap enough for any farmer.', 'goal:', ['goal;', 'goal, and', 'goal. And'], 'A colon introduces an explanation after a complete sentence.'),
    choose('Having finished the survey, ______', 'the team drew a new map.', ['a new map was drawn by the team.', 'a new map appeared.', 'there was a new map.'], 'The team finished the survey, so “the team” must come next.'),
    choose('The storm damaged the ______ it did not stop the festival.', 'stage, but', ['stage, it', 'stage but,', 'stage'], 'Two full sentences are joined with a comma and “but”.'),
    choose('Neither the director nor the actors ______ aware of the change.', 'were', ['was', 'is', 'has been'], 'With “neither … nor”, the verb agrees with the nearer subject, “actors”.'),
    choose('By the time the rescue team arrived, the climbers ______ a shelter.', 'had built', ['build', 'have built', 'will build'], 'The building happened before another past event.'),
    choose('The ______ is still widely read.', 'novel, which was first published in 1952,', ['novel, which was first published in 1952', 'novel which, was first published in 1952,', 'novel; which was first published in 1952;'], 'Extra information is separated with a pair of commas.'),
    choose('Each of the paintings ______ its own history.', 'has', ['have', 'are having', 'were having'], '“Each” is singular.'),
    choose('The new battery lasts longer, charges faster, and ______ less.', 'costs', ['costing', 'it costs', 'to cost'], 'Items in a list should have the same form.'),
  ].join('\n') },
]

export const ieltsListening = [
  { title: 'Part 1: a phone call about a language course', audio: [
    ['B', 'Good morning, Lakeside Language Centre. How can I help you?'],
    ['A', 'Hello. I’d like to join an evening English course, please.'],
    ['B', 'Of course. Could I take your name?'],
    ['A', 'Yes, it’s Selam Haddis. Haddis is spelled H, A, double D, I, S.'],
    ['B', 'Thank you. We have classes on Monday and Wednesday, or on Tuesday and Thursday.'],
    ['A', 'I work late on Mondays, so Tuesday and Thursday would be better.'],
    ['B', 'Fine. That class starts at half past six and finishes at eight.'],
    ['A', 'Great. And how much does it cost?'],
    ['B', 'It’s two thousand four hundred birr for the whole course. Oh, sorry, that was last year’s price. It’s now two thousand six hundred. There’s a ten percent discount for students.'],
    ['A', 'I’m not a student any more, I’m a nurse. What should I bring to the first lesson?'],
    ['B', 'We give you the textbook, but please bring a notebook and a photo for your card. The class is in room fourteen, on the second floor.'],
    ['A', 'Perfect. And when does it begin?'],
    ['B', 'The first lesson is on the ninth of March.'],
  ], questions: `? Family name: ___ | Haddis | She spelled it: H-A-D-D-I-S.
? Days: Tuesday and ___ | Thursday | She works late on Mondays.
? Starting time: ___ | 6.30 / 6:30 / half past six / 6:30 pm / 6.30 pm / 18:30 | Half past six.
? Price: ___ birr | 2600 / 2,600 / two thousand six hundred | The first price was corrected.
? Job: ___ | nurse / a nurse | She says she is a nurse, not a student.
? Bring a notebook and a ___ | photo / photograph / a photo | It is for her card.
? Room: ___ | 14 / fourteen | On the second floor.
? First lesson: ___ March | 9 / 9th / ninth | The ninth of March.` },
  { title: 'Part 2: a talk for new volunteers at a national park', audio: [
    ['B', 'Welcome, everyone, and thank you for giving your weekend to the park. Let me explain the plan.'],
    ['B', 'We’ll begin here at the visitor centre. In the past, volunteers started with the bird count, but the birds are most active before seven, and frankly nobody arrives on time. So this year we’re repairing the path first, while it’s still cool.'],
    ['B', 'At eleven we’ll stop for a rest. Please drink plenty of water. The café is closed for repairs, so lunch will be brought to us under the large tree by the lake.'],
    ['B', 'After lunch you can choose. If you enjoy talking to people, join Ruth, who will be showing school groups around. If you prefer quiet work, Daniel needs help with planting. We have four hundred young trees and only two days.'],
    ['B', 'One thing is very important. The monkeys look friendly, but never feed them. Last year a volunteer shared his lunch and was bitten. It isn’t only dangerous for you. Animals that learn to take food from people stop looking for their own.'],
    ['B', 'Finally, the bus leaves at five, not half past as it says in your letter. If you miss it, you’ll be walking!'],
  ], questions: `What will the volunteers do first this year? | Repair the path | Count birds | Plant trees | Guide visitors | The bird count used to come first.
Where will they have lunch? | Under a tree by the lake | In the café | At the visitor centre | On the bus | The café is closed.
Who should people join if they like quiet work? | Daniel | Ruth | The speaker | The school groups | Daniel is in charge of planting.
How many trees need to be planted? | 400 | 200 | 40 | 500 | “We have four hundred young trees.”
Why must volunteers not feed the monkeys? | It is dangerous and changes the animals’ behaviour | The food is too expensive | It is against the café’s rules | Visitors complain | He gives both reasons.
What time does the bus leave? | 5:00 | 5:30 | 11:00 | 7:00 | The letter has the wrong time.
What does the speaker suggest about last year’s volunteers? | They were often late | They were very quiet | They planted too few trees | They stayed for a week | “Nobody arrives on time.”` },
]

export const ieltsReading = [
  { passage: ['The return of the terraces', `A  On the steep hills of Konso in southern Ethiopia, farmers have built stone terraces for more than four hundred years. Seen from above, the walls follow the curves of the land like the lines on a fingerprint. Each wall holds back a narrow strip of soil that would otherwise be washed into the valley by the first heavy rain.

B  The principle is simple. Water running down a bare slope gathers speed, and fast water carries soil away. A terrace breaks the slope into steps. Water slows, sinks in and stays where roots can reach it. Studies in several highland areas have found that terraced fields can lose far less soil than untreated ones, although the amount varies with the steepness of the land and the quality of the building.

C  Building a terrace, however, is slow and heavy work, and keeping it is a task that never ends. A single broken section can send a stream of water through the gap and ruin several fields below. In Konso, maintenance has traditionally been organised by groups of neighbours who work on each other’s land in turn. When young people leave for the towns, these groups shrink, and the walls begin to fail.

D  In the 1970s and 1980s, large programmes tried to copy terraces across other parts of the highlands. The results were mixed. In some places farmers were paid in food to build walls that they had not asked for, on land they feared might be taken from them. Many of these terraces were abandoned or even pulled down within a few years. Where farmers took part in choosing the sites, the walls were far more likely to survive.

E  Newer projects have learned from this. Rather than measuring success by kilometres of wall, they ask whether the wall is still standing five years later. Some plant grass along the edges, which strengthens the stones and feeds animals. Others combine terraces with small ponds. The lesson of Konso, perhaps, is not that stone walls save soil, but that communities do.`], questions: `True, False or Not Given? Terraces in Konso are less than two hundred years old. | False | True | Not Given | Paragraph A says more than four hundred years.
True, False or Not Given? Terraces slow down water that runs down a hill. | True | False | Not Given | Paragraph B: “Water slows, sinks in”.
True, False or Not Given? Konso farmers earn more than farmers in other regions. | Not Given | True | False | The text does not mention income.
True, False or Not Given? All terraces reduce soil loss by the same amount. | False | True | Not Given | It varies with steepness and quality.
Which paragraph explains why terraces need continuous care? | C | A | B | D | “A task that never ends.”
Why did many terraces built in the 1970s and 1980s fail? | Farmers had not chosen them and worried about their land | The stones were of poor quality | There was too much rain | They were built by machines | See paragraph D.
What is the writer’s main point? | Community involvement matters more than the walls themselves | Terraces are too expensive to build | Modern farming has replaced terraces | Konso should attract more tourists | See the last sentence.
? Complete the summary with ONE word from the text. In Konso, maintenance is organised by groups of ___. | neighbours / neighbors | Paragraph C.
? Newer projects plant ___ along the edges of the walls. | grass | Paragraph E.
? Some newer projects combine terraces with small ___. | ponds | Paragraph E.` },
  { passage: ['Why we forget names', `Most people have had the experience of meeting someone, hearing a name, and losing it within seconds. It is tempting to blame a poor memory, but the explanation lies partly in the nature of names themselves.

Consider what psychologists call the Baker–baker paradox. In experiments, people were shown photographs of strangers. Some were told that the man in the picture was named Baker; others were told that he was a baker. Later, those who had learned the job remembered it more often than those who had learned the name, although the word was exactly the same. A job brings pictures with it: flour, early mornings, the smell of bread. The name Baker brings nothing. It is a label that could belong to anyone.

Attention is the second part of the story. At the moment of introduction we are busy. We are judging the other person’s expression, preparing our own sentence and wondering what impression we are making. The name is heard but hardly processed. What was never properly stored cannot later be found, so it is not quite accurate to say that we have forgotten it.

Several techniques follow from this. Repeating the name aloud in the first minute forces attention. Creating a link, however silly, gives the name something to hold on to: a Mrs Rivers might be imagined standing knee-deep in water. Testing yourself is more effective than simple repetition, and it works best with gaps. Recalling a name after a minute, then ten, then an hour strengthens it more than saying it twenty times at once.

Age brings its own difficulties. Older adults often report that names are the first thing to go, and studies confirm that retrieving proper names becomes harder. Yet the information is usually not lost. It appears later, when one is no longer trying, which suggests that the path to the memory is blocked rather than the memory itself destroyed.`], questions: `What does the Baker–baker experiment show? | Words with meaningful associations are easier to remember | People prefer jobs to names | Photographs improve memory | Bakers are easy to recognise | A job brings images with it; a name does not.
According to the text, why do we often fail to store a name? | Our attention is elsewhere when we hear it | Names are too long | We do not want to know it | We hear it too many times | See paragraph 3.
The example of Mrs Rivers shows how to: | connect a name to an image | repeat a name | test yourself | apologise for forgetting | It gives the name something to hold on to.
Which practice is most effective? | Recalling the name after growing gaps of time | Repeating it twenty times at once | Writing it down once | Reading it silently | See paragraph 4.
What does the writer suggest about older adults? | They often still have the information but cannot reach it | They forget names for ever | They do not pay attention | They remember jobs less well | “The path to the memory is blocked.”
True, False or Not Given? The same word was used in both groups of the experiment. | True | False | Not Given | “The word was exactly the same.”
True, False or Not Given? Women remember names better than men. | Not Given | True | False | The text does not compare men and women.
? Complete with ONE word from the text. A name is a ___ that could belong to anyone. | label | Paragraph 2.
? The name is heard but hardly ___. | processed | Paragraph 3.
? Testing yourself is more effective than simple ___. | repetition | Paragraph 4.` },
]

export const ieltsWriting = [
  { write: 'Task 1. A town’s library recorded its visitors. In 2010 there were 20,000 visits by adults and 30,000 by children. In 2015 there were 25,000 by adults and 30,000 by children. In 2020 there were 40,000 by adults and 15,000 by children. Summarise the information and make comparisons where relevant.', words: 150, minutes: 20, tips: ['Begin by saying what the data show, in your own words.', 'Give an overview of the main trends before the details.', 'Compare the two groups and use the numbers correctly.', 'Do not give opinions or reasons.'],
    model: 'The figures show how many visits adults and children made to a town library in 2010, 2015 and 2020.\n\nOverall, adult visits doubled over the period, while visits by children halved. As a result, adults replaced children as the library’s main users.\n\nIn 2010 children made 30,000 visits, which was 10,000 more than adults. Five years later the number of visits by children had not changed, but the adult figure had risen moderately to 25,000, narrowing the gap to 5,000.\n\nThe most significant changes took place between 2015 and 2020. Visits by adults climbed sharply to 40,000, whereas those by children fell by half to only 15,000. By the end of the period, therefore, adults were visiting the library more than two and a half times as often as children.\n\nThe total number of visits rose slightly, from 50,000 in 2010 to 55,000 in 2015, and then remained stable.' },
  { write: 'Task 2. Some people think that children should begin learning a foreign language at primary school. Others believe it is better to wait until secondary school. Discuss both views and give your own opinion.', words: 250, minutes: 40, tips: ['Discuss both views, not only the one you prefer.', 'Make your own opinion clear in the introduction and the conclusion.', 'Support each main idea with an explanation or example.', 'Leave five minutes to check verbs, articles and spelling.'],
    model: 'Parents and governments often disagree about when language lessons should begin. While some argue that secondary school is early enough, I believe that starting in primary school is better, provided that teachers are properly trained.\n\nThose who prefer to wait make a reasonable point about time. Young children are still learning to read and write in their first language, and adding another may weaken both. Older students, moreover, can understand grammar explanations and often progress faster in the classroom. In places where primary teachers do not speak the foreign language well, early lessons may simply teach mistakes that are difficult to correct later.\n\nOn the other hand, an early start has clear advantages. Small children imitate sounds easily and are rarely embarrassed about speaking, so they tend to develop better pronunciation and more confidence. They also have more years to practise. A child who begins at seven may have had over a thousand hours of contact with the language by the age of eighteen. Furthermore, learning through songs and games gives children a positive attitude to languages, which helps them in secondary school.\n\nIn my view, the quality of teaching matters more than the exact age. If a school has a teacher who can use the language naturally, there is little reason to wait. If it does not, money would be better spent on training teachers first.\n\nIn conclusion, although secondary students learn efficiently, children benefit from meeting a new language early. Governments should introduce it in primary schools, but only as quickly as they can prepare good teachers.' },
]

export const ieltsSpeaking = [
  { speak: 'Part 1. Answer in two or three sentences each: Where do you live? What do you like about it? Do you prefer to study in the morning or in the evening? Why?', seconds: 90, prep: 5, tips: ['Answer, then add a reason or example.', 'Use complete sentences, not single words.'] },
  { speak: 'Part 2. Describe a skill you would like to learn. You should say what it is, how you would learn it, how difficult it would be, and explain why you want to learn it.', seconds: 120, prep: 60, tips: ['Use the minute to write key words, not sentences.', 'Cover every point, and keep talking until the time ends.', 'Use “would” for imaginary situations.'] },
  { speak: 'Part 3. Why do some adults find it hard to learn new skills? Should employers pay for training? How might technology change the way people learn in the future?', seconds: 150, prep: 10, tips: ['Give an opinion, a reason and an example for each question.', 'Compare the past, present and future.'] },
]

export const detWords = { real: ['harvest', 'gentle', 'borrow', 'obvious', 'measure', 'journey', 'shelter', 'reluctant', 'annual', 'thread', 'wisdom', 'tremble', 'forecast', 'sincere', 'ladder', 'blame', 'curious', 'abandon', 'swift', 'glance'], fake: ['harvend', 'gentious', 'borrid', 'obvant', 'measural', 'journify', 'shelten', 'reluctive', 'annuate', 'threal', 'wisdle', 'tremby', 'forecure', 'sincent', 'laddle', 'blamish', 'curiate', 'abandle', 'swiftle', 'glanter'] }

export const detReading = [
  { title: 'Fill in the blanks', questions: `? Please speak more qui___ because the baby is asleep. (complete the whole word) | quietly | “Quietly” describes how to speak.
? The museum is fr___ on Sundays, so you don’t have to pay. (complete the whole word) | free | No payment is needed.
? She was so tir___ that she fell asleep on the bus. (complete the whole word) | tired | It explains why she fell asleep.
? We need to book our tickets in adv___ because they sell out quickly. (complete the whole word) | advance | In advance = before the event.
? The doctor gave me some good adv___ about sleeping better. (complete the whole word) | advice | “Advice” is the noun.
? His success was the res___ of years of hard work. (complete the whole word) | result | The result of something.` },
  { title: 'Read and complete', passage: ['Honey', 'Bees make honey from the nec_(1)_ of flowers. They carry it back to the hi_(2)_, where other bees pass it from mouth to mouth until most of the wat_(3)_ has gone. The honey is then sto_(4)_ in small wax cells. Because it contains so little water, honey can last for many ye_(5)_ without going bad.'], questions: `? (1) Write the whole word: nec___ | nectar | The sweet liquid in flowers.
? (2) Write the whole word: hi___ | hive | A home for bees.
? (3) Write the whole word: wat___ | water | The next sentence mentions it again.
? (4) Write the whole word: sto___ | stored | Kept for later.
? (5) Write the whole word: ye___ | years | A long time.` },
  { title: 'Interactive reading', passage: ['Walking meetings', 'Offices are full of chairs, yet some of the best conversations happen away from them. In recent years many companies have encouraged small groups to hold meetings while walking. Supporters say that people speak more openly when they are side by side than when they face each other across a table. ______ A study of creative thinking found that participants produced more ideas while walking than while sitting, and that the effect lasted for a short time after they sat down.\n\nWalking meetings do not suit every purpose. It is difficult to take notes, to look at a chart or to include colleagues who cannot walk easily. For this reason, most experts recommend them for discussing ideas rather than for making detailed decisions.'], questions: `Which sentence best fills the gap? | Movement also seems to help people think. | Tables are usually made of wood. | Some employees prefer to work at home. | Meetings should never last more than an hour. | The next sentence gives evidence about thinking and walking.
Which sentence answers the question “When are walking meetings not a good choice?” | It is difficult to take notes, to look at a chart or to include colleagues who cannot walk easily. | Offices are full of chairs. | Many companies have encouraged small groups to hold meetings while walking. | The effect lasted for a short time. | It lists the situations where they do not work.
What is the main idea? | Walking can improve some meetings but not all | Offices should remove their chairs | Companies waste time in meetings | Walking is the healthiest exercise | The text gives benefits and limits.
What is the best title? | Thinking on Your Feet | How to Choose an Office Chair | The History of the Meeting | Why Charts Matter | It covers both walking and ideas.` },
]
export const detListening = [
  { title: 'Listen and type', questions: `" The library closes early on Fridays.
" Have you ever tried to learn an instrument?
" She told me that the meeting had been cancelled.
" If I were you, I would apply for the scholarship.
" Most of the students had already left when we arrived.` },
  { title: 'Listen and respond', questions: `You hear: “Would you mind if I opened the window?” Choose the best reply. | Not at all, go ahead. | Yes, I opened it. | The window is big. | No, I don’t have one. | “Not at all” means it is fine. | say=Would you mind if I opened the window?
Choose the best reply. | Sorry to hear that. I hope you feel better soon. | Congratulations! | Yes, I’d love to. | It’s next to the bank. | The speaker is ill. | say=I won’t be able to come to class today. I’ve had a fever since last night.
Choose the best reply. | Sure. What time suits you? | I met him yesterday. | I don’t like projects. | It was very difficult. | The speaker is asking to meet. | say=Could we meet this week to talk about our project?
Choose the best reply. | By bus, usually. It takes half an hour. | At eight o’clock. | Because I’m late. | Every day except Sunday. | “How” asks about the way you travel. | say=How do you get to the university?
Choose the best reply. | I’d go with the blue one. It looks more professional. | Yes, please. | It costs too much. | I’m wearing a jacket. | The speaker wants advice about a choice. | say=I have an interview tomorrow. Should I wear the red shirt or the blue one?` },
]
export const detWriting = [
  { write: 'Describe a busy market, as if you were looking at a photo of it. Say what people are doing, what is for sale and what the place feels like.', words: 40, minutes: 2, tips: ['Say what you see first, then add details.', 'Use the present continuous for actions.'], model: 'This photo shows a crowded outdoor market on a sunny day. In the foreground, a woman in a white scarf is weighing tomatoes while two customers wait with empty baskets. Behind her, sacks of red spices are arranged in rows. Everyone seems busy, and the place looks noisy but friendly.' },
  { write: 'Interactive writing. Some people prefer to study alone, while others prefer a group. Which do you prefer, and why? Then explain when the other way might be better.', words: 100, minutes: 8, tips: ['Answer both parts.', 'Give a specific example from your life.'], model: 'I prefer to study alone, mainly because I concentrate better. When I am by myself, I can spend as long as I need on a difficult topic without feeling that I am slowing anybody down. Before my last biology exam, for example, I spent a whole evening drawing one diagram until I understood it. In a group we would have moved on.\n\nHowever, there are times when a group is better. If I don’t understand something at all, a friend can often explain it more simply than a book. Groups are also useful just before an exam, because explaining an idea to others quickly shows whether you really know it. For this reason, I usually study alone first and then meet two classmates to test each other.' },
  { write: 'Writing sample. Describe a time when you had to change your plans. What happened, and what did you learn from it?', words: 120, minutes: 5, tips: ['Tell the story in order.', 'Finish with what it taught you.'], model: 'Last year I planned to travel to Dire Dawa for my cousin’s wedding. I had bought a bus ticket two weeks early and had even chosen my clothes. The night before the trip, however, my father became ill, and there was nobody else who could take him to the hospital.\n\nAt first I was disappointed, and I am a little ashamed to say that I complained. By the time we reached the hospital, I had stopped thinking about the wedding. The doctor told us that we had come just in time.\n\nMy cousin called me during the party, and I danced with everyone on a video call from the waiting room. I learned that a plan is only a plan. What matters is knowing which things can wait and which cannot.' },
]
export const detSpeaking = [
  { speak: 'Describe a room in your home in as much detail as you can. Say what is in it, what people do there and how it makes you feel.', seconds: 90, prep: 20, tips: ['Move from the general to the particular.', 'Speak for at least thirty seconds.'] },
  { speak: 'Talk about a teacher you remember well. What did they teach? What was special about them? How did they affect you?', seconds: 90, prep: 20, tips: ['Answer every question in the prompt.', 'Use the past tenses carefully.'] },
  { speak: 'Speaking sample. Do you think that social media brings people closer together or pushes them apart? Give reasons and examples.', seconds: 180, prep: 30, tips: ['State your view first.', 'Mention the other side before you conclude.'] },
]

export const toeflReading = [
  { title: 'Complete the words', passage: ['Coral reefs', 'Coral reefs cover less than one percent of the ocean flo_(1)_, yet about a quarter of all sea life depends on th_(2)_. They protect coasts from storms, sup_(3)_ fishing communities and attract visitors. When the water becomes too wa_(4)_, corals lose the tiny plants that fe_(5)_ them and turn white.'], questions: `? (1) Write the whole word: flo___ | floor | The bottom of the sea.
? (2) Write the whole word: th___ | them | It refers to the reefs.
? (3) Write the whole word: sup___ | support | Help to exist.
? (4) Write the whole word: wa___ | warm | Corals are harmed by heat.
? (5) Write the whole word: fe___ | feed | They give the coral food.` },
  { title: 'Read in daily life', passage: ['Notice: Science Library', 'From 3 February the second floor will be closed for about six weeks while new lighting is installed. Books from this floor can still be borrowed: place a request online before noon and collect them from the front desk after 4 p.m. the same day. Group study rooms 2A–2F will not be available. Students who have already booked one will be offered a room in the Engineering building. The quiet reading room on the first floor remains open as usual.'], questions: `How can students get a book from the second floor? | Request it online and collect it from the front desk | Go upstairs before noon | Ask in the Engineering building | Wait six weeks | The notice explains the request system.
What will happen to students who have booked room 2B? | They will be given a room in another building | They will get their money back | They can use it after 4 p.m. | They must use the reading room | See the sentence about bookings.
Which place is not affected? | The first-floor reading room | Room 2A | The second-floor shelves | Room 2F | It “remains open as usual”.` },
  { title: 'Read an academic passage', passage: ['Sleep and learning', 'For much of the twentieth century, sleep was regarded as a period in which the brain simply rested. Recordings of brain activity have overturned this view. During deep sleep, patterns of activity that occurred while an animal was learning a maze are replayed, often many times faster than the original experience. Researchers believe that this replay helps to move memories from temporary storage in the hippocampus to more permanent storage in the cortex.\n\nHuman studies point in the same direction. Volunteers who learn a list of word pairs in the evening and then sleep remember more the next day than those who learn the same list in the morning and stay awake for the same number of hours. Critics once objected that the sleepers merely experienced less interference from new information. However, when sleepers are played a sound that was linked with certain words during learning, they later recall those particular words better, a result that interference alone cannot explain.\n\nNone of this means that sleep can replace study. Memories that were never formed cannot be strengthened. What it does suggest is that giving up sleep in order to study longer may be a poor bargain.'], questions: `What is the passage mainly about? | How sleep helps to strengthen memories | Why animals learn mazes | How to sleep for longer | Why the brain needs rest | All three paragraphs deal with sleep and memory.
The word “overturned” is closest in meaning to: | disproved | confirmed | delayed | turned upside down | The recordings showed the old view was wrong.
According to the passage, the hippocampus: | stores memories for a limited time | stores memories permanently | is active only at night | controls movement in a maze | It is described as temporary storage.
Why does the author mention the experiment with sounds? | To answer an objection to the earlier studies | To show that noise disturbs sleep | To explain how animals learn | To suggest studying with music | It rules out interference as the only explanation.
What does the author imply about staying up late to study? | It may do more harm than good | It is necessary before exams | It works for word lists | It is better than studying in the morning | “A poor bargain.”` },
]
export const toeflListening = [
  { title: 'Listen and choose a response', questions: `Choose the best response. | I think it’s in the building behind the library. | It starts at two. | Yes, he’s a professor. | I took it last year. | The speaker asks about a place. | say=Do you know where Professor Alemu’s office is?
Choose the best response. | No problem, I’ll take notes for you. | I missed it too. | It was interesting. | Thanks, I will. | The speaker needs help with a class. | say=I have a dentist appointment, so I’m going to miss the lecture this afternoon.
Choose the best response. | Really? I thought it was on Friday. | It is very long. | In the lab. | I like writing. | It shows surprise about the date. | say=Don’t forget that the report is due tomorrow.` },
  { title: 'Listen to a conversation', audio: [
    ['A', 'Hi, I’m here about my library fine. It says I owe ninety dollars, but I returned the book.'],
    ['B', 'Let me look. Yes, it’s listed as lost. That’s the price of replacing it. When did you bring it back?'],
    ['A', 'Last Thursday night. The building was closed, so I put it in the box outside.'],
    ['B', 'Ah, that explains it. The outside box was broken last week, and everything in it was taken to the main library to be dried. The rain got in.'],
    ['A', 'So it isn’t lost?'],
    ['B', 'Probably not. I can’t remove the fine until the book is scanned, but I can put it on hold so you won’t be stopped from registering for classes.'],
    ['A', 'That’s a relief. Registration opens on Monday.'],
    ['B', 'I’ll email you once I’ve spoken to them.'],
  ], questions: `Why does the student visit the library? | To question a charge | To borrow a book | To register for classes | To report a broken box | She says she returned the book.
What probably happened to the book? | It was taken to another library | It was stolen | It was never returned | It was given to another student | Everything in the box was moved to be dried.
What will the librarian do for now? | Put the fine on hold | Cancel the fine | Order a new book | Scan the book | He cannot remove it until the book is scanned.` },
  { title: 'Listen to an academic talk', audio: [
    ['B', 'Today I want to talk about why some plants are bitter. Most of us avoid bitter tastes, and that’s exactly the point.'],
    ['B', 'A plant can’t run away from an insect, so many plants protect themselves with chemicals. Caffeine is a good example. In the leaves of a coffee plant, it’s poisonous to many insects.'],
    ['B', 'But here’s the surprise. Coffee flowers also contain caffeine, in tiny amounts, in the nectar. Why would a plant put a poison in the drink it offers to bees?'],
    ['B', 'Well, when researchers gave bees sugar water with a very low dose of caffeine, the bees were far more likely to remember the smell linked to it a day later. So the plant may be improving its visitors’ memory, and bringing them back.'],
    ['B', 'The same chemical, then, is a weapon in the leaf and a gift in the flower. The difference is the dose.'],
  ], questions: `What is the talk mainly about? | How one plant chemical can serve two purposes | Why people dislike coffee | How bees make honey | Which insects damage coffee | A weapon in the leaf and a gift in the flower.
What does caffeine do in the leaves? | Protects the plant from insects | Attracts bees | Makes them grow faster | Stores water | It is poisonous to many insects.
What did the experiment with bees show? | A little caffeine helped them remember a smell | Caffeine killed most of the bees | Bees prefer bitter drinks | Bees cannot smell coffee | They remembered the smell a day later.` },
]
export const toeflWriting = [
  { title: 'Build a sentence', questions: `> Could you tell me when the assignment is due?
> I was wondering whether you had any advice for me.
> The professor said that the exam would be postponed.
> What I enjoyed most was working with other students.` },
  { write: 'Write an email. You borrowed a laptop from your university and it stopped working. Write to the IT desk: explain what happened, say why it is urgent and ask for a solution.', words: 80, minutes: 7, tips: ['Cover all three points.', 'Use a polite, clear tone with a greeting and a closing.'], model: 'Dear IT Desk,\n\nI borrowed a laptop from the main library on Monday (number 214). Yesterday evening, while I was writing an essay, the screen went black and it has not turned on since. I have tried charging it with two different cables.\n\nUnfortunately, this is urgent because my essay is due on Friday and I do not have a computer at home. Would it be possible to exchange the laptop today or tomorrow? I would also be grateful if you could recover my files.\n\nI am free after 2 p.m. Thank you for your help.\n\nKind regards,\nHelen Tadesse' },
  { write: 'Write for an academic discussion. Your professor asks: “Should universities require every student to take a course in public speaking?” One classmate says it builds confidence; another says it wastes time for science students. Give your own opinion and add something new.', words: 100, minutes: 10, tips: ['State your opinion and respond to the discussion.', 'Add a new reason or example, not only agreement.'], model: 'I understand the concern about science students’ time, but I think they may benefit from such a course more than anyone. A discovery has little value if nobody understands it, and researchers constantly have to explain their work to people who control the money. During the pandemic, for example, scientists who spoke clearly were able to change public behaviour, while others were ignored.\n\nThat said, a single course for everyone would be a mistake. An engineer does not need the same practice as a future lawyer. I would suggest that each department design its own version, in which students present real projects from their field. In that way the course would build confidence without taking time away from the subject itself.' },
]
export const toeflSpeaking = [
  { title: 'Listen and repeat', questions: `" The campus tour begins at the main gate.
" Please switch off your phone before the lecture starts.
" Students can borrow up to ten books at a time.` , repeat: true },
  { speak: 'Interview. What do you usually do in your free time? How has the way you spend free time changed since you were a child? Some people say young people today have too little free time. Do you agree?', seconds: 180, prep: 5, tips: ['Answer each question in about 45 seconds.', 'Give a reason and an example every time.'] },
]
