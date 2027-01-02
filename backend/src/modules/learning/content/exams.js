import * as banks from './banks.js'
import * as make from './generators.js'
import * as world from './international.js'

/**
 * The exam list. A section is made of parts, and a part holds one of:
 *   questions  fixed questions
 *   draw       questions chosen at random from a bank (`count` of them)
 *   lessons    the same, from the English lessons of these levels
 *   generate   questions with new numbers (`count` of them)
 *   tasks      writing and speaking, which are not scored
 *
 * `real` says what the official exam is like, and `ours` how this one differs.
 * Timings of the Ethiopian papers are ours: they differ by region and year.
 */
const english6 = [
  { passage: ['The new well', 'Every morning, Chaltu walked for an hour to the river to get water. Her little brother Gutu went with her. They carried yellow cans on their backs. The water was not clean, and many children in the village were often ill.\n\nLast year, the people of the village decided to dig a well. Everybody helped. The men dug the hole, the women carried the stones, and the children brought food and drink. After two months, clean water came up from the ground.\n\nNow Chaltu walks for only five minutes. She has time to read before school, and Gutu is never late for class. “The well is the best thing in our village,” says Chaltu.'],
    questions: `How long did Chaltu use to walk to the river? | An hour | Five minutes | Two months | A day | See the first sentence.
Why were many children ill? | The water was dirty | They were tired | The food was bad | It was very cold | The water was not clean.
Who helped to make the well? | Everyone in the village | Only the men | Only the women | Workers from the city | “Everybody helped.”
What does Chaltu do now before school? | She reads | She digs | She cooks | She sleeps | She has time to read.
In the text, “ill” means: | sick | happy | late | thirsty | Ill and sick have the same meaning.` },
]
const english8 = [
  { passage: ['The boy who fixed radios', 'When Yonas was ten, his uncle gave him an old radio that did not work. Most children would have thrown it away. Yonas opened it with a kitchen knife and spent the whole weekend looking inside. He did not repair it, but he drew a picture of every part.\n\nAt school he asked his science teacher so many questions that she gave him a book about electricity. By the age of thirteen, he was repairing radios and phones for his neighbours. He never asked for much money. “If I break it, you pay nothing,” he used to say. “If I fix it, you pay what you can.”\n\nLast year Yonas won a national prize for a small lamp which is charged by a bicycle wheel. Students in villages without electricity can ride home from school and then study by its light. He plans to study engineering, but he still keeps the first radio on his desk. It has never worked. “It taught me more than anything else,” he says.'],
    questions: `What did Yonas do with the first radio? | He studied and drew its parts | He sold it | He threw it away | He repaired it | He did not repair it, but he drew every part.
Who gave him a book about electricity? | His teacher | His uncle | A neighbour | A prize judge | She did this because he asked many questions.
How does his lamp get its power? | From a bicycle wheel | From the sun | From a radio | From the wind | It is charged by a bicycle wheel.
Why does he keep the old radio? | Because of what he learned from it | Because it works well | Because it is valuable | Because his uncle wants it back | “It taught me more than anything else.”
Which word best describes Yonas? | Curious | Lazy | Selfish | Careless | He asks questions and looks inside things.
The word “it” in “If I fix it” refers to: | the broken machine | the money | the prize | the book | He is speaking about a customer’s radio or phone.` },
]
const english12 = [
  { passage: ['Counting trees from space', 'Until recently, nobody knew how many trees grew outside forests in the drylands of Africa. Satellite pictures were not sharp enough to show a single tree, and counting by hand over millions of square kilometres was unthinkable. As a result, maps often described these areas as having no trees at all.\n\nThat changed when researchers combined very sharp satellite images with software that had been trained to recognise the shape and shadow of a tree’s crown. To teach it, one scientist marked almost 90,000 trees by hand, a task that took her about a year. The program then counted more than 1.8 billion trees in part of West Africa, far more than anyone had expected.\n\nThe result does not mean that the region is greener than it was. It means that we had not been looking properly. Scattered trees give shade to animals, protect the soil and provide fruit and firewood, yet they were missing from climate models and government plans because they were missing from the maps.\n\nThe method has limits. It cannot yet identify species, and small bushes are ignored. Nevertheless, it allows scientists to repeat the count every few years and see where trees are being lost, and, equally important, where farmers are quietly bringing them back.'],
    questions: `Why had the trees not been counted before? | Images were not detailed enough and the area was too large | Nobody was interested in trees | Governments had forbidden it | The trees were too small to matter | See paragraph 1.
How was the software prepared for its work? | It learned from trees that had been marked by hand | It was given old maps | It was tested in forests | It studied the names of species | A scientist marked almost 90,000 trees.
What does the writer say about the 1.8 billion trees? | They had been there but had not been noticed | They had recently been planted | They proved that the region is now greener | They were mostly bushes | “We had not been looking properly.”
The word “scattered” is closest in meaning to: | spread over a wide area | very tall | recently cut | growing close together | They grow outside forests, far apart.
What can the method not do yet? | Tell one kind of tree from another | Repeat the count | Cover large areas | Recognise shadows | It cannot yet identify species.
The writer’s attitude to the new method is: | positive but aware of its limits | completely negative | uninterested | angry | See the last paragraph.` },
  { passage: ['Complete the conversation', 'Two students are talking after class.\n\nMeron: You look worried. What’s the matter?\nDawit: ___(1)___ I have to speak in front of the whole school on Friday.\nMeron: ___(2)___ I get nervous too. Have you practised?\nDawit: Only twice. I keep forgetting the ending.\nMeron: ___(3)___ you record yourself? It helped me last term.\nDawit: That’s a good idea. ___(4)___ listening to it with me?\nMeron: Not at all. Let’s meet after lunch.'],
    questions: `Gap (1) | It’s about my speech. | It’s on the table. | I’m fifteen. | Nothing matters here. | It answers “What’s the matter?”
Gap (2) | I know how you feel. | How do you do? | You’re welcome. | I don’t agree. | It shows sympathy.
Gap (3) | Why don’t | Why aren’t | Would you like | Let’s | “Why don’t you…?” makes a suggestion.
Gap (4) | Would you mind | Would you like to | Can you | Do you want to | “Mind” is followed by -ing, and the reply “Not at all” fits.` },
]

const ET = (grade, subject) => `Written to the topics of the Ethiopian Grade ${grade} ${subject} curriculum. The real paper is set by ${grade === 12 ? 'the national examination service' : 'your regional education bureau'}, so its length and order may be different.`
const one = (title, minutes, ...parts) => [{ title, minutes, parts }]

export const GROUPS = [
  { id: 'level', title: 'Find your level', text: 'Not sure where to begin? Start here.' },
  { id: 'grade-6', title: 'Grade 6', text: 'Primary school leaving exam practice.' },
  { id: 'grade-8', title: 'Grade 8', text: 'Middle school leaving exam practice.' },
  { id: 'grade-12', title: 'Grade 12', text: 'University entrance exam practice for both streams.' },
  { id: 'international', title: 'International exams', text: 'For university applications, scholarships and work abroad.' },
]

export const EXAMS = [
  {
    slug: 'level-test', group: 'level', title: 'English level test', summary: 'Twenty questions, from beginner to upper-intermediate. We suggest the level to start at.',
    ours: 'It checks grammar and vocabulary only. Use it as a starting point, not as a certificate.',
    sections: ['A1', 'A2', 'B1', 'B2'].map((level) => ({ title: `Level ${level}`, minutes: 5, parts: [{ lessons: [level], count: 5 }] })),
  },
  { slug: 'grade-6-english', group: 'grade-6', title: 'English', summary: 'Reading, grammar and vocabulary.', ours: ET(6, 'English'), sections: one('English', 40, ...english6, { title: 'Grammar and vocabulary', lessons: ['A1', 'A2'], count: 20 }) },
  { slug: 'grade-6-mathematics', group: 'grade-6', title: 'Mathematics', summary: 'Fractions, percentages, ratio, equations and shapes. New numbers every time.', ours: ET(6, 'mathematics'), sections: one('Mathematics', 45, { generate: make.grade6, count: 24 }) },
  { slug: 'grade-6-science', group: 'grade-6', title: 'General science', summary: 'Plants, animals, health, energy and the Earth.', ours: ET(6, 'science'), sections: one('General science', 25, { draw: banks.science6, count: 18 }) },
  { slug: 'grade-6-social-studies', group: 'grade-6', title: 'Social studies', summary: 'Ethiopia, maps, history and citizenship.', ours: ET(6, 'social studies'), sections: one('Social studies', 25, { draw: banks.social6, count: 16 }) },
  { slug: 'grade-8-english', group: 'grade-8', title: 'English', summary: 'Reading, grammar and vocabulary.', ours: ET(8, 'English'), sections: one('English', 50, ...english8, { title: 'Grammar and vocabulary', lessons: ['A2', 'B1'], count: 24 }) },
  { slug: 'grade-8-mathematics', group: 'grade-8', title: 'Mathematics', summary: 'Algebra, geometry, probability and interest. New numbers every time.', ours: ET(8, 'mathematics'), sections: one('Mathematics', 60, { generate: make.grade8, count: 24 }) },
  { slug: 'grade-8-science', group: 'grade-8', title: 'General science', summary: 'Biology, chemistry and physics.', ours: ET(8, 'general science'), sections: one('General science', 30, { draw: banks.science8, count: 20 }) },
  { slug: 'grade-8-social-studies', group: 'grade-8', title: 'Social studies and citizenship', summary: 'History, geography and citizenship.', ours: ET(8, 'social studies and citizenship'), sections: one('Social studies and citizenship', 25, { draw: banks.social8, count: 16 }) },
  { slug: 'grade-12-english', group: 'grade-12', stream: 'Both streams', title: 'English', summary: 'Two texts, then grammar, vocabulary and communication.', ours: ET(12, 'English'), sections: one('English', 75, ...english12, { title: 'Grammar and vocabulary', lessons: ['B1', 'B2'], count: 40 }) },
  { slug: 'grade-12-aptitude', group: 'grade-12', stream: 'Both streams', title: 'Scholastic aptitude', summary: 'Verbal reasoning, logic and number problems.', ours: ET(12, 'aptitude'), sections: one('Scholastic aptitude', 45, { title: 'Verbal reasoning', draw: banks.verbal, count: 14 }, { title: 'Quantitative reasoning', generate: make.aptitude, count: 14 }) },
  { slug: 'grade-12-mathematics-natural', group: 'grade-12', stream: 'Natural science', title: 'Mathematics (natural science)', summary: 'Calculus, sequences, matrices, trigonometry and probability.', ours: ET(12, 'mathematics'), sections: one('Mathematics', 90, { generate: make.grade12natural, count: 30 }) },
  { slug: 'grade-12-physics', group: 'grade-12', stream: 'Natural science', title: 'Physics', summary: 'Mechanics, electricity, waves and heat.', ours: ET(12, 'physics'), sections: one('Physics', 60, { title: 'Ideas', draw: banks.physics12, count: 9 }, { title: 'Calculations', generate: make.physics, count: 18 }) },
  { slug: 'grade-12-chemistry', group: 'grade-12', stream: 'Natural science', title: 'Chemistry', summary: 'Atoms, bonding, reactions and organic chemistry.', ours: ET(12, 'chemistry'), sections: one('Chemistry', 35, { draw: banks.chemistry12, count: 20 }) },
  { slug: 'grade-12-biology', group: 'grade-12', stream: 'Natural science', title: 'Biology', summary: 'Cells, genetics, human biology and ecology.', ours: ET(12, 'biology'), sections: one('Biology', 35, { draw: banks.biology12, count: 20 }) },
  { slug: 'grade-12-mathematics-social', group: 'grade-12', stream: 'Social science', title: 'Mathematics (social science)', summary: 'Sequences, finance, statistics, matrices and optimisation.', ours: ET(12, 'mathematics'), sections: one('Mathematics', 80, { generate: make.grade12social, count: 26 }) },
  { slug: 'grade-12-geography', group: 'grade-12', stream: 'Social science', title: 'Geography', summary: 'Climate, landforms, population and maps.', ours: ET(12, 'geography'), sections: one('Geography', 25, { draw: banks.geography12, count: 16 }) },
  { slug: 'grade-12-history', group: 'grade-12', stream: 'Social science', title: 'History', summary: 'Ethiopia, Africa and the world.', ours: ET(12, 'history'), sections: one('History', 25, { draw: banks.history12, count: 18 }) },
  { slug: 'grade-12-economics', group: 'grade-12', stream: 'Social science', title: 'Economics', summary: 'Markets, money, trade and the economy.', ours: ET(12, 'economics'), sections: one('Economics', 25, { draw: banks.economics12, count: 18 }) },
  {
    slug: 'sat', group: 'international', title: 'SAT practice', summary: 'One Reading and Writing module and two Math modules, at the real pace.',
    real: 'The digital SAT has 98 questions in 2 hours 14 minutes: two 32-minute Reading and Writing modules and two 35-minute Math modules.',
    ours: 'This has one Reading and Writing module instead of two, and every Math question is multiple choice. Use a calculator for Math, as in the real exam.',
    mark: 'SAT is a trademark of the College Board.',
    sections: [
      { title: 'Reading and Writing', minutes: 32, parts: world.satReading },
      { title: 'Math, module 1', minutes: 35, parts: [{ generate: make.sat, count: 22 }] },
      { title: 'Math, module 2 (harder)', minutes: 35, parts: [{ generate: make.satHard, count: 22 }] },
    ],
  },
  {
    slug: 'ielts', group: 'international', title: 'IELTS Academic practice', summary: 'Listening, reading, writing and speaking in one sitting.',
    real: 'IELTS Academic has 40 listening questions (about 30 minutes), 40 reading questions (60 minutes), two writing tasks (60 minutes) and an interview of 11 to 14 minutes.',
    ours: 'Listening and reading are about half the real length, at the real pace. Writing is full length. Writing and speaking are not scored: compare yours with the model and the checklist.',
    mark: 'IELTS is a trademark of its owners: the British Council, IDP and Cambridge.',
    sections: [
      { title: 'Listening', minutes: 15, parts: world.ieltsListening },
      { title: 'Reading', minutes: 32, parts: world.ieltsReading },
      { title: 'Writing', minutes: 60, parts: [{ tasks: world.ieltsWriting }] },
      { title: 'Speaking', minutes: 14, parts: [{ tasks: world.ieltsSpeaking }] },
    ],
  },
  {
    slug: 'duolingo', group: 'international', title: 'Duolingo English Test practice', summary: 'Quick tasks: real words, gaps, listening, writing and speaking.',
    real: 'The Duolingo English Test takes about an hour. Some question types get harder or easier depending on your answers.',
    ours: 'This one covers the main question types and does not change difficulty. Writing and speaking are not scored.',
    mark: 'Duolingo English Test is a trademark of Duolingo, Inc.',
    sections: [
      { title: 'Read and select', minutes: 2, parts: [{ words: world.detWords, count: 18 }] },
      { title: 'Reading', minutes: 15, parts: world.detReading },
      { title: 'Listening', minutes: 10, parts: world.detListening },
      { title: 'Writing', minutes: 16, parts: [{ tasks: world.detWriting }] },
      { title: 'Speaking', minutes: 10, parts: [{ tasks: world.detSpeaking }] },
    ],
  },
  {
    slug: 'toefl', group: 'international', title: 'TOEFL iBT practice', summary: 'The format used since January 2026: reading, listening, writing and speaking.',
    real: 'Since 21 January 2026 the TOEFL iBT takes about an hour and a half and is scored from 1 to 6. Reading and Listening adapt to your answers.',
    ours: 'This is a short version with the main task types. It does not adapt, and writing and speaking are not scored.',
    mark: 'TOEFL and TOEFL iBT are trademarks of ETS.',
    sections: [
      { title: 'Reading', minutes: 15, parts: world.toeflReading },
      { title: 'Listening', minutes: 12, parts: world.toeflListening },
      { title: 'Writing', minutes: 23, parts: [world.toeflWriting[0], { tasks: world.toeflWriting.slice(1) }] },
      { title: 'Speaking', minutes: 8, parts: [world.toeflSpeaking[0], { tasks: world.toeflSpeaking.slice(1) }] },
    ],
  },
]
