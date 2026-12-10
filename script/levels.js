/* Train Math - routes, trains and the non-repetitive question bank.
   Stations follow the storyboard: a city start, several stops, a calm countryside end. */

const ROUTES = [
  {
    id: "city",
    name: "Greenwich Line",
    price: 0,
    theme: "city",
    recommended: "Class 465 Networker",
    tier: 1,
    timeLimit: 900,
    length: 9250,
    stops: [
      { d: 0, name: "London Bridge" },
      { d: 4970, name: "Deptford" },
      { d: 6180, name: "Greenwich" },
      { d: 7200, name: "Maze Hill" },
      { d: 8190, name: "Westcombe Park" },
      { d: 9110, name: "Charlton" },
    ],
    signals: [2900, 6700, 8600],
    speedSections: [
      { d: 0, mph: 20 }, { d: 500, mph: 40 }, { d: 1800, mph: 60 },
      { d: 4400, mph: 40 }, { d: 5700, mph: 30 }, { d: 6600, mph: 40 },
      { d: 8650, mph: 30 },
    ],
    tip: "London Bridge to Charlton via Greenwich. Suburban viaducts and closely spaced stops. Suggested: Class 465.",
  },
  {
    id: "seaside",
    name: "Kent Coast",
    recommended: "Class 375 Electrostar",
    price: 150,
    theme: "sea",
    tier: 2,
    timeLimit: 2400,
    length: 36800,
    stops: [
      { d: 0, name: "Faversham" },
      { d: 11450, name: "Whitstable" },
      { d: 13850, name: "Chestfield & Swalecliffe" },
      { d: 17330, name: "Herne Bay" },
      { d: 30160, name: "Birchington-on-Sea" },
      { d: 33150, name: "Westgate-on-Sea" },
      { d: 36670, name: "Margate" },
    ],
    signals: [7400, 21100, 34600],
    speedSections: [
      { d: 0, mph: 25 }, { d: 800, mph: 60 }, { d: 2200, mph: 75 },
      { d: 10300, mph: 50 }, { d: 12300, mph: 60 }, { d: 16300, mph: 40 },
      { d: 18200, mph: 75 }, { d: 29100, mph: 50 }, { d: 32200, mph: 60 },
      { d: 35300, mph: 40 }, { d: 36200, mph: 25 },
    ],
    tip: "Faversham to Margate: an all-stations coastal run through Whitstable and Herne Bay. Suggested: Class 375.",
  },
  {
    id: "country",
    name: "Sevenoaks Line",
    recommended: "Class 375 Electrostar",
    price: 400,
    theme: "country",
    tier: 3,
    timeLimit: 1800,
    length: 25800,
    stops: [
      { d: 0, name: "Orpington" },
      { d: 2900, name: "Chelsfield" },
      { d: 5500, name: "Knockholt" },
      { d: 10600, name: "Dunton Green" },
      { d: 13900, name: "Sevenoaks" },
      { d: 20800, name: "Hildenborough" },
      { d: 25600, name: "Tonbridge" },
    ],
    signals: [7400, 17500, 23400],
    speedSections: [
      { d: 0, mph: 40 }, { d: 1000, mph: 70 }, { d: 3700, mph: 90 },
      { d: 9500, mph: 75 }, { d: 12900, mph: 40 }, { d: 14700, mph: 70 },
      { d: 17400, mph: 90 }, { d: 19900, mph: 70 }, { d: 21800, mph: 90 },
      { d: 24400, mph: 40 }, { d: 25200, mph: 25 },
    ],
    tip: "Orpington to Tonbridge via Sevenoaks. Longer Kent main-line runs. Suggested: Class 375.",
  },
];

// Short educational journeys, retaining relative spacing without long waits.
// A 480 m minimum keeps even eight-car platforms separate at world scale.
for (const route of ROUTES) {
  const originalStops = route.stops.map(stop => stop.d);
  for (let i = 1; i < route.stops.length; i++) {
    const gap = originalStops[i] - originalStops[i-1];
    route.stops[i].d = route.stops[i-1].d + Math.round(480 + Math.min(gap, 13000) * 0.045);
  }
  const mapDistance = distance => {
    let i = 1;
    while (i < originalStops.length-1 && distance > originalStops[i]) i++;
    const t = (distance-originalStops[i-1]) / (originalStops[i]-originalStops[i-1]);
    return Math.round(route.stops[i-1].d + t*(route.stops[i].d-route.stops[i-1].d));
  };
  route.speedSections = route.speedSections.map(section => ({...section, d: mapDistance(section.d)}));
  route.length = route.stops[route.stops.length-1].d + 140;
}

const TRAINS = [
  {
    id: "class375", name: "Class 375", art: "trainCommuter", carArt: "railCarSe", emoji: "train", formation: 4,
    accent: COLORS.yellow, price: 0, topSpeed: 100, accel: 6.5, brake: 12,
    desc: "A Southeastern Electrostar. Smooth and easy to stop.",
  },
  {
    id: "class700", name: "Class 700", art: "trainHighSpeed", carArt: "railCar700", emoji: "highSpeed", formation: 8,
    accent: COLORS.cyan, price: 120, topSpeed: 100, accel: 7.5, brake: 13,
    desc: "A fast Thameslink Desiro. Brake early for stations.",
  },
  {
    id: "class465", name: "Class 465", art: "trainNetworker", carArt: "railCar465", emoji: "train", formation: 4,
    accent: COLORS.yellow, price: 0, topSpeed: 75, accel: 7, brake: 13,
    desc: "Southeastern Networker. Four-car suburban unit.",
  },
];

function currentTrain() {
  return TRAINS.find((t) => t.id === save.selectedTrain) || TRAINS[0];
}

function isRouteUnlocked(i) {
  return save.unlockedRoutes.includes(ROUTES[i].id);
}

function isTrainOwned(i) {
  return TRAINS[i].price === 0 || save.ownedTrains.includes(TRAINS[i].id);
}

function speedLimitAt(route, d) {
  let limit = route.speedSections[0].mph;
  for (const section of route.speedSections) {
    if (section.d > d) break;
    limit = section.mph;
  }
  return limit;
}

function nextSpeedSection(route, d) {
  return route.speedSections.find(section => section.d > d) || null;
}

/* Railway operations questions connect the station gates to the journey. */
function railwayQuestion(stopIndex, tier) {
  const passengers = 12 + stopIndex * 3;
  const boarding = 4 + tier * 2;
  const examples = [
    { q: passengers + ' passengers + ' + boarding + ' boarding. Total?', value: passengers + boarding,
      hint: 'Add the passengers on the train to those boarding.' },
    { q: '3 carriages, ' + boarding + ' seats each. How many seats?', value: 3 * boarding,
      hint: 'Multiply the number of carriages by the seats in each.' },
    { q: 'Depart at 10:20. Travel 15 minutes. Arrive at?', value: '10:35',
      hint: 'Add 15 to the minutes: 20 + 15.', choices: ['10:35', '10:25', '10:45', '11:20'] },
    { q: passengers + ' passengers. 5 get off. How many remain?', value: passengers - 5,
      hint: 'Subtract the passengers getting off from the total.' },
  ];
  const item = examples[(stopIndex - 1) % examples.length];
  const answers = item.choices || [item.value, item.value + 3, item.value - 2, item.value + 1].map(String);
  const correctText = String(item.value);
  for (let i = answers.length-1; i > 0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [answers[i],answers[j]] = [answers[j],answers[i]];
  }
  return { q: item.q, hint: item.hint, topic: 'maths', answers, correct: answers.indexOf(correctText) };
}

/* Question bank. Answers[0] is always correct; pickQuestion() shuffles the tiles.
   Topics: maths, english, general and rail. Difficulty rises with the route tier. */
const QUESTIONS = [
  // Maths - tier 1
  { id: 1, topic: "maths", tier: 1, q: "7 + 5 = ?", a: ["12", "11", "13", "14"], hint: "Count on from 7." },
  { id: 2, topic: "maths", tier: 1, q: "14 - 6 = ?", a: ["8", "7", "9", "10"], hint: "Count back from 14." },
  { id: 3, topic: "maths", tier: 1, q: "6 x 3 = ?", a: ["18", "15", "21", "24"], hint: "Three groups of six." },
  { id: 4, topic: "maths", tier: 1, q: "20 / 4 = ?", a: ["5", "4", "6", "8"], hint: "Four groups of five make 20." },
  { id: 5, topic: "maths", tier: 1, q: "9 + 8 = ?", a: ["17", "16", "18", "15"], hint: "9 + 1 = 10, then add 7." },
  { id: 6, topic: "maths", tier: 1, q: "How many sides has a triangle?", a: ["3", "4", "5", "2"], hint: "Tri means three." },
  { id: 7, topic: "maths", tier: 1, q: "25 - 9 = ?", a: ["16", "15", "17", "14"], hint: "Take away 10, then add 1." },
  { id: 8, topic: "maths", tier: 1, q: "4 x 5 = ?", a: ["20", "15", "25", "24"], hint: "Five groups of four." },
  // Maths - tier 2
  { id: 9, topic: "maths", tier: 2, q: "36 + 27 = ?", a: ["63", "53", "62", "73"], hint: "36 + 20 = 56, then add 7." },
  { id: 10, topic: "maths", tier: 2, q: "50 - 18 = ?", a: ["32", "31", "42", "28"], hint: "50 - 20 = 30, then add 2." },
  { id: 11, topic: "maths", tier: 2, q: "7 x 6 = ?", a: ["42", "36", "48", "35"], hint: "Six sevens make 42." },
  { id: 12, topic: "maths", tier: 2, q: "48 / 6 = ?", a: ["8", "7", "9", "6"], hint: "Six eights make 48." },
  { id: 13, topic: "maths", tier: 2, q: "A square has a side of 7 cm. Perimeter?", a: ["28 cm", "14 cm", "35 cm", "49 cm"], hint: "Add all four sides." },
  { id: 14, topic: "maths", tier: 2, q: "How many minutes in half an hour?", a: ["30", "20", "45", "60"], hint: "An hour has 60 minutes." },
  { id: 15, topic: "maths", tier: 2, q: "125 + 48 = ?", a: ["173", "163", "183", "172"], hint: "Add 40 first, then 8." },
  { id: 16, topic: "maths", tier: 2, q: "9 x 8 = ?", a: ["72", "64", "81", "78"], hint: "Eight nines make 72." },
  // Maths - tier 3
  { id: 17, topic: "maths", tier: 3, q: "247 + 138 = ?", a: ["385", "375", "395", "384"], hint: "Add hundreds, tens, then units." },
  { id: 18, topic: "maths", tier: 3, q: "400 - 167 = ?", a: ["233", "243", "237", "333"], hint: "Count up from 167 to 400." },
  { id: 19, topic: "maths", tier: 3, q: "12 x 11 = ?", a: ["132", "122", "142", "121"], hint: "12 x 10, then add another 12." },
  { id: 20, topic: "maths", tier: 3, q: "96 / 8 = ?", a: ["12", "11", "14", "13"], hint: "Eight twelves make 96." },
  { id: 21, topic: "maths", tier: 3, q: "A rectangle is 6 cm by 9 cm. Area?", a: ["54 cm2", "36 cm2", "15 cm2", "63 cm2"], hint: "Length times width." },
  { id: 22, topic: "maths", tier: 3, q: "How many degrees in a right angle?", a: ["90", "45", "180", "360"], hint: "It is a quarter turn." },
  { id: 23, topic: "maths", tier: 3, q: "3.5 + 2.5 = ?", a: ["6", "5.5", "6.5", "5"], hint: "0.5 + 0.5 makes 1." },
  { id: 24, topic: "maths", tier: 3, q: "4 carriages, 28 seats each. Total seats?", a: ["112", "96", "124", "108"], hint: "Four groups of 28." },
  // English - mixed topic mode
  { id: 25, topic: "english", tier: 1, q: "Which word is a noun?", a: ["dog", "quickly", "running", "very"], hint: "A noun is a thing." },
  { id: 26, topic: "english", tier: 1, q: "What is the opposite of 'fast'?", a: ["slow", "quick", "rapid", "speedy"], hint: "Think of a snail." },
  { id: 27, topic: "english", tier: 2, q: "Choose the correct spelling.", a: ["station", "stasion", "staytion", "stachion"], hint: "It ends with -tion." },
  { id: 28, topic: "english", tier: 1, q: "Which word rhymes with 'train'?", a: ["rain", "tree", "book", "star"], hint: "It falls from the sky." },
  { id: 29, topic: "english", tier: 2, q: "How many syllables in 'railway'?", a: ["2", "1", "3", "4"], hint: "rail - way." },
  { id: 30, topic: "english", tier: 2, q: "Which word means the same as 'happy'?", a: ["joyful", "sad", "angry", "tired"], hint: "It means very pleased." },
  { id: 31, topic: "english", tier: 3, q: "Which word is a verb?", a: ["travel", "platform", "ticket", "signal"], hint: "A verb is an action." },
  { id: 32, topic: "english", tier: 3, q: "Finish the phrase: 'Mind the ___'.", a: ["gap", "door", "seat", "clock"], hint: "You hear it on a platform." },
  // General knowledge - mixed topic mode
  { id: 33, topic: "general", tier: 1, q: "How many colours are in a rainbow?", a: ["7", "5", "6", "8"], hint: "Red all the way to violet." },
  { id: 34, topic: "general", tier: 1, q: "Which animal is called the king of the jungle?", a: ["lion", "cow", "tiger", "horse"], hint: "It has a mane." },
  { id: 35, topic: "general", tier: 1, q: "What do bees make?", a: ["honey", "milk", "bread", "wool"], hint: "It is sweet." },
  { id: 36, topic: "general", tier: 2, q: "How many days are in a week?", a: ["7", "5", "10", "12"], hint: "Monday to Sunday." },
  { id: 37, topic: "general", tier: 2, q: "Which planet is known as the Red Planet?", a: ["Mars", "Venus", "Earth", "Jupiter"], hint: "It looks rusty." },
  { id: 38, topic: "general", tier: 3, q: "What is the capital of the UK?", a: ["London", "Paris", "Berlin", "Madrid"], hint: "Big Ben is there." },
  { id: 39, topic: "general", tier: 2, q: "Which season comes after spring?", a: ["summer", "winter", "autumn", "spring"], hint: "The days get warmer." },
  { id: 40, topic: "general", tier: 3, q: "How many legs has a spider?", a: ["8", "6", "4", "10"], hint: "Two more than an insect." },
  // Railway fun - mixed topic mode
  { id: 41, topic: "rail", tier: 1, q: "What do you need to ride a train?", a: ["a ticket", "a helmet", "a net", "a racket"], hint: "You show it at the station." },
  { id: 42, topic: "rail", tier: 1, q: "What colour means stop at a signal?", a: ["red", "green", "blue", "yellow"], hint: "It is the top light." },
  { id: 43, topic: "rail", tier: 2, q: "What is the area between the rails called?", a: ["track", "road", "path", "floor"], hint: "The train wheels run on it." },
  { id: 44, topic: "rail", tier: 2, q: "A train leaves at 3 pm and takes 2 hours. When does it arrive?", a: ["5 pm", "1 pm", "4 pm", "6 pm"], hint: "Count forward two hours." },
  { id: 45, topic: "rail", tier: 2, q: "What sound does a train horn make?", a: ["Hoo hoo!", "Meow!", "Moo!", "Quack!"], hint: "It is a two-tone warning." },
  { id: 46, topic: "rail", tier: 3, q: "Two carriages with 4 wheels each. Wheels in total?", a: ["8", "6", "4", "12"], hint: "Two groups of four." },
  { id: 47, topic: "rail", tier: 3, q: "Which signal aspect means you may go?", a: ["green", "red", "amber", "purple"], hint: "It is the bottom light." },
  { id: 48, topic: "rail", tier: 3, q: "A 120 m train and a 90 m train join up. Length?", a: ["210 m", "180 m", "150 m", "230 m"], hint: "Add the two lengths." },
];

// Varied, stable question identities let the existing saved-history picker
// avoid repeats across stations and replays, including railway word problems.
for (let tier = 1; tier <= 3; tier++) {
  const addQuestion = (key, q, value, hint, unit = '') => {
    const offsets = [0, 1, -1, 3];
    const answers = offsets.map(offset => String(value + offset) + unit);
    QUESTIONS.push({id: 'var-' + tier + '-' + key, topic:'maths', tier, q, a:answers, hint});
  };
  for (let n = 0; n < 24; n++) {
    const passengers = 8 + n * tier;
    const boarding = 2 + (n * 7 % (8 + tier * 4));
    addQuestion('board-'+n, passengers+' passengers. '+boarding+' board. Total?',
      passengers+boarding, 'Add those boarding to the passengers already on the train.');
    const leaving = 1 + n % 7;
    addQuestion('leave-'+n, passengers+' passengers. '+leaving+' leave. How many remain?',
      passengers-leaving, 'Subtract the passengers getting off.');
    const carriages = 2 + n % 5;
    const seats = 4 + Math.floor(n/5) + (tier-1)*5;
    addQuestion('seats-'+n, carriages+' carriages, '+seats+' seats each. Total seats?',
      carriages*seats, 'Multiply the carriages by the seats in each.');
    const groups = 2 + n % 6;
    const each = 3 + Math.floor(n/6) + tier;
    addQuestion('share-'+n, (groups*each)+' tickets shared by '+groups+' groups. Each group gets?',
      each, 'Divide the total number of tickets by the number of groups.');
    const before = 5 + n;
    const after = 3 + n % (tier*6);
    addQuestion('minutes-'+n, 'Travel '+before+' minutes, then '+after+' more. Total time?',
      before+after, 'Add both parts of the journey.', ' min');
    const side = 3 + n;
    addQuestion('shape-'+n, 'Square sign: each side is '+side+' cm. Perimeter?',
      side*4, 'A square has four equal sides. Multiply one side by four.', ' cm');
  }
}

function topicLabel(topic) {
  if (topic === "english") return "ENGLISH";
  if (topic === "general") return "GENERAL KNOWLEDGE";
  if (topic === "rail") return "RAILWAY FUN";
  return "MATHS";
}

function pickQuestion(routeTier, topicMode) {
  let pool;
  if (topicMode === "mixed") {
    pool = QUESTIONS.filter((q) =>
      q.topic === "maths" ? q.tier === routeTier : q.tier <= Math.min(3, routeTier + 1)
    );
  } else {
    pool = QUESTIONS.filter((q) => q.topic === "maths" && q.tier === routeTier);
  }
  if (pool.length === 0) pool = QUESTIONS.filter((q) => q.topic === "maths");

  let fresh = pool.filter((q) => !save.asked.includes(q.id));
  if (fresh.length === 0) {
    save.asked = save.asked.filter((id) => !pool.some((q) => q.id === id));
    fresh = pool;
  }
  const q = fresh[Math.floor(Math.random() * fresh.length)];
  save.asked.push(q.id);
  storeSave();

  const pairs = q.a.map((answer, i) => ({ answer, correct: i === 0 }));
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pairs[i]; pairs[i] = pairs[j]; pairs[j] = tmp;
  }
  return {
    id: q.id,
    topic: q.topic,
    q: q.q,
    hint: q.hint,
    answers: pairs.map((p) => p.answer),
    correct: pairs.findIndex((p) => p.correct),
  };
}
