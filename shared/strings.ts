// Every word on screen, one object per language, same keys.
// {name}, {unit}, {amt}, {day}, {n} are filled in with fill().
import type { BaseLang, Lang, ToolName } from './types.js';
import { withHl } from './types.js';

type Tools = Record<ToolName, string>;

export type Strings = {
  name: string; // the language, in its own script
  wordmark: string;
  placeholder: string;
  send: string;
  mic: string;
  listening: string;
  sending: string;
  stop: string;
  undo: string;
  undone: string;
  speaker: string;
  book: string;
  menu: string;
  close: string;
  helloLine: string;
  helloExample: string;
  greeting: string;
  costPer: string;
  piece: string;
  sellPrice: string;
  savedPer: string;
  perHour: string;
  price: string;
  material: string;
  travel: string;
  labour: string;
  hours: string;
  difficulty: { simple: string; medium: string; heavy: string };
  assumedRate: string;
  dueBy: string;
  advance: string;
  balance: string;
  received: string;
  paidUp: string;
  owes: string;
  cameIn: string;
  spent: string;
  stillOwed: string;
  saved: string;
  today: string;
  upcoming: string;
  customers: string;
  priceList: string;
  monthAccount: string;
  nOrders: string;
  status: { delivered: string; cancelled: string };
  empty: string;
  emptyToday: string;
  sendWa: string;
  photo: string;
  posterWait: string;
  posterSaved: string;
  links: { youtube: string; images: string };
  did: Tools;
  doing: Tools;
  clear: { label: string; ask: string; yes: string; no: string };
  whatCan: string;
  demo: string;
  err: {
    offline: string;
    offlineField: string;
    turn: string;
    retry: string;
    micDenied: string;
    noSpeech: string;
    micFailed: string;
  };
  abilities: { name: string; example: string }[]; // price, order, payment, month, poster, reminder
};

const ORDER: ToolName[] = [
  'save_profile',
  'price_batch',
  'price_service',
  'set_price',
  'add_order',
  'record_payment',
  'update_order',
  'show',
  'make_poster',
  'draft_message',
  'find_tutorial',
  'ask',
  'undo',
];
const tools = (...labels: string[]): Tools =>
  ({ ...Object.fromEntries(ORDER.map((name, i) => [name, labels[i] ?? ''])), manage_plan: labels[4], business_report: labels[7], import_balances: labels[7], repeat_order: labels[4], promotion: labels[8], customer_details: labels[7], set_rates: labels[3], record_expense: labels[7], calculate: labels[11] }) as Tools;
const able = (...pairs: string[]): { name: string; example: string }[] =>
  Array.from({ length: pairs.length / 2 }, (_, i) => ({ name: pairs[i * 2], example: pairs[i * 2 + 1] }));

const hi: Strings = {
  name: 'हिंदी',
  wordmark: 'Boni',
  placeholder: 'बोलिए या लिखिए',
  send: 'भेजें',
  mic: 'बोलिए',
  listening: 'सुन रही हूँ',
  sending: 'भेज रही हूँ',
  stop: 'रुकें',
  undo: 'वापस लें',
  undone: 'वापस ले लिया।',
  speaker: 'जवाब पढ़कर सुनाएँ',
  book: 'बही',
  menu: 'मेन्यू',
  close: 'बंद करें',
  helloLine: 'नमस्ते। अपना नाम, शहर और काम बताइए।',
  helloExample: 'मैं सुनीता, करनाल से। आम का अचार बनाती हूँ।',
  greeting: 'नमस्ते {name} जी।',
  costPer: 'एक {unit} की लागत',
  piece: 'पीस',
  sellPrice: 'बेचने का दाम',
  savedPer: 'हर {unit} पर {amt} बचत',
  perHour: 'घंटे की कमाई {amt}',
  price: 'दाम',
  material: 'सामान',
  travel: 'आना-जाना',
  labour: 'मेहनत',
  hours: '{n} घंटे',
  difficulty: { simple: 'सादा काम', medium: 'बारीक काम', heavy: 'भारी काम' },
  assumedRate: 'घंटे की मेहनत {amt} मानी है। आपका रेट अलग हो तो बताइए।',
  dueBy: '{day} तक',
  advance: 'एडवांस मिला',
  balance: 'बाकी',
  received: 'मिले',
  paidUp: 'पैसे मिल गए',
  owes: '{amt} बाकी',
  cameIn: 'इस महीने आए',
  spent: 'खर्च हुए',
  stillOwed: 'अभी लेने हैं',
  saved: 'बचत',
  today: 'आज',
  upcoming: 'आगे',
  customers: 'ग्राहक',
  priceList: 'दाम सूची',
  monthAccount: 'इस महीने का हिसाब',
  nOrders: '{n} ऑर्डर',
  status: { delivered: 'दे दिया', cancelled: 'रद्द' },
  empty: 'अभी कुछ नहीं लिखा।',
  emptyToday: 'आज कोई काम नहीं।',
  sendWa: 'व्हाट्सऐप पर भेजें',
  photo: 'फ़ोटो',
  posterWait: 'पोस्टर बन रहा है',
  posterSaved: 'पोस्टर फ़ोन में सेव हो गया। व्हाट्सऐप में इसे जोड़कर भेजिए।',
  links: { youtube: 'YouTube पर देखें', images: 'फ़ोटो देखें' },
  did: tools(
    'दुकान लिख ली', 'दाम निकाला', 'दाम निकाला', 'दाम बदला', 'ऑर्डर लिखा', 'पैसे लिखे', 'ऑर्डर बदला',
    'बही से', 'पोस्टर बनाया', 'संदेश लिखा', 'वीडियो ढूँढे', 'पूछा', 'वापस लिया',
  ),
  doing: tools(
    'दुकान लिख रही हूँ', 'दाम निकाल रही हूँ', 'दाम निकाल रही हूँ', 'दाम बदल रही हूँ', 'ऑर्डर लिख रही हूँ',
    'पैसे लिख रही हूँ', 'ऑर्डर बदल रही हूँ', 'बही देख रही हूँ', 'पोस्टर बना रही हूँ', 'संदेश लिख रही हूँ',
    'वीडियो ढूँढ रही हूँ', 'सोच रही हूँ', 'वापस ले रही हूँ',
  ),
  clear: { label: 'सब मिटाएँ', ask: 'ऑर्डर, दाम और हिसाब सब मिट जाएगा। मिटाएँ?', yes: 'हाँ, मिटाएँ', no: 'रहने दें' },
  whatCan: 'आशा क्या-क्या करती है',
  demo: 'डेमो मोड। उदाहरण वाले वाक्य समझती हूँ। खुली बातचीत के लिए Anthropic key जोड़िए।',
  err: {
    offline: 'इंटरनेट नहीं है। आपका लिखा सब यहीं है। नेट आने पर बोलिए।',
    offlineField: 'इंटरनेट नहीं है',
    turn: 'जवाब नहीं आ पाया। एक बार फिर भेजिए।',
    retry: 'फिर भेजें',
    micDenied: 'माइक की इजाज़त नहीं मिली। ब्राउज़र में माइक चालू कीजिए, या लिखकर भेजिए।',
    noSpeech: 'आवाज़ साफ़ नहीं आई। एक बार फिर बोलिए।',
    micFailed: 'अभी आवाज़ नहीं सुन पा रही। लिखकर भेजिए।',
  },
  abilities: able(
    'दाम निकालना', 'आम 400, तेल 180, मसाला 150, जार 470, 40 जार बने, 4 घंटे लगे',
    'ऑर्डर लिखना', 'शर्मा आंटी, 10 जार, शनिवार तक, 200 एडवांस',
    'पैसे लिखना', 'शर्मा आंटी ने 250 दे दिए',
    'महीने का हिसाब', 'इस महीने का हिसाब',
    'पोस्टर बनाना', 'पोस्टर बनाओ',
    'पैसे की याद दिलाना', 'गुप्ता जी को पैसे की याद दिलाओ',
  ),
};

const en: Strings = {
  name: 'English',
  wordmark: 'Boni',
  placeholder: 'Speak or type',
  send: 'Send',
  mic: 'Speak',
  listening: 'Listening',
  sending: 'Sending',
  stop: 'Stop',
  undo: 'Take it back',
  undone: 'Taken back.',
  speaker: 'Read replies aloud',
  book: 'Account book',
  menu: 'Menu',
  close: 'Close',
  helloLine: 'Namaste. Tell me your name, your town and your work.',
  helloExample: 'I am Sunita from Karnal. I make mango pickle.',
  greeting: 'Namaste {name} ji.',
  costPer: 'Cost of one {unit}',
  piece: 'piece',
  sellPrice: 'Selling price',
  savedPer: '{amt} saved on each {unit}',
  perHour: '{amt} earned per hour',
  price: 'Price',
  material: 'Material',
  travel: 'Travel',
  labour: 'Your work',
  hours: '{n} hr',
  difficulty: { simple: 'Simple work', medium: 'Detailed work', heavy: 'Heavy work' },
  assumedRate: 'Counted {amt} an hour for your work. Tell me if your rate is different.',
  dueBy: 'Due {day}',
  advance: 'Advance received',
  balance: 'Balance',
  received: 'Received',
  paidUp: 'Paid in full',
  owes: '{amt} due',
  cameIn: 'Came in this month',
  spent: 'Spent',
  stillOwed: 'Still owed to you',
  saved: 'Saved',
  today: 'Today',
  upcoming: 'Coming up',
  customers: 'Customers',
  priceList: 'Price list',
  monthAccount: "This month's account",
  nOrders: '{n} orders',
  status: { delivered: 'Delivered', cancelled: 'Cancelled' },
  empty: 'Nothing written yet.',
  emptyToday: 'No work due today.',
  sendWa: 'Send on WhatsApp',
  photo: 'Photo',
  posterWait: 'Making the poster',
  posterSaved: 'Poster saved to your phone. Attach it in WhatsApp and send.',
  links: { youtube: 'Watch on YouTube', images: 'See photos' },
  did: tools(
    'Shop saved', 'Price worked out', 'Price worked out', 'Price changed', 'Order written', 'Payment written',
    'Order changed', 'From the book', 'Poster made', 'Message written', 'Videos found', 'Asked', 'Taken back',
  ),
  doing: tools(
    'Saving your shop', 'Working out the price', 'Working out the price', 'Changing the price', 'Writing the order',
    'Writing the payment', 'Changing the order', 'Looking in the book', 'Making the poster', 'Writing the message',
    'Finding videos', 'Thinking', 'Taking it back',
  ),
  clear: { label: 'Clear everything', ask: 'Orders, prices and accounts will all be erased. Clear?', yes: 'Yes, clear', no: 'Keep it' },
  whatCan: 'What Asha can do',
  demo: 'This is a demo. I understand the example sentences. Add an Anthropic key to talk about anything.',
  err: {
    offline: 'No internet. Everything you saved is still here. Speak once you are back online.',
    offlineField: 'No internet',
    turn: 'The reply did not come through. Send it once more.',
    retry: 'Send again',
    micDenied: 'The microphone is blocked. Allow it in the browser, or type your message.',
    noSpeech: 'Could not hear that clearly. Say it once more.',
    micFailed: 'Cannot listen right now. Type your message.',
  },
  abilities: able(
    'Work out a price', 'Mango 400, oil 180, masala 150, jars 470, made 40 jars, took 4 hours',
    'Write an order', 'Sharma aunty, 10 jars, by Saturday, 200 advance',
    'Record a payment', 'Sharma aunty paid 250',
    'Show the month', "This month's account",
    'Make a poster', 'Make a poster',
    'Draft a reminder', 'Remind Gupta ji about the payment',
  ),
};

const mr: Strings = {
  name: 'मराठी',
  wordmark: 'Boni',
  placeholder: 'बोला किंवा लिहा',
  send: 'पाठवा',
  mic: 'बोला',
  listening: 'ऐकते आहे',
  sending: 'पाठवते आहे',
  stop: 'थांबा',
  undo: 'परत घ्या',
  undone: 'परत घेतलं.',
  speaker: 'उत्तर वाचून दाखवा',
  book: 'वही',
  menu: 'मेन्यू',
  close: 'बंद करा',
  helloLine: 'नमस्कार. तुमचं नाव, गाव आणि काम सांगा.',
  helloExample: 'मी सुनीता, करनालची. कैरीचं लोणचं बनवते.',
  greeting: 'नमस्कार {name} ताई.',
  costPer: 'एका {unit}चा खर्च',
  piece: 'नग',
  sellPrice: 'विक्रीचा भाव',
  savedPer: 'प्रत्येक {unit}मागे {amt} उरतात',
  perHour: 'तासाची कमाई {amt}',
  price: 'भाव',
  material: 'सामान',
  travel: 'जाणं-येणं',
  labour: 'मेहनत',
  hours: '{n} तास',
  difficulty: { simple: 'साधं काम', medium: 'बारीक काम', heavy: 'जड काम' },
  assumedRate: 'तासाची मेहनत {amt} धरली आहे. तुमचा दर वेगळा असेल तर सांगा.',
  dueBy: '{day} पर्यंत',
  advance: 'आगाऊ मिळाले',
  balance: 'बाकी',
  received: 'मिळाले',
  paidUp: 'पैसे मिळाले',
  owes: '{amt} बाकी',
  cameIn: 'या महिन्यात आले',
  spent: 'खर्च झाले',
  stillOwed: 'अजून येणं बाकी',
  saved: 'उरले',
  today: 'आज',
  upcoming: 'पुढे',
  customers: 'गिऱ्हाईक',
  priceList: 'भावाची यादी',
  monthAccount: 'या महिन्याचा हिशोब',
  nOrders: '{n} ऑर्डर',
  status: { delivered: 'देऊन झालं', cancelled: 'रद्द' },
  empty: 'अजून काही लिहिलेलं नाही.',
  emptyToday: 'आज काही काम नाही.',
  sendWa: 'व्हॉट्सअ‍ॅपवर पाठवा',
  photo: 'फोटो',
  posterWait: 'पोस्टर बनतंय',
  posterSaved: 'पोस्टर फोनमध्ये सेव्ह झालं. व्हॉट्सअ‍ॅपमध्ये जोडून पाठवा.',
  links: { youtube: 'YouTube वर बघा', images: 'फोटो बघा' },
  did: tools(
    'दुकान लिहिलं', 'भाव काढला', 'भाव काढला', 'भाव बदलला', 'ऑर्डर लिहिली', 'पैसे लिहिले', 'ऑर्डर बदलली',
    'वहीतून', 'पोस्टर बनवलं', 'मेसेज लिहिला', 'व्हिडिओ शोधले', 'विचारलं', 'परत घेतलं',
  ),
  doing: tools(
    'दुकान लिहिते आहे', 'भाव काढते आहे', 'भाव काढते आहे', 'भाव बदलते आहे', 'ऑर्डर लिहिते आहे', 'पैसे लिहिते आहे',
    'ऑर्डर बदलते आहे', 'वही बघते आहे', 'पोस्टर बनवते आहे', 'मेसेज लिहिते आहे', 'व्हिडिओ शोधते आहे',
    'विचार करते आहे', 'परत घेते आहे',
  ),
  clear: { label: 'सगळं पुसा', ask: 'ऑर्डर, भाव आणि हिशोब सगळं पुसलं जाईल. पुसायचं?', yes: 'हो, पुसा', no: 'राहू द्या' },
  whatCan: 'आशा काय काय करते',
  demo: 'डेमो मोड. उदाहरणातली वाक्यं समजतात. मोकळ्या गप्पांसाठी Anthropic key जोडा.',
  err: {
    offline: 'इंटरनेट नाही. तुम्ही लिहिलेलं सगळं इथेच आहे. नेट आल्यावर बोला.',
    offlineField: 'इंटरनेट नाही',
    turn: 'उत्तर आलं नाही. पुन्हा एकदा पाठवा.',
    retry: 'पुन्हा पाठवा',
    micDenied: 'माइकची परवानगी मिळाली नाही. ब्राउझरमध्ये माइक चालू करा, किंवा लिहून पाठवा.',
    noSpeech: 'आवाज नीट आला नाही. पुन्हा एकदा बोला.',
    micFailed: 'आत्ता ऐकू येत नाही. लिहून पाठवा.',
  },
  abilities: able(
    'भाव काढणं', 'कैरी 400, तेल 180, मसाला 150, बरण्या 470, 40 बरण्या झाल्या, 4 तास लागले',
    'ऑर्डर लिहिणं', 'शर्मा काकू, 10 बरण्या, शनिवारपर्यंत, 200 आगाऊ',
    'पैसे लिहिणं', 'शर्मा काकूंनी 250 दिले',
    'महिन्याचा हिशोब', 'या महिन्याचा हिशोब',
    'पोस्टर बनवणं', 'पोस्टर बनवा',
    'पैशाची आठवण करणं', 'गुप्ता जींना पैशाची आठवण करा',
  ),
};

const gu: Strings = {
  name: 'ગુજરાતી',
  wordmark: 'Boni',
  placeholder: 'બોલો કે લખો',
  send: 'મોકલો',
  mic: 'બોલો',
  listening: 'સાંભળું છું',
  sending: 'મોકલું છું',
  stop: 'થોભો',
  undo: 'પાછું લો',
  undone: 'પાછું લઈ લીધું.',
  speaker: 'જવાબ વાંચી સંભળાવો',
  book: 'ચોપડો',
  menu: 'મેનૂ',
  close: 'બંધ કરો',
  helloLine: 'નમસ્તે. તમારું નામ, ગામ અને કામ કહો.',
  helloExample: 'હું સુનીતા, કરનાલથી. કેરીનું અથાણું બનાવું છું.',
  greeting: 'નમસ્તે {name}બેન.',
  costPer: 'એક {unit}નો ખર્ચ',
  piece: 'નંગ',
  sellPrice: 'વેચવાનો ભાવ',
  savedPer: 'દરેક {unit} પર {amt} બચે',
  perHour: 'કલાકની કમાણી {amt}',
  price: 'ભાવ',
  material: 'સામાન',
  travel: 'આવવા-જવાનું',
  labour: 'મહેનત',
  hours: '{n} કલાક',
  difficulty: { simple: 'સાદું કામ', medium: 'ઝીણું કામ', heavy: 'ભારે કામ' },
  assumedRate: 'કલાકની મહેનત {amt} ગણી છે. તમારો ભાવ જુદો હોય તો કહો.',
  dueBy: '{day} સુધીમાં',
  advance: 'એડવાન્સ મળ્યા',
  balance: 'બાકી',
  received: 'મળ્યા',
  paidUp: 'પૈસા મળી ગયા',
  owes: '{amt} બાકી',
  cameIn: 'આ મહિને આવ્યા',
  spent: 'ખર્ચ થયો',
  stillOwed: 'હજી લેવાના બાકી',
  saved: 'બચત',
  today: 'આજે',
  upcoming: 'આગળ',
  customers: 'ગ્રાહકો',
  priceList: 'ભાવની યાદી',
  monthAccount: 'આ મહિનાનો હિસાબ',
  nOrders: '{n} ઓર્ડર',
  status: { delivered: 'આપી દીધું', cancelled: 'રદ' },
  empty: 'હજી કંઈ લખ્યું નથી.',
  emptyToday: 'આજે કોઈ કામ નથી.',
  sendWa: 'વોટ્સએપ પર મોકલો',
  photo: 'ફોટો',
  posterWait: 'પોસ્ટર બને છે',
  posterSaved: 'પોસ્ટર ફોનમાં સેવ થઈ ગયું. વોટ્સએપમાં જોડીને મોકલો.',
  links: { youtube: 'YouTube પર જુઓ', images: 'ફોટા જુઓ' },
  did: tools(
    'દુકાન લખી', 'ભાવ કાઢ્યો', 'ભાવ કાઢ્યો', 'ભાવ બદલ્યો', 'ઓર્ડર લખ્યો', 'પૈસા લખ્યા', 'ઓર્ડર બદલ્યો',
    'ચોપડામાંથી', 'પોસ્ટર બનાવ્યું', 'મેસેજ લખ્યો', 'વીડિયો શોધ્યા', 'પૂછ્યું', 'પાછું લીધું',
  ),
  doing: tools(
    'દુકાન લખું છું', 'ભાવ કાઢું છું', 'ભાવ કાઢું છું', 'ભાવ બદલું છું', 'ઓર્ડર લખું છું', 'પૈસા લખું છું',
    'ઓર્ડર બદલું છું', 'ચોપડો જોઉં છું', 'પોસ્ટર બનાવું છું', 'મેસેજ લખું છું', 'વીડિયો શોધું છું',
    'વિચારું છું', 'પાછું લઉં છું',
  ),
  clear: { label: 'બધું ભૂંસી નાખો', ask: 'ઓર્ડર, ભાવ અને હિસાબ બધું ભૂંસાઈ જશે. ભૂંસવું છે?', yes: 'હા, ભૂંસો', no: 'રહેવા દો' },
  whatCan: 'આશા શું શું કરે છે',
  demo: 'ડેમો મોડ. ઉદાહરણનાં વાક્યો સમજે છે. ખુલ્લી વાતચીત માટે Anthropic key ઉમેરો.',
  err: {
    offline: 'ઇન્ટરનેટ નથી. તમારું લખેલું બધું અહીં જ છે. નેટ આવે ત્યારે બોલો.',
    offlineField: 'ઇન્ટરનેટ નથી',
    turn: 'જવાબ આવ્યો નહીં. ફરી એક વાર મોકલો.',
    retry: 'ફરી મોકલો',
    micDenied: 'માઇકની રજા મળી નથી. બ્રાઉઝરમાં માઇક ચાલુ કરો, અથવા લખીને મોકલો.',
    noSpeech: 'અવાજ બરાબર આવ્યો નહીં. ફરી એક વાર બોલો.',
    micFailed: 'અત્યારે સાંભળી શકાતું નથી. લખીને મોકલો.',
  },
  abilities: able(
    'ભાવ કાઢવો', 'કેરી 400, તેલ 180, મસાલો 150, બરણી 470, 40 બરણી બની, 4 કલાક લાગ્યા',
    'ઓર્ડર લખવો', 'શર્મા આંટી, 10 બરણી, શનિવાર સુધીમાં, 200 એડવાન્સ',
    'પૈસા લખવા', 'શર્મા આંટીએ 250 આપ્યા',
    'મહિનાનો હિસાબ', 'આ મહિનાનો હિસાબ',
    'પોસ્ટર બનાવવું', 'પોસ્ટર બનાવો',
    'પૈસાની યાદ અપાવવી', 'ગુપ્તાજીને પૈસાની યાદ અપાવો',
  ),
};

const pa: Strings = {
  name: 'ਪੰਜਾਬੀ',
  wordmark: 'Boni',
  placeholder: 'ਬੋਲੋ ਜਾਂ ਲਿਖੋ',
  send: 'ਭੇਜੋ',
  mic: 'ਬੋਲੋ',
  listening: 'ਸੁਣ ਰਹੀ ਹਾਂ',
  sending: 'ਭੇਜ ਰਹੀ ਹਾਂ',
  stop: 'ਰੁਕੋ',
  undo: 'ਵਾਪਸ ਲਓ',
  undone: 'ਵਾਪਸ ਲੈ ਲਿਆ।',
  speaker: 'ਜਵਾਬ ਪੜ੍ਹ ਕੇ ਸੁਣਾਓ',
  book: 'ਵਹੀ',
  menu: 'ਮੀਨੂ',
  close: 'ਬੰਦ ਕਰੋ',
  helloLine: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ। ਆਪਣਾ ਨਾਂ, ਸ਼ਹਿਰ ਤੇ ਕੰਮ ਦੱਸੋ।',
  helloExample: 'ਮੈਂ ਸੁਨੀਤਾ, ਕਰਨਾਲ ਤੋਂ। ਅੰਬ ਦਾ ਅਚਾਰ ਬਣਾਉਂਦੀ ਹਾਂ।',
  greeting: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ {name} ਜੀ।',
  costPer: 'ਇੱਕ {unit} ਦੀ ਲਾਗਤ',
  piece: 'ਪੀਸ',
  sellPrice: 'ਵੇਚਣ ਦਾ ਰੇਟ',
  savedPer: 'ਹਰ {unit} ਤੇ {amt} ਬਚਤ',
  perHour: 'ਘੰਟੇ ਦੀ ਕਮਾਈ {amt}',
  price: 'ਰੇਟ',
  material: 'ਸਮਾਨ',
  travel: 'ਆਉਣ-ਜਾਣ',
  labour: 'ਮਿਹਨਤ',
  hours: '{n} ਘੰਟੇ',
  difficulty: { simple: 'ਸਾਦਾ ਕੰਮ', medium: 'ਬਰੀਕ ਕੰਮ', heavy: 'ਭਾਰੀ ਕੰਮ' },
  assumedRate: 'ਘੰਟੇ ਦੀ ਮਿਹਨਤ {amt} ਮੰਨੀ ਹੈ। ਤੁਹਾਡਾ ਰੇਟ ਵੱਖਰਾ ਹੋਵੇ ਤਾਂ ਦੱਸੋ।',
  dueBy: '{day} ਤੱਕ',
  advance: 'ਐਡਵਾਂਸ ਮਿਲਿਆ',
  balance: 'ਬਾਕੀ',
  received: 'ਮਿਲੇ',
  paidUp: 'ਪੈਸੇ ਮਿਲ ਗਏ',
  owes: '{amt} ਬਾਕੀ',
  cameIn: 'ਇਸ ਮਹੀਨੇ ਆਏ',
  spent: 'ਖਰਚ ਹੋਏ',
  stillOwed: 'ਅਜੇ ਲੈਣੇ ਹਨ',
  saved: 'ਬਚਤ',
  today: 'ਅੱਜ',
  upcoming: 'ਅੱਗੇ',
  customers: 'ਗਾਹਕ',
  priceList: 'ਰੇਟ ਲਿਸਟ',
  monthAccount: 'ਇਸ ਮਹੀਨੇ ਦਾ ਹਿਸਾਬ',
  nOrders: '{n} ਆਰਡਰ',
  status: { delivered: 'ਦੇ ਦਿੱਤਾ', cancelled: 'ਰੱਦ' },
  empty: 'ਅਜੇ ਕੁਝ ਨਹੀਂ ਲਿਖਿਆ।',
  emptyToday: 'ਅੱਜ ਕੋਈ ਕੰਮ ਨਹੀਂ।',
  sendWa: 'ਵਟਸਐਪ ਤੇ ਭੇਜੋ',
  photo: 'ਫੋਟੋ',
  posterWait: 'ਪੋਸਟਰ ਬਣ ਰਿਹਾ ਹੈ',
  posterSaved: 'ਪੋਸਟਰ ਫ਼ੋਨ ਵਿੱਚ ਸੇਵ ਹੋ ਗਿਆ। ਵਟਸਐਪ ਵਿੱਚ ਜੋੜ ਕੇ ਭੇਜੋ।',
  links: { youtube: 'YouTube ਤੇ ਵੇਖੋ', images: 'ਫੋਟੋਆਂ ਵੇਖੋ' },
  did: tools(
    'ਦੁਕਾਨ ਲਿਖ ਲਈ', 'ਰੇਟ ਕੱਢਿਆ', 'ਰੇਟ ਕੱਢਿਆ', 'ਰੇਟ ਬਦਲਿਆ', 'ਆਰਡਰ ਲਿਖਿਆ', 'ਪੈਸੇ ਲਿਖੇ', 'ਆਰਡਰ ਬਦਲਿਆ',
    'ਵਹੀ ਵਿੱਚੋਂ', 'ਪੋਸਟਰ ਬਣਾਇਆ', 'ਮੈਸੇਜ ਲਿਖਿਆ', 'ਵੀਡੀਓ ਲੱਭੇ', 'ਪੁੱਛਿਆ', 'ਵਾਪਸ ਲਿਆ',
  ),
  doing: tools(
    'ਦੁਕਾਨ ਲਿਖ ਰਹੀ ਹਾਂ', 'ਰੇਟ ਕੱਢ ਰਹੀ ਹਾਂ', 'ਰੇਟ ਕੱਢ ਰਹੀ ਹਾਂ', 'ਰੇਟ ਬਦਲ ਰਹੀ ਹਾਂ', 'ਆਰਡਰ ਲਿਖ ਰਹੀ ਹਾਂ',
    'ਪੈਸੇ ਲਿਖ ਰਹੀ ਹਾਂ', 'ਆਰਡਰ ਬਦਲ ਰਹੀ ਹਾਂ', 'ਵਹੀ ਵੇਖ ਰਹੀ ਹਾਂ', 'ਪੋਸਟਰ ਬਣਾ ਰਹੀ ਹਾਂ', 'ਮੈਸੇਜ ਲਿਖ ਰਹੀ ਹਾਂ',
    'ਵੀਡੀਓ ਲੱਭ ਰਹੀ ਹਾਂ', 'ਸੋਚ ਰਹੀ ਹਾਂ', 'ਵਾਪਸ ਲੈ ਰਹੀ ਹਾਂ',
  ),
  clear: { label: 'ਸਭ ਮਿਟਾਓ', ask: 'ਆਰਡਰ, ਰੇਟ ਤੇ ਹਿਸਾਬ ਸਭ ਮਿਟ ਜਾਵੇਗਾ। ਮਿਟਾਉਣਾ ਹੈ?', yes: 'ਹਾਂ, ਮਿਟਾਓ', no: 'ਰਹਿਣ ਦਿਓ' },
  whatCan: 'ਆਸ਼ਾ ਕੀ-ਕੀ ਕਰਦੀ ਹੈ',
  demo: 'ਡੈਮੋ ਮੋਡ। ਮਿਸਾਲ ਵਾਲੇ ਵਾਕ ਸਮਝਦੀ ਹਾਂ। ਖੁੱਲ੍ਹੀ ਗੱਲਬਾਤ ਲਈ Anthropic key ਜੋੜੋ।',
  err: {
    offline: 'ਇੰਟਰਨੈੱਟ ਨਹੀਂ ਹੈ। ਤੁਹਾਡਾ ਲਿਖਿਆ ਸਭ ਇੱਥੇ ਹੀ ਹੈ। ਨੈੱਟ ਆਉਣ ਤੇ ਬੋਲੋ।',
    offlineField: 'ਇੰਟਰਨੈੱਟ ਨਹੀਂ ਹੈ',
    turn: 'ਜਵਾਬ ਨਹੀਂ ਆਇਆ। ਇੱਕ ਵਾਰ ਫੇਰ ਭੇਜੋ।',
    retry: 'ਫੇਰ ਭੇਜੋ',
    micDenied: 'ਮਾਈਕ ਦੀ ਇਜਾਜ਼ਤ ਨਹੀਂ ਮਿਲੀ। ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਮਾਈਕ ਚਾਲੂ ਕਰੋ, ਜਾਂ ਲਿਖ ਕੇ ਭੇਜੋ।',
    noSpeech: 'ਆਵਾਜ਼ ਸਾਫ਼ ਨਹੀਂ ਆਈ। ਇੱਕ ਵਾਰ ਫੇਰ ਬੋਲੋ।',
    micFailed: 'ਹੁਣੇ ਸੁਣ ਨਹੀਂ ਪਾ ਰਹੀ। ਲਿਖ ਕੇ ਭੇਜੋ।',
  },
  abilities: able(
    'ਰੇਟ ਕੱਢਣਾ', 'ਅੰਬ 400, ਤੇਲ 180, ਮਸਾਲਾ 150, ਜਾਰ 470, 40 ਜਾਰ ਬਣੇ, 4 ਘੰਟੇ ਲੱਗੇ',
    'ਆਰਡਰ ਲਿਖਣਾ', 'ਸ਼ਰਮਾ ਆਂਟੀ, 10 ਜਾਰ, ਸ਼ਨੀਵਾਰ ਤੱਕ, 200 ਐਡਵਾਂਸ',
    'ਪੈਸੇ ਲਿਖਣਾ', 'ਸ਼ਰਮਾ ਆਂਟੀ ਨੇ 250 ਦੇ ਦਿੱਤੇ',
    'ਮਹੀਨੇ ਦਾ ਹਿਸਾਬ', 'ਇਸ ਮਹੀਨੇ ਦਾ ਹਿਸਾਬ',
    'ਪੋਸਟਰ ਬਣਾਉਣਾ', 'ਪੋਸਟਰ ਬਣਾਓ',
    'ਪੈਸੇ ਯਾਦ ਕਰਾਉਣਾ', 'ਗੁਪਤਾ ਜੀ ਨੂੰ ਪੈਸੇ ਯਾਦ ਕਰਾਓ',
  ),
};

const ta: Strings = {
  name: 'தமிழ்',
  wordmark: 'Boni',
  placeholder: 'பேசுங்க அல்லது எழுதுங்க',
  send: 'அனுப்பு',
  mic: 'பேசுங்க',
  listening: 'கேட்கிறேன்',
  sending: 'அனுப்புகிறேன்',
  stop: 'நிறுத்து',
  undo: 'திரும்ப எடு',
  undone: 'திரும்ப எடுத்தாச்சு.',
  speaker: 'பதிலைப் படித்துக் காட்டு',
  book: 'கணக்கு நோட்டு',
  menu: 'மெனு',
  close: 'மூடு',
  helloLine: 'வணக்கம். உங்க பேர், ஊர், வேலை சொல்லுங்க.',
  helloExample: 'நான் சுனிதா, கர்னால். மாங்காய் ஊறுகாய் போடுறேன்.',
  greeting: 'வணக்கம் {name} அக்கா.',
  costPer: 'ஒரு {unit} செலவு',
  piece: 'பீஸ்',
  sellPrice: 'விற்கும் விலை',
  savedPer: 'ஒரு {unit}-க்கு {amt} மிச்சம்',
  perHour: 'மணிக்கு {amt} வருமானம்',
  price: 'விலை',
  material: 'பொருள்',
  travel: 'போக்குவரத்து',
  labour: 'உழைப்பு',
  hours: '{n} மணி நேரம்',
  difficulty: { simple: 'சாதா வேலை', medium: 'நுணுக்கமான வேலை', heavy: 'கனமான வேலை' },
  assumedRate: 'மணிக்கு {amt} உழைப்பு என்று வைத்திருக்கிறேன். உங்க ரேட் வேறு என்றால் சொல்லுங்க.',
  dueBy: '{day} வரை',
  advance: 'முன்பணம் வந்தது',
  balance: 'பாக்கி',
  received: 'வந்தது',
  paidUp: 'பணம் வந்துவிட்டது',
  owes: '{amt} பாக்கி',
  cameIn: 'இந்த மாதம் வந்தது',
  spent: 'செலவு',
  stillOwed: 'இன்னும் வர வேண்டியது',
  saved: 'மிச்சம்',
  today: 'இன்று',
  upcoming: 'அடுத்து',
  customers: 'வாடிக்கையாளர்கள்',
  priceList: 'விலைப் பட்டியல்',
  monthAccount: 'இந்த மாதக் கணக்கு',
  nOrders: '{n} ஆர்டர்',
  status: { delivered: 'கொடுத்தாச்சு', cancelled: 'ரத்து' },
  empty: 'இன்னும் எதுவும் எழுதவில்லை.',
  emptyToday: 'இன்று வேலை எதுவும் இல்லை.',
  sendWa: 'வாட்ஸ்அப்பில் அனுப்பு',
  photo: 'போட்டோ',
  posterWait: 'போஸ்டர் தயாராகிறது',
  posterSaved: 'போஸ்டர் போனில் சேமிக்கப்பட்டது. வாட்ஸ்அப்பில் இணைத்து அனுப்புங்க.',
  links: { youtube: 'YouTube-ல் பாருங்க', images: 'படங்கள் பாருங்க' },
  did: tools(
    'கடை விவரம் எழுதியாச்சு', 'விலை போட்டாச்சு', 'விலை போட்டாச்சு', 'விலை மாற்றியாச்சு', 'ஆர்டர் எழுதியாச்சு',
    'பணம் எழுதியாச்சு', 'ஆர்டர் மாற்றியாச்சு', 'நோட்டிலிருந்து', 'போஸ்டர் தயார்', 'மெசேஜ் எழுதியாச்சு',
    'வீடியோ கிடைத்தது', 'கேட்டேன்', 'திரும்ப எடுத்தாச்சு',
  ),
  doing: tools(
    'கடை விவரம் எழுதுகிறேன்', 'விலை போடுகிறேன்', 'விலை போடுகிறேன்', 'விலை மாற்றுகிறேன்', 'ஆர்டர் எழுதுகிறேன்',
    'பணம் எழுதுகிறேன்', 'ஆர்டர் மாற்றுகிறேன்', 'நோட்டைப் பார்க்கிறேன்', 'போஸ்டர் செய்கிறேன்', 'மெசேஜ் எழுதுகிறேன்',
    'வீடியோ தேடுகிறேன்', 'யோசிக்கிறேன்', 'திரும்ப எடுக்கிறேன்',
  ),
  clear: { label: 'எல்லாம் அழி', ask: 'ஆர்டர், விலை, கணக்கு எல்லாம் அழிந்துவிடும். அழிக்கவா?', yes: 'ஆமாம், அழி', no: 'வேண்டாம்' },
  whatCan: 'ஆஷா என்னென்ன செய்யும்',
  demo: 'டெமோ மோட். உதாரண வாக்கியங்கள் மட்டும் புரியும். சுதந்திரமாகப் பேச Anthropic key சேருங்க.',
  err: {
    offline: 'இன்டர்நெட் இல்லை. நீங்க எழுதியது எல்லாம் இங்கேயே இருக்கு. நெட் வந்ததும் பேசுங்க.',
    offlineField: 'இன்டர்நெட் இல்லை',
    turn: 'பதில் வரவில்லை. இன்னொரு முறை அனுப்புங்க.',
    retry: 'மறுபடி அனுப்பு',
    micDenied: 'மைக் அனுமதி கிடைக்கவில்லை. பிரவுசரில் மைக்கை ஆன் செய்யுங்க, இல்லை எழுதி அனுப்புங்க.',
    noSpeech: 'குரல் சரியாகக் கேட்கவில்லை. இன்னொரு முறை சொல்லுங்க.',
    micFailed: 'இப்போது கேட்க முடியவில்லை. எழுதி அனுப்புங்க.',
  },
  abilities: able(
    'விலை போடுவது', 'மாங்காய் 400, எண்ணெய் 180, மசாலா 150, ஜார் 470, 40 ஜார் ஆச்சு, 4 மணி நேரம் ஆச்சு',
    'ஆர்டர் எழுதுவது', 'சர்மா ஆன்ட்டி, 10 ஜார், சனிக்கிழமைக்குள், 200 முன்பணம்',
    'பணம் எழுதுவது', 'சர்மா ஆன்ட்டி 250 கொடுத்தாங்க',
    'மாதக் கணக்கு', 'இந்த மாத கணக்கு',
    'போஸ்டர் செய்வது', 'போஸ்டர் செய்',
    'பணம் நினைவூட்டுவது', 'குப்தா ஜிக்கு பணம் நினைவூட்டு',
  ),
};

const te: Strings = {
  name: 'తెలుగు',
  wordmark: 'Boni',
  placeholder: 'చెప్పండి లేదా రాయండి',
  send: 'పంపండి',
  mic: 'మాట్లాడండి',
  listening: 'వింటున్నాను',
  sending: 'పంపుతున్నాను',
  stop: 'ఆపండి',
  undo: 'వెనక్కి తీసుకో',
  undone: 'వెనక్కి తీసుకున్నాను.',
  speaker: 'జవాబు చదివి వినిపించు',
  book: 'ఖాతా పుస్తకం',
  menu: 'మెనూ',
  close: 'మూసేయండి',
  helloLine: 'నమస్తే. మీ పేరు, ఊరు, పని చెప్పండి.',
  helloExample: 'నేను సునీత, కర్నాల్ నుంచి. మామిడి పచ్చడి పెడతాను.',
  greeting: 'నమస్తే {name} గారూ.',
  costPer: 'ఒక {unit} ఖర్చు',
  piece: 'పీస్',
  sellPrice: 'అమ్మే ధర',
  savedPer: 'ఒక్కో {unit} మీద {amt} మిగులు',
  perHour: 'గంటకు {amt} సంపాదన',
  price: 'ధర',
  material: 'సామాను',
  travel: 'రాకపోకలు',
  labour: 'శ్రమ',
  hours: '{n} గంటలు',
  difficulty: { simple: 'సాదా పని', medium: 'నాజూకు పని', heavy: 'బరువైన పని' },
  assumedRate: 'గంటకు {amt} శ్రమ అని వేసుకున్నాను. మీ రేటు వేరే అయితే చెప్పండి.',
  dueBy: '{day} లోపు',
  advance: 'అడ్వాన్స్ వచ్చింది',
  balance: 'బాకీ',
  received: 'వచ్చింది',
  paidUp: 'డబ్బు అందింది',
  owes: '{amt} బాకీ',
  cameIn: 'ఈ నెల వచ్చింది',
  spent: 'ఖర్చు',
  stillOwed: 'ఇంకా రావాల్సింది',
  saved: 'మిగులు',
  today: 'ఈ రోజు',
  upcoming: 'తర్వాత',
  customers: 'కస్టమర్లు',
  priceList: 'ధరల పట్టిక',
  monthAccount: 'ఈ నెల లెక్క',
  nOrders: '{n} ఆర్డర్లు',
  status: { delivered: 'ఇచ్చేశాను', cancelled: 'రద్దు' },
  empty: 'ఇంకా ఏమీ రాయలేదు.',
  emptyToday: 'ఈ రోజు పని ఏమీ లేదు.',
  sendWa: 'వాట్సాప్‌లో పంపండి',
  photo: 'ఫోటో',
  posterWait: 'పోస్టర్ తయారవుతోంది',
  posterSaved: 'పోస్టర్ ఫోన్‌లో సేవ్ అయింది. వాట్సాప్‌లో జత చేసి పంపండి.',
  links: { youtube: 'YouTube లో చూడండి', images: 'ఫోటోలు చూడండి' },
  did: tools(
    'దుకాణం రాశాను', 'ధర కట్టాను', 'ధర కట్టాను', 'ధర మార్చాను', 'ఆర్డర్ రాశాను', 'డబ్బు రాశాను', 'ఆర్డర్ మార్చాను',
    'పుస్తకం నుంచి', 'పోస్టర్ చేశాను', 'మెసేజ్ రాశాను', 'వీడియోలు దొరికాయి', 'అడిగాను', 'వెనక్కి తీసుకున్నాను',
  ),
  doing: tools(
    'దుకాణం రాస్తున్నాను', 'ధర కడుతున్నాను', 'ధర కడుతున్నాను', 'ధర మారుస్తున్నాను', 'ఆర్డర్ రాస్తున్నాను',
    'డబ్బు రాస్తున్నాను', 'ఆర్డర్ మారుస్తున్నాను', 'పుస్తకం చూస్తున్నాను', 'పోస్టర్ చేస్తున్నాను', 'మెసేజ్ రాస్తున్నాను',
    'వీడియోలు వెతుకుతున్నాను', 'ఆలోచిస్తున్నాను', 'వెనక్కి తీసుకుంటున్నాను',
  ),
  clear: { label: 'అన్నీ తుడిచేయండి', ask: 'ఆర్డర్లు, ధరలు, లెక్కలు అన్నీ పోతాయి. తుడిచేయాలా?', yes: 'అవును, తుడిచేయండి', no: 'వద్దు' },
  whatCan: 'ఆశ ఏమేం చేస్తుంది',
  demo: 'డెమో మోడ్. ఉదాహరణ వాక్యాలు మాత్రమే అర్థమవుతాయి. స్వేచ్ఛగా మాట్లాడాలంటే Anthropic key జోడించండి.',
  err: {
    offline: 'ఇంటర్నెట్ లేదు. మీరు రాసినదంతా ఇక్కడే ఉంది. నెట్ వచ్చాక చెప్పండి.',
    offlineField: 'ఇంటర్నెట్ లేదు',
    turn: 'జవాబు రాలేదు. ఇంకోసారి పంపండి.',
    retry: 'మళ్ళీ పంపండి',
    micDenied: 'మైక్ అనుమతి రాలేదు. బ్రౌజర్‌లో మైక్ ఆన్ చేయండి, లేదా రాసి పంపండి.',
    noSpeech: 'మాట సరిగా వినపడలేదు. ఇంకోసారి చెప్పండి.',
    micFailed: 'ఇప్పుడు వినలేకపోతున్నాను. రాసి పంపండి.',
  },
  abilities: able(
    'ధర కట్టడం', 'మామిడి 400, నూనె 180, మసాలా 150, జాడీలు 470, 40 జాడీలు అయ్యాయి, 4 గంటలు పట్టింది',
    'ఆర్డర్ రాయడం', 'శర్మ ఆంటీ, 10 జాడీలు, శనివారం లోపు, 200 అడ్వాన్స్',
    'డబ్బు రాయడం', 'శర్మ ఆంటీ 250 ఇచ్చారు',
    'నెల లెక్క', 'ఈ నెల లెక్క',
    'పోస్టర్ చేయడం', 'పోస్టర్ చేయి',
    'డబ్బు గుర్తు చేయడం', 'గుప్తా గారికి డబ్బు గుర్తు చెయ్యి',
  ),
};

export const STRINGS: Record<Lang, Strings> = withHl({ hi, en, mr, gu, pa, ta, te });

/** ₹40, ₹1,20,000. Indian digit grouping, at most two decimals. */
export function money(n: number): string {
  const v = Number.isFinite(n) ? n : 0;
  return `${v < 0 ? '-' : ''}₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(Math.abs(v))}`;
}

/** fill('हर {unit} पर {amt} बचत', { unit: 'जार', amt: '₹10' }) */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? ''));
}

// Words for the one-column voice screen and the history panel.
export type Ui = {
  history: string;
  monthSaved: string;
  owedLine: string;
  yesterday: string;
  kinds: { price: string; order: string; poster: string; paid: string; booking: string };
  homeAsk: string;
  homeHint: string;
  welcome: string; // the wordmark inside it is set in gradient
  welcomeHint: string;
  micHint: string;
  language: string;
  dark: string;
  total: string;
  customer: string;
  when: string;
  orderNo: string;
  batchProfit: string;
  hourEarn: string;
  priceHint: string;
  video: string;
  opensOn: string;
  whoOwes: string;
  scanPay: string;
  sendHint: string;
  nothingToSend: string;
  sent: string;
  cost: string;
  photoHint: string;
  photoMaking: string;
  photoRemove: string;
};

export const UI: Record<Lang, Ui> = withHl({
  hi: {
    history: 'पिछला काम',
    monthSaved: 'इस महीने की बचत',
    owedLine: 'ग्राहकों से {amt} आने बाकी',
    yesterday: 'कल',
    kinds: { price: 'दाम', order: 'ऑर्डर', poster: 'पोस्टर', paid: 'पैसे मिले', booking: 'बुकिंग' },
    homeAsk: 'आज मैं आपकी क्या मदद करूँ, बताइए।',
    homeHint: 'दाम निकालना, पोस्टर बनाना, या ऑर्डर लिखना। बस बोलिए।',
    welcome: 'नमस्ते, मैं आपकी बिज़नेस साथी हूँ।\nआपका नाम क्या है?',
    welcomeHint: 'बस बोलिए। कुछ लिखना नहीं है।',
    micHint: 'बोलने के लिए माइक दबाइए',
    language: 'भाषा',
    dark: 'गहरा रंग',
    total: 'कुल',
    customer: 'ग्राहक',
    when: 'कब तक',
    orderNo: 'ऑर्डर #{n}',
    batchProfit: 'पूरे बैच का मुनाफ़ा',
    hourEarn: 'एक घंटे की कमाई',
    priceHint: 'दाम बदलना हो तो “ज़्यादा” या “कम” बोलिए।',
    video: 'वीडियो देखें',
    opensOn: '{site} पर खुलेगा',
    whoOwes: 'किससे कितना बाकी',
    scanPay: 'स्कैन करके पेमेंट करें',
    sendHint: 'व्हाट्सऐप पर भेजने के लिए “भेजें” दबाइए।',
    nothingToSend: 'भेजने के लिए अभी कुछ नहीं है। पहले पोस्टर या ऑर्डर बनवाइए।',
    sent: 'व्हाट्सऐप पर भेजा',
    cost: 'लागत {amt}',
    photoHint: 'अब बोलिए, इसका क्या करना है',
    photoMaking: 'फ़ोटो बन रही है',
    photoRemove: 'फ़ोटो हटाएँ',
  },
  en: {
    history: 'Past work',
    monthSaved: 'Saved this month',
    owedLine: '{amt} still to come from customers',
    yesterday: 'Yesterday',
    kinds: { price: 'Price', order: 'Order', poster: 'Poster', paid: 'Money received', booking: 'Booking' },
    homeAsk: 'How can I help you today?',
    homeHint: 'Work out a price, make a poster, or note an order. Say it aloud.',
    welcome: 'Namaste, I am your business Saathi.\nWhat is your name?',
    welcomeHint: 'Say it aloud. There is nothing to type.',
    micHint: 'Press the mic to speak',
    language: 'Language',
    dark: 'Dark theme',
    total: 'Total',
    customer: 'Customer',
    when: 'Due',
    orderNo: 'Order #{n}',
    batchProfit: 'Profit on the whole batch',
    hourEarn: 'Earned per hour',
    priceHint: 'To change the price, say “higher” or “lower”.',
    video: 'Watch videos',
    opensOn: 'Opens on {site}',
    whoOwes: 'Who owes how much',
    scanPay: 'Scan to pay',
    sendHint: 'Press “Send” to share it on WhatsApp.',
    nothingToSend: 'There is nothing to send yet. Ask for a poster or an order first.',
    sent: 'Sent on WhatsApp',
    cost: 'cost {amt}',
    photoHint: 'Now say what to do with it',
    photoMaking: 'Making the photo',
    photoRemove: 'Remove photo',
  },
  mr: {
    history: 'मागचं काम',
    monthSaved: 'या महिन्याची बचत',
    owedLine: 'गिऱ्हाइकांकडून {amt} येणं बाकी',
    yesterday: 'काल',
    kinds: { price: 'भाव', order: 'ऑर्डर', poster: 'पोस्टर', paid: 'पैसे मिळाले', booking: 'बुकिंग' },
    homeAsk: 'आज मी तुमची काय मदत करू, सांगा.',
    homeHint: 'भाव काढणं, पोस्टर बनवणं, किंवा ऑर्डर लिहिणं. फक्त बोला.',
    welcome: 'नमस्कार, मी तुमची व्यवसायातली साथी आहे.\nतुमचं नाव काय?',
    welcomeHint: 'फक्त बोला. काही लिहायचं नाही.',
    micHint: 'बोलायला माइक दाबा',
    language: 'भाषा',
    dark: 'गडद रंग',
    total: 'एकूण',
    customer: 'गिऱ्हाईक',
    when: 'कधीपर्यंत',
    orderNo: 'ऑर्डर #{n}',
    batchProfit: 'पूर्ण बॅचचा नफा',
    hourEarn: 'एका तासाची कमाई',
    priceHint: 'भाव बदलायचा असेल तर “जास्त” किंवा “कमी” म्हणा.',
    video: 'व्हिडिओ पहा',
    opensOn: '{site} वर उघडेल',
    whoOwes: 'कोणाकडून किती बाकी',
    scanPay: 'स्कॅन करून पैसे द्या',
    sendHint: 'व्हॉट्सअ‍ॅपवर पाठवायला “पाठवा” दाबा.',
    nothingToSend: 'पाठवायला अजून काही नाही. आधी पोस्टर किंवा ऑर्डर बनवून घ्या.',
    sent: 'व्हॉट्सअ‍ॅपवर पाठवलं',
    cost: 'खर्च {amt}',
    photoHint: 'आता सांगा, याचं काय करायचं',
    photoMaking: 'फोटो तयार होतोय',
    photoRemove: 'फोटो काढा',
  },
  gu: {
    history: 'પાછલું કામ',
    monthSaved: 'આ મહિનાની બચત',
    owedLine: 'ગ્રાહકો પાસેથી {amt} આવવાના બાકી',
    yesterday: 'ગઈ કાલે',
    kinds: { price: 'ભાવ', order: 'ઓર્ડર', poster: 'પોસ્ટર', paid: 'પૈસા મળ્યા', booking: 'બુકિંગ' },
    homeAsk: 'આજે હું તમારી શું મદદ કરું, કહો.',
    homeHint: 'ભાવ કાઢવો, પોસ્ટર બનાવવું, કે ઓર્ડર લખવો. બસ બોલો.',
    welcome: 'નમસ્તે, હું તમારા ધંધાની સાથી છું.\nતમારું નામ શું છે?',
    welcomeHint: 'બસ બોલો. કંઈ લખવાનું નથી.',
    micHint: 'બોલવા માટે માઇક દબાવો',
    language: 'ભાષા',
    dark: 'ઘેરો રંગ',
    total: 'કુલ',
    customer: 'ગ્રાહક',
    when: 'ક્યાં સુધીમાં',
    orderNo: 'ઓર્ડર #{n}',
    batchProfit: 'આખા બેચનો નફો',
    hourEarn: 'એક કલાકની કમાણી',
    priceHint: 'ભાવ બદલવો હોય તો “વધારે” કે “ઓછો” બોલો.',
    video: 'વીડિયો જુઓ',
    opensOn: '{site} પર ખૂલશે',
    whoOwes: 'કોની પાસે કેટલા બાકી',
    scanPay: 'સ્કેન કરીને પૈસા ચૂકવો',
    sendHint: 'વોટ્સએપ પર મોકલવા “મોકલો” દબાવો.',
    nothingToSend: 'મોકલવા માટે હજી કંઈ નથી. પહેલાં પોસ્ટર કે ઓર્ડર બનાવડાવો.',
    sent: 'વોટ્સએપ પર મોકલ્યું',
    cost: 'ખર્ચ {amt}',
    photoHint: 'હવે બોલો, આનું શું કરવું છે',
    photoMaking: 'ફોટો બની રહ્યો છે',
    photoRemove: 'ફોટો કાઢો',
  },
  pa: {
    history: 'ਪਿਛਲਾ ਕੰਮ',
    monthSaved: 'ਇਸ ਮਹੀਨੇ ਦੀ ਬਚਤ',
    owedLine: 'ਗਾਹਕਾਂ ਤੋਂ {amt} ਆਉਣੇ ਬਾਕੀ',
    yesterday: 'ਕੱਲ੍ਹ',
    kinds: { price: 'ਰੇਟ', order: 'ਆਰਡਰ', poster: 'ਪੋਸਟਰ', paid: 'ਪੈਸੇ ਮਿਲੇ', booking: 'ਬੁਕਿੰਗ' },
    homeAsk: 'ਅੱਜ ਮੈਂ ਤੁਹਾਡੀ ਕੀ ਮਦਦ ਕਰਾਂ, ਦੱਸੋ।',
    homeHint: 'ਰੇਟ ਕੱਢਣਾ, ਪੋਸਟਰ ਬਣਾਉਣਾ, ਜਾਂ ਆਰਡਰ ਲਿਖਣਾ। ਬੱਸ ਬੋਲੋ।',
    welcome: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਮੈਂ ਤੁਹਾਡੇ ਕੰਮ ਦੀ ਸਾਥੀ ਹਾਂ।\nਤੁਹਾਡਾ ਨਾਂ ਕੀ ਹੈ?',
    welcomeHint: 'ਬੱਸ ਬੋਲੋ। ਕੁਝ ਲਿਖਣਾ ਨਹੀਂ ਹੈ।',
    micHint: 'ਬੋਲਣ ਲਈ ਮਾਈਕ ਦਬਾਓ',
    language: 'ਭਾਸ਼ਾ',
    dark: 'ਗੂੜ੍ਹਾ ਰੰਗ',
    total: 'ਕੁੱਲ',
    customer: 'ਗਾਹਕ',
    when: 'ਕਦੋਂ ਤੱਕ',
    orderNo: 'ਆਰਡਰ #{n}',
    batchProfit: 'ਪੂਰੇ ਬੈਚ ਦਾ ਮੁਨਾਫ਼ਾ',
    hourEarn: 'ਇੱਕ ਘੰਟੇ ਦੀ ਕਮਾਈ',
    priceHint: 'ਰੇਟ ਬਦਲਣਾ ਹੋਵੇ ਤਾਂ “ਵੱਧ” ਜਾਂ “ਘੱਟ” ਬੋਲੋ।',
    video: 'ਵੀਡੀਓ ਦੇਖੋ',
    opensOn: '{site} ਤੇ ਖੁੱਲ੍ਹੇਗਾ',
    whoOwes: 'ਕਿਸ ਤੋਂ ਕਿੰਨਾ ਬਾਕੀ',
    scanPay: 'ਸਕੈਨ ਕਰਕੇ ਪੈਸੇ ਦਿਓ',
    sendHint: 'ਵਟਸਐਪ ਤੇ ਭੇਜਣ ਲਈ “ਭੇਜੋ” ਦਬਾਓ।',
    nothingToSend: 'ਭੇਜਣ ਲਈ ਹਾਲੇ ਕੁਝ ਨਹੀਂ ਹੈ। ਪਹਿਲਾਂ ਪੋਸਟਰ ਜਾਂ ਆਰਡਰ ਬਣਵਾਓ।',
    sent: 'ਵਟਸਐਪ ਤੇ ਭੇਜਿਆ',
    cost: 'ਲਾਗਤ {amt}',
    photoHint: 'ਹੁਣ ਬੋਲੋ, ਇਸਦਾ ਕੀ ਕਰਨਾ ਹੈ',
    photoMaking: 'ਫੋਟੋ ਬਣ ਰਹੀ ਹੈ',
    photoRemove: 'ਫੋਟੋ ਹਟਾਓ',
  },
  ta: {
    history: 'முந்தைய வேலை',
    monthSaved: 'இந்த மாத மிச்சம்',
    owedLine: 'வாடிக்கையாளர்களிடம் {amt} வர வேண்டும்',
    yesterday: 'நேற்று',
    kinds: { price: 'விலை', order: 'ஆர்டர்', poster: 'போஸ்டர்', paid: 'பணம் வந்தது', booking: 'புக்கிங்' },
    homeAsk: 'இன்று உங்களுக்கு என்ன உதவி செய்யட்டும், சொல்லுங்கள்.',
    homeHint: 'விலை போடுவது, போஸ்டர் செய்வது, ஆர்டர் எழுதுவது. சொன்னால் போதும்.',
    welcome: 'வணக்கம், நான் உங்கள் தொழில் துணை.\nஉங்க பேர் என்ன?',
    welcomeHint: 'சொன்னால் போதும். எதுவும் எழுத வேண்டாம்.',
    micHint: 'பேச மைக்கை அழுத்துங்க',
    language: 'மொழி',
    dark: 'இருண்ட நிறம்',
    total: 'மொத்தம்',
    customer: 'வாடிக்கையாளர்',
    when: 'எப்போது வரை',
    orderNo: 'ஆர்டர் #{n}',
    batchProfit: 'முழு பேட்ச் லாபம்',
    hourEarn: 'ஒரு மணி நேர வருமானம்',
    priceHint: 'விலையை மாற்ற “அதிகம்” அல்லது “குறைவு” என்று சொல்லுங்க.',
    video: 'வீடியோ பாருங்க',
    opensOn: '{site} இல் திறக்கும்',
    whoOwes: 'யாரிடம் எவ்வளவு பாக்கி',
    scanPay: 'ஸ்கேன் செய்து பணம் செலுத்துங்க',
    sendHint: 'வாட்ஸ்அப்பில் அனுப்ப “அனுப்பு” அழுத்துங்க.',
    nothingToSend: 'அனுப்ப இன்னும் எதுவும் இல்லை. முதலில் போஸ்டர் அல்லது ஆர்டர் கேளுங்க.',
    sent: 'வாட்ஸ்அப்பில் அனுப்பியது',
    cost: 'செலவு {amt}',
    photoHint: 'இப்போது சொல்லுங்க, இதை என்ன செய்யணும்',
    photoMaking: 'போட்டோ தயாராகிறது',
    photoRemove: 'போட்டோவை நீக்கு',
  },
  te: {
    history: 'గత పని',
    monthSaved: 'ఈ నెల మిగులు',
    owedLine: 'కస్టమర్ల నుంచి {amt} రావాలి',
    yesterday: 'నిన్న',
    kinds: { price: 'ధర', order: 'ఆర్డర్', poster: 'పోస్టర్', paid: 'డబ్బు వచ్చింది', booking: 'బుకింగ్' },
    homeAsk: 'ఈ రోజు మీకు ఏం సహాయం చేయాలి, చెప్పండి.',
    homeHint: 'ధర కట్టడం, పోస్టర్ చేయడం, లేదా ఆర్డర్ రాయడం. చెప్పండి చాలు.',
    welcome: 'నమస్తే, నేను మీ వ్యాపార తోడు.\nమీ పేరు ఏమిటి?',
    welcomeHint: 'చెప్పండి చాలు. ఏమీ రాయాల్సిన పని లేదు.',
    micHint: 'మాట్లాడటానికి మైక్ నొక్కండి',
    language: 'భాష',
    dark: 'ముదురు రంగు',
    total: 'మొత్తం',
    customer: 'కస్టమర్',
    when: 'ఎప్పటిలోపు',
    orderNo: 'ఆర్డర్ #{n}',
    batchProfit: 'మొత్తం బ్యాచ్ లాభం',
    hourEarn: 'గంటకు సంపాదన',
    priceHint: 'ధర మార్చాలంటే “ఎక్కువ” లేదా “తక్కువ” అనండి.',
    video: 'వీడియోలు చూడండి',
    opensOn: '{site} లో తెరుచుకుంటుంది',
    whoOwes: 'ఎవరి దగ్గర ఎంత బాకీ',
    scanPay: 'స్కాన్ చేసి డబ్బు కట్టండి',
    sendHint: 'వాట్సాప్‌లో పంపడానికి “పంపండి” నొక్కండి.',
    nothingToSend: 'పంపడానికి ఇంకా ఏమీ లేదు. ముందు పోస్టర్ లేదా ఆర్డర్ చేయించండి.',
    sent: 'వాట్సాప్‌లో పంపాను',
    cost: 'ఖర్చు {amt}',
    photoHint: 'ఇప్పుడు చెప్పండి, దీన్ని ఏం చేయాలి',
    photoMaking: 'ఫోటో తయారవుతోంది',
    photoRemove: 'ఫోటో తీసేయండి',
  },
});

function review(yes: string, no: string, ask: string, cancelled: string, failed: string, total: string, remove: string, replay: string, saved: string) {
  return { yes, no, ask, cancelled, failed, total, remove, replay, saved };
}

export const REVIEW = withHl({
  en: review('Yes', 'No', 'Is that right?', 'Nothing saved. Tell me what to change.', 'Couldn’t save. Your phone may be full. Free some space and open the app again.', 'Total', 'Remove', 'Play again', 'Saved.'),
  hi: review('हाँ', 'नहीं', 'सही है?', 'नहीं लिखा। क्या बदलना है?', 'सेव नहीं हुआ। फ़ोन में जगह जाँचकर ऐप फिर खोलें।', 'कुल', 'हटाएँ', 'फिर सुनें', 'लिख लिया।'),
  mr: review('हो', 'नाही', 'बरोबर आहे का?', 'नोंद केली नाही. काय बदलायचं?', 'नोंद झाली नाही. जागा तपासून ॲप पुन्हा उघडा.', 'एकूण', 'काढा', 'पुन्हा ऐका', 'नोंद केली.'),
  gu: review('હા', 'ના', 'બરાબર છે?', 'લખ્યું નથી. શું બદલવું છે?', 'સાચવી શકાયું નહીં. જગ્યા તપાસીને ફરી ઍપ ખોલો.', 'કુલ', 'કાઢો', 'ફરી સાંભળો', 'લખી લીધું.'),
  pa: review('ਹਾਂ', 'ਨਹੀਂ', 'ਸਹੀ ਹੈ?', 'ਨਹੀਂ ਲਿਖਿਆ। ਕੀ ਬਦਲਣਾ ਹੈ?', 'ਸੇਵ ਨਹੀਂ ਹੋਇਆ। ਜਗ੍ਹਾ ਵੇਖ ਕੇ ਐਪ ਮੁੜ ਖੋਲ੍ਹੋ।', 'ਕੁੱਲ', 'ਹਟਾਓ', 'ਫਿਰ ਸੁਣੋ', 'ਲਿਖ ਲਿਆ।'),
  ta: review('ஆம்', 'இல்லை', 'சரியா?', 'சேமிக்கவில்லை. எதை மாற்ற வேண்டும்?', 'சேமிக்க முடியவில்லை. இடத்தைச் சரிபார்த்து மீண்டும் திறக்கவும்.', 'மொத்தம்', 'நீக்கு', 'மீண்டும் கேளுங்கள்', 'சேமித்தேன்.'),
  te: review('అవును', 'కాదు', 'సరేనా?', 'రాయలేదు. ఏం మార్చాలి?', 'సేవ్ కాలేదు. ఖాళీ చూసి మళ్లీ యాప్ తెరవండి.', 'మొత్తం', 'తొలగించు', 'మళ్లీ వినండి', 'రాసుకున్నాను.'),
} satisfies Record<BaseLang, ReturnType<typeof review>>);

export const CASH: Record<Lang, string> = withHl({ en: 'Cash', hi: 'नकद', mr: 'रोख', gu: 'રોકડ', pa: 'ਨਕਦ', ta: 'ரொக்கம்', te: 'నగదు' });
export const LEAVE_DEMO: Record<Lang, string> = withHl({
  en: 'Leave the demo and go back to my book', hi: 'डेमो छोड़कर मेरी बही पर जाएँ', mr: 'डेमो सोडून माझ्या वहीवर जा',
  gu: 'ડેમો છોડીને મારી ચોપડી પર જાઓ', pa: 'ਡੈਮੋ ਛੱਡ ਕੇ ਮੇਰੀ ਬਹੀ ਤੇ ਜਾਓ', ta: 'மாதிரியை விட்டு என் கணக்குக்குச் செல்', te: 'డెమో మూసి నా ఖాతాకు వెళ్ళు',
});

export function methodLabel(method: 'cash' | 'upi' | undefined, lang: Lang) {
  return method === 'cash' ? CASH[lang] : method === 'upi' ? 'UPI' : '';
}

export const ACTIVITY = withHl({
  en: { reversed: 'Taken back', log: 'What changed', details: 'Customer details', vision: 'I couldn’t read the photo. Please say what it contains.' },
  hi: { reversed: 'एंट्री वापस ली', log: 'बही में बदलाव', details: 'ग्राहक की जानकारी', vision: 'फ़ोटो पढ़ नहीं पाई। इसमें क्या लिखा है, बता दें?' },
  mr: { reversed: 'नोंद मागे घेतली', log: 'नोंदीतील बदल', details: 'ग्राहकाची माहिती', vision: 'फोटो वाचता आला नाही. काय लिहिलंय ते सांगाल?' },
  gu: { reversed: 'નોંધ પાછી લીધી', log: 'ફેરફારો', details: 'ગ્રાહકની માહિતી', vision: 'ફોટો વાંચી શકી નહીં. શું લખ્યું છે તે કહેશો?' },
  pa: { reversed: 'ਐਂਟਰੀ ਵਾਪਸ ਲਈ', log: 'ਬਦਲਾਅ', details: 'ਗਾਹਕ ਦੀ ਜਾਣਕਾਰੀ', vision: 'ਫੋਟੋ ਪੜ੍ਹ ਨਹੀਂ ਸਕੀ। ਕੀ ਲਿਖਿਆ ਹੈ ਦੱਸੋਗੇ?' },
  ta: { reversed: 'பதிவு திரும்பப் பெறப்பட்டது', log: 'மாற்றங்கள்', details: 'வாடிக்கையாளர் விவரங்கள்', vision: 'படத்தைப் படிக்க முடியவில்லை. என்ன எழுதியிருக்கிறது என்று சொல்ல முடியுமா?' },
  te: { reversed: 'నమోదు వెనక్కి తీసుకున్నాను', log: 'మార్పులు', details: 'కస్టమర్ వివరాలు', vision: 'ఫోటో చదవలేకపోయాను. ఏమి రాసి ఉందో చెబుతారా?' },
} satisfies Record<BaseLang, { reversed: string; log: string; details: string; vision: string }>);

function business(refund: string, progress: string, ready: string, estimate: string, repeat: string, pause: string, receipt: string, shopping: string, discount: string, until: string, priceCheck: string, later: string, ok: string, weekly: string, fee: string, call: string, end: string, assistant: string, kept: string, returned: string, settle: string, other: string, setup: string, reminder: string, check: string, slot: string, deadline: string) {
  return { refund, progress, ready, estimate, repeat, pause, receipt, shopping, discount, until, priceCheck, later, ok, weekly, fee, call, end, assistant, kept, returned, settle, other, setup, reminder, check, slot, deadline };
}

export const BUSINESS: Record<Lang, ReturnType<typeof business>> = withHl({
  en: business('Refund due','Delivered','Ready','Estimate','Monthly','Pause','Receipt','Shopping list','Offer','Until','Check this amount','Later','Got it','This week','Demo fee','Start call','End call','Assistant','Kept','Returned','Did you keep the advance or give it back?','Not said','Check your rates','Draft reminder','Check the name, date and amount.','Appointment','Deadline'),
  hi: business('वापस देना है','दिए','तैयार','अनुमान','हर महीने','रोकें','रसीद','खरीदारी की सूची','छूट','तक','रकम जाँच लें','बाद में','ठीक है','इस हफ़्ते','डेमो शुल्क','कॉल करें','कॉल बंद करें','सहायक','रखा','लौटाया','एडवांस रखा या लौटाया?','तरीका नहीं बताया','दाम जाँच लें','याद दिलाएँ','नाम, तारीख और रकम जाँच लें।','समय लेकर','तारीख तक'),
  mr: business('परत द्यायचे','दिले','तयार','अंदाज','दर महिना','थांबा','पावती','खरेदीची यादी','सवलत','पर्यंत','रक्कम तपासा','नंतर','ठीक आहे','या आठवड्यात','डेमो शुल्क','कॉल करा','कॉल बंद करा','सहायक','ठेवले','परत केले','आगाऊ रक्कम ठेवली की परत केली?','तपशील नाही','दर तपासा','आठवण करा','नाव, तारीख आणि रक्कम तपासा.','वेळ ठरवून','मुदत'),
  gu: business('પાછા આપવાના','આપ્યા','તૈયાર','અંદાજ','દર મહિને','રોકો','રસીદ','ખરીદીની યાદી','છૂટ','સુધી','રકમ તપાસો','પછી','ઠીક છે','આ અઠવાડિયે','ડેમો ફી','કૉલ કરો','કૉલ બંધ કરો','સહાયક','રાખ્યા','પાછા આપ્યા','એડવાન્સ રાખ્યા કે પાછા આપ્યા?','અજ્ઞાત','ભાવ તપાસો','યાદ અપાવો','નામ, તારીખ અને રકમ તપાસો.','સમય લઈને','મુદત'),
  pa: business('ਵਾਪਸ ਦੇਣੇ','ਦਿੱਤੇ','ਤਿਆਰ','ਅੰਦਾਜ਼ਾ','ਹਰ ਮਹੀਨੇ','ਰੋਕੋ','ਰਸੀਦ','ਖਰੀਦਦਾਰੀ ਸੂਚੀ','ਛੋਟ','ਤੱਕ','ਰਕਮ ਵੇਖੋ','ਬਾਅਦ ਵਿੱਚ','ਠੀਕ ਹੈ','ਇਸ ਹਫ਼ਤੇ','ਡੈਮੋ ਫੀਸ','ਕਾਲ ਕਰੋ','ਕਾਲ ਬੰਦ ਕਰੋ','ਸਹਾਇਕ','ਰੱਖਿਆ','ਵਾਪਸ ਕੀਤਾ','ਪੇਸ਼ਗੀ ਰੱਖੀ ਜਾਂ ਵਾਪਸ ਕੀਤੀ?','ਅਣਦੱਸਿਆ','ਰੇਟ ਵੇਖੋ','ਯਾਦ ਕਰਾਓ','ਨਾਮ, ਤਾਰੀਖ ਅਤੇ ਰਕਮ ਵੇਖੋ।','ਸਮਾਂ ਲੈ ਕੇ','ਮਿਆਦ'),
  ta: business('திருப்பித் தர வேண்டியது','கொடுத்தது','தயார்','மதிப்பீடு','மாதந்தோறும்','இடைநிறுத்து','ரசீது','வாங்க வேண்டியவை','தள்ளுபடி','வரை','தொகையைச் சரிபார்க்கவும்','பிறகு','சரி','இந்த வாரம்','மாதிரி கட்டணம்','அழைக்கவும்','அழைப்பை முடி','உதவியாளர்','வைத்தேன்','திருப்பினேன்','முன்பணத்தை வைத்தீர்களா திருப்பினீர்களா?','குறிப்பிடவில்லை','விலையைப் பாருங்கள்','நினைவூட்டு','பெயர், தேதி, தொகையைச் சரிபார்க்கவும்.','முன்பதிவு','கெடு'),
  te: business('తిరిగి ఇవ్వాలి','ఇచ్చినవి','సిద్ధం','అంచనా','ప్రతి నెల','ఆపండి','రసీదు','కొనాల్సినవి','తగ్గింపు','వరకు','మొత్తం చూడండి','తర్వాత','సరే','ఈ వారం','డెమో రుసుము','కాల్ చేయండి','కాల్ ముగించండి','సహాయకుడు','ఉంచాను','తిరిగి ఇచ్చాను','అడ్వాన్స్ ఉంచారా తిరిగి ఇచ్చారా?','తెలియదు','ధరలు చూడండి','గుర్తు చేయండి','పేరు, తేదీ, మొత్తం చూడండి.','అపాయింట్మెంట్','గడువు'),
});

function personal(female:string,male:string,respectful:string,casual:string,intro:string,rate:string,batch:string,visit:string,monthly:string,upi:string,paid:string,choose:string,check:string) {
  return {female,male,respectful,casual,intro,rate,batch,visit,monthly,upi,paid,choose,check};
}
export const PERSONAL:Record<Lang,ReturnType<typeof personal>> = withHl({
  en:personal('Asha','Ravi','Respectful','Casual','Hello, I’m {name}. Tell me your name, town and work.','What’s the first service and its rate?','What did your last batch cost and how many did you make?','What do you charge for a visit?','Who pays you monthly and how much?','Want your UPI QR on it? Tell me your UPI ID.','This is only a demo. No money was taken.','Which customer?','Please check'),
  hi:personal('आशा','रवि','आप','तुम','नमस्ते, मैं {name} हूँ। अपना नाम, शहर और काम बताइए।','पहली सेवा और उसका दाम बताइए।','पिछली बार कितने बने और कितना खर्च आया?','घर जाने का कितना लेती हैं?','हर महीने कौन कितना देता है?','क्यूआर लगाना है तो अपना यूपीआई आईडी बताइए।','सिर्फ़ डेमो है। कोई पैसे नहीं कटे।','कौन से ग्राहक?','ज़रा देखो'),
  mr:personal('आशा','रवी','तुम्ही','तू','नमस्कार, मी {name}. तुमचं नाव, शहर आणि काम सांगा.','पहिली सेवा आणि दर सांगा.','किती बनले आणि किती खर्च आला?','भेटीचे किती घेता?','दर महिन्याला कोण किती देते?','क्यूआरसाठी यूपीआय आयडी सांगा.','फक्त डेमो. पैसे घेतले नाहीत.','कोणते ग्राहक?','जरा पाहा'),
  gu:personal('આશા','રવિ','તમે','તું','નમસ્તે, હું {name}. નામ, શહેર અને કામ કહો.','પહેલી સેવા અને ભાવ કહો.','કેટલા બન્યા અને કેટલો ખર્ચ થયો?','મુલાકાતના કેટલા લો છો?','દર મહિને કોણ કેટલા આપે છે?','ક્યુઆર માટે યુપીઆઈ આઈડી કહો.','ફક્ત ડેમો. પૈસા લીધા નથી.','કયા ગ્રાહક?','જરા જુઓ'),
  pa:personal('ਆਸ਼ਾ','ਰਵੀ','ਤੁਸੀਂ','ਤੂੰ','ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ, ਮੈਂ {name} ਹਾਂ। ਨਾਂ, ਸ਼ਹਿਰ ਤੇ ਕੰਮ ਦੱਸੋ।','ਪਹਿਲੀ ਸੇਵਾ ਤੇ ਰੇਟ ਦੱਸੋ।','ਕਿੰਨੇ ਬਣੇ ਤੇ ਕਿੰਨਾ ਖਰਚਾ ਆਇਆ?','ਫੇਰੀ ਦੇ ਕਿੰਨੇ ਲੈਂਦੇ ਹੋ?','ਹਰ ਮਹੀਨੇ ਕੌਣ ਕਿੰਨੇ ਦਿੰਦਾ ਹੈ?','ਕਿਊਆਰ ਲਈ ਯੂਪੀਆਈ ਆਈਡੀ ਦੱਸੋ।','ਸਿਰਫ਼ ਡੈਮੋ। ਪੈਸੇ ਨਹੀਂ ਲਏ।','ਕਿਹੜੇ ਗਾਹਕ?','ਜ਼ਰਾ ਦੇਖੋ'),
  ta:personal('ஆஷா','ரவி','மரியாதை','இயல்பு','வணக்கம், நான் {name}. பெயர், ஊர், தொழில் சொல்லுங்கள்.','முதல் சேவையும் விலையும் சொல்லுங்கள்.','எத்தனை செய்தீர்கள், செலவு எவ்வளவு?','வீட்டிற்கு வர எவ்வளவு?','மாதம் யார் எவ்வளவு தருகிறார்கள்?','க்யூஆருக்கு யூபிஐ ஐடி சொல்லுங்கள்.','மாதிரி மட்டும். பணம் எடுக்கவில்லை.','எந்த வாடிக்கையாளர்?','சரி பாருங்கள்'),
  te:personal('ఆశ','రవి','గౌరవంగా','సరదాగా','నమస్తే, నేను {name}. పేరు, ఊరు, పని చెప్పండి.','మొదటి సేవ, ధర చెప్పండి.','ఎన్ని చేశారు, ఖర్చు ఎంత?','ఇంటికి రావడానికి ఎంత?','నెలకు ఎవరు ఎంత ఇస్తారు?','క్యూఆర్ కోసం యూపీఐ ఐడీ చెప్పండి.','డెమో మాత్రమే. డబ్బు తీసుకోలేదు.','ఏ వినియోగదారు?','ఒకసారి చూడండి')
});

/** The name over each ready-made shop, where the shops are listed. */
export const SHOP_NAMES: Record<Lang, Record<'rita' | 'rekha' | 'sunita', string>> = withHl({
  hi: { rita: 'रीता ब्यूटी पार्लर', rekha: 'रेखा टेलर्स', sunita: 'सुनीता अचार' },
  en: { rita: 'Rita Beauty Parlour', rekha: 'Rekha Tailors', sunita: 'Sunita Achaar' },
  mr: { rita: 'रीता ब्युटी पार्लर', rekha: 'रेखा टेलर्स', sunita: 'सुनीता लोणची' },
  gu: { rita: 'રીતા બ્યુટી પાર્લર', rekha: 'રેખા ટેલર્સ', sunita: 'સુનીતા અથાણાં' },
  pa: { rita: 'ਰੀਤਾ ਬਿਊਟੀ ਪਾਰਲਰ', rekha: 'ਰੇਖਾ ਟੇਲਰਜ਼', sunita: 'ਸੁਨੀਤਾ ਅਚਾਰ' },
  ta: { rita: 'ரீட்டா பியூட்டி பார்லர்', rekha: 'ரேகா டெய்லர்ஸ்', sunita: 'சுனிதா ஊறுகாய்' },
  te: { rita: 'రీటా బ్యూటీ పార్లర్', rekha: 'రేఖ టైలర్స్', sunita: 'సునీత ఊరగాయలు' },
});

/** The card that opens an empty book, to show how a new owner starts. */
export const NEW_SHOP: Record<Lang, { title: string; sub: string }> = withHl({
  en: { title: 'New shop', sub: 'Start from the first hello' }, hi: { title: 'नई दुकान', sub: 'पहली नमस्ते से शुरू' }, mr: { title: 'नवीन दुकान', sub: 'पहिल्या नमस्कारापासून' }, gu: { title: 'નવી દુકાન', sub: 'પહેલા નમસ્તેથી શરૂ' },
  pa: { title: 'ਨਵੀਂ ਦੁਕਾਨ', sub: 'ਪਹਿਲੀ ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਤੋਂ ਸ਼ੁਰੂ' }, ta: { title: 'புதிய கடை', sub: 'முதல் வணக்கத்திலிருந்து' }, te: { title: 'కొత్త దుకాణం', sub: 'మొదటి నమస్తే నుండి' },
});
NEW_SHOP.hl = { title: 'Nayi dukaan', sub: 'Pehli namaste se shuru' };

/** The settings row that lists the ready-made shops and opens one. */
export const SWITCH_SHOP: Record<Lang, string> = withHl({
  en: 'Switch shop', hi: 'दुकान बदलें', mr: 'दुकान बदला', gu: 'દુકાન બદલો', pa: 'ਦੁਕਾਨ ਬਦਲੋ', ta: 'கடையை மாற்று', te: 'దుకాణం మార్చండి',
});

export const OPTIONS: Record<Lang,{pay:string;payNow:string;thanks:string;lock:string;unlock:string;wrong:string;cost:string;again:string;demo:string;total:string}> = withHl({
 en:{payNow:'Pay',thanks:'Thank you.',pay:'Try a payment',lock:'6-digit PIN to lock the screen',unlock:'Unlock',wrong:'Check your PIN',cost:'Per visit',again:'Confirm PIN',demo:'Demo',total:'What is the new total?'},
 hi:{payNow:'भुगतान करें',thanks:'शुक्रिया जी।',pay:'भुगतान आज़माएँ',lock:'स्क्रीन लॉक के लिए 6 अंकों का पिन',unlock:'खोलें',wrong:'पिन जाँचें',cost:'प्रति विज़िट',again:'पिन फिर लिखें',demo:'डेमो',total:'अब कुल कितना लेना है?'},
 mr:{payNow:'पैसे भरा',thanks:'धन्यवाद.',pay:'पेमेंट पाहा',lock:'स्क्रीन लॉकसाठी 6 अंकी पिन',unlock:'उघडा',wrong:'पिन तपासा',cost:'प्रति भेट',again:'पिन पुन्हा लिहा',demo:'डेमो',total:'आता एकूण किती घ्यायचे?'},
 gu:{payNow:'ચુકવણી કરો',thanks:'આભાર.',pay:'ચુકવણી અજમાવો',lock:'સ્ક્રીન લૉક માટે 6 અંકનો પિન',unlock:'ખોલો',wrong:'પિન તપાસો',cost:'મુલાકાત દીઠ',again:'પિન ફરી લખો',demo:'ડેમો',total:'હવે કુલ કેટલું લેવાનું?'},
 pa:{payNow:'ਭੁਗਤਾਨ ਕਰੋ',thanks:'ਸ਼ੁਕਰੀਆ ਜੀ।',pay:'ਭੁਗਤਾਨ ਅਜ਼ਮਾਓ',lock:'ਸਕਰੀਨ ਲਾਕ ਲਈ 6 ਅੰਕਾਂ ਦਾ ਪਿੰਨ',unlock:'ਖੋਲ੍ਹੋ',wrong:'ਪਿੰਨ ਜਾਂਚੋ',cost:'ਹਰ ਫੇਰੀ',again:'ਪਿੰਨ ਦੁਬਾਰਾ ਲਿਖੋ',demo:'ਡੈਮੋ',total:'ਹੁਣ ਕੁੱਲ ਕਿੰਨੇ ਲੈਣੇ ਹਨ?'},
 ta:{payNow:'பணம் செலுத்து',thanks:'நன்றி.',pay:'கட்டணத்தை முயலவும்',lock:'திரையைப் பூட்ட 6 இலக்க எண்',unlock:'திற',wrong:'எண்ணைச் சரிபார்க்கவும்',cost:'ஒரு வருகைக்கு',again:'மீண்டும் உள்ளிடவும்',demo:'மாதிரி',total:'இப்போது மொத்தம் எவ்வளவு?'},
 te:{payNow:'చెల్లించండి',thanks:'ధన్యవాదాలు.',pay:'చెల్లింపు ప్రయత్నించండి',lock:'స్క్రీన్ లాక్ కోసం 6 అంకెల పిన్',unlock:'తెరవండి',wrong:'పిన్ తనిఖీ చేయండి',cost:'సందర్శనకు',again:'పిన్ మళ్ళీ ఇవ్వండి',demo:'డెమో',total:'ఇప్పుడు మొత్తం ఎంత తీసుకోవాలి?'}
});OPTIONS.hl = { payNow:'Pay karein', thanks:'Shukriya ji.', pay:'Payment try karein', lock:'Screen lock ke liye 6 digit PIN', unlock:'Kholein', wrong:'PIN check karein', cost:'Har visit', again:'PIN dobara daalein', demo:'Demo', total:'Ab total kitna lena hai?' };


// Whole sentences for reminders and the change log, so the screen reads like a person wrote it.
type Say = { stop: string; pay: string; give: string; inDays: string; owes: string; owesFor: string; left: string; monthly: string; week: string; costly: string; festival: string; spent: string; removed: string };
export const SAY: Record<Lang, Say> = withHl({
  en: { stop: '. ', pay: 'Please send {amt}', give: '{who}’s {item} is due {when}', inDays: 'in {n} days', owes: '{who} still owes {amt}', owesFor: '{who} still owes {amt} for {item}', left: '{amt} still to collect',
    monthly: '{n} monthly customers still owe {amt}', week: 'This week you did {n} jobs, received {got} and saved {net}',
    costly: '{item} sells for {price} but costs {cost} to make', festival: '{name} falls on {day}', spent: 'You have spent {amt} this month',
    removed: '{who}’s {item} was taken off' },
  hi: { stop: '। ', pay: '{amt} भेज दीजिए', give: '{who} का {item} {when} देना है', inDays: '{n} दिन में', owes: '{who} से {amt} लेने बाकी हैं', owesFor: '{who} से {item} के {amt} लेने बाकी हैं', left: '{amt} लेने बाकी',
    monthly: 'हर महीने वाले {n} ग्राहकों से {amt} लेने बाकी हैं', week: 'इस हफ़्ते {n} काम हुए, {got} मिले और {net} बचे',
    costly: '{item} {price} में बिकता है, पर बनाने में {cost} लगते हैं', festival: '{name} {day} को है', spent: 'इस महीने {amt} खर्च हुए',
    removed: '{who} का {item} हटा दिया' },
  mr: { stop: '. ', pay: '{amt} पाठवा', give: '{who} यांचं {item} {when} द्यायचं आहे', inDays: '{n} दिवसांत', owes: '{who} यांच्याकडून {amt} येणं बाकी', owesFor: '{who} यांच्याकडून {item}चे {amt} येणं बाकी', left: '{amt} येणं बाकी',
    monthly: 'दर महिन्याच्या {n} ग्राहकांकडून {amt} येणं बाकी', week: 'या आठवड्यात {n} कामं झाली, {got} मिळाले आणि {net} वाचले',
    costly: '{item} {price}ला विकता, पण बनवायला {cost} लागतात', festival: '{name} {day} रोजी आहे', spent: 'या महिन्यात {amt} खर्च झाले',
    removed: '{who} यांचं {item} काढलं' },
  gu: { stop: '. ', pay: '{amt} મોકલી દો', give: '{who}નું {item} {when} આપવાનું છે', inDays: '{n} દિવસમાં', owes: '{who} પાસેથી {amt} લેવાના બાકી', owesFor: '{who} પાસેથી {item}ના {amt} લેવાના બાકી', left: '{amt} લેવાના બાકી',
    monthly: 'દર મહિનાના {n} ગ્રાહકો પાસેથી {amt} લેવાના બાકી', week: 'આ અઠવાડિયે {n} કામ થયાં, {got} મળ્યા અને {net} બચ્યા',
    costly: '{item} {price}માં વેચાય છે, પણ બનાવવામાં {cost} થાય છે', festival: '{name} {day}એ છે', spent: 'આ મહિને {amt} ખર્ચ થયો',
    removed: '{who}નું {item} કાઢી નાખ્યું' },
  pa: { stop: '। ', pay: '{amt} ਭੇਜ ਦਿਓ', give: '{who} ਦਾ {item} {when} ਦੇਣਾ ਹੈ', inDays: '{n} ਦਿਨਾਂ ਵਿੱਚ', owes: '{who} ਤੋਂ {amt} ਲੈਣੇ ਬਾਕੀ ਹਨ', owesFor: '{who} ਤੋਂ {item} ਦੇ {amt} ਲੈਣੇ ਬਾਕੀ ਹਨ', left: '{amt} ਲੈਣੇ ਬਾਕੀ',
    monthly: 'ਹਰ ਮਹੀਨੇ ਵਾਲੇ {n} ਗਾਹਕਾਂ ਤੋਂ {amt} ਲੈਣੇ ਬਾਕੀ ਹਨ', week: 'ਇਸ ਹਫ਼ਤੇ {n} ਕੰਮ ਹੋਏ, {got} ਮਿਲੇ ਅਤੇ {net} ਬਚੇ',
    costly: '{item} {price} ਵਿੱਚ ਵਿਕਦਾ ਹੈ, ਪਰ ਬਣਾਉਣ ਵਿੱਚ {cost} ਲੱਗਦੇ ਹਨ', festival: '{name} {day} ਨੂੰ ਹੈ', spent: 'ਇਸ ਮਹੀਨੇ {amt} ਖਰਚ ਹੋਏ',
    removed: '{who} ਦਾ {item} ਹਟਾ ਦਿੱਤਾ' },
  ta: { stop: '. ', pay: '{amt} அனுப்புங்கள்', give: '{who} அவர்களின் {item} {when} கொடுக்க வேண்டும்', inDays: '{n} நாளில்', owes: '{who} இன்னும் {amt} தர வேண்டும்', owesFor: '{item} வகையில் {who} இன்னும் {amt} தர வேண்டும்', left: 'இன்னும் {amt} வர வேண்டும்',
    monthly: 'மாதாந்திர வாடிக்கையாளர்கள் {n} பேர் இன்னும் {amt} தர வேண்டும்', week: 'இந்த வாரம் {n} வேலைகள், {got} வந்தது, {net} மிச்சம்',
    costly: '{item} விற்பது {price}, ஆனால் செய்ய {cost} ஆகிறது', festival: '{name} {day} அன்று', spent: 'இந்த மாதம் {amt} செலவு',
    removed: '{who} அவர்களின் {item} நீக்கப்பட்டது' },
  te: { stop: '. ', pay: '{amt} పంపండి', give: '{who} గారి {item} {when} ఇవ్వాలి', inDays: '{n} రోజుల్లో', owes: '{who} ఇంకా {amt} ఇవ్వాలి', owesFor: '{item} కోసం {who} ఇంకా {amt} ఇవ్వాలి', left: 'ఇంకా {amt} రావాలి',
    monthly: 'నెలవారీ కస్టమర్లు {n} మంది ఇంకా {amt} ఇవ్వాలి', week: 'ఈ వారం {n} పనులు, {got} వచ్చింది, {net} మిగిలింది',
    costly: '{item} {price}కి అమ్ముతున్నారు, కానీ చేయడానికి {cost} అవుతుంది', festival: '{name} {day}న', spent: 'ఈ నెల {amt} ఖర్చు అయింది',
    removed: '{who} గారి {item} తీసేశాను' },
});

// Words for the account-book panel and its settings.
export type Panel = Record<'title'|'ledger'|'booking'|'order'|'measure'|'customer'|'rates'|'history'|'settings'|'next'|'due'|'paid'|'nothing'|'came'|'spent'|'kept'|'owes'|'recent'|'nextDay'|'play'|'pause'|'hint'|'back'|'search'|'assistantName', string>;
export const PANEL: Record<Lang, Panel> = withHl({
  en: { title: 'Your book', ledger: 'Money', booking: 'Bookings', order: 'Orders', measure: 'Measurements', customer: 'Customers', rates: 'Prices', history: 'History', settings: 'Settings', next: 'Coming next', due: 'due', paid: 'paid', nothing: 'Nothing here yet.', came: 'Came in', spent: 'Spent', kept: 'Saved', owes: 'Who still owes you', recent: 'Money that came in lately', nextDay: 'Next day', play: 'Play', pause: 'Pause', hint: 'To change anything, just tell {name}', back: 'Back', search: 'Search', assistantName: 'Assistant’s name' },
  hi: { title: 'हिसाब', ledger: 'खाता', booking: 'बुकिंग', order: 'ऑर्डर', measure: 'नाप', customer: 'ग्राहक', rates: 'रेट कार्ड', history: 'पूरा हिसाब', settings: 'सेटिंग', next: 'आगे का काम', due: 'बाकी', paid: 'मिल गया', nothing: 'अभी कुछ नहीं है।', came: 'आए', spent: 'खर्च', kept: 'बचे', owes: 'किसका कितना बाकी है', recent: 'हाल में मिले पैसे', nextDay: 'अगला दिन', play: 'सुनें', pause: 'रोकें', hint: 'कुछ बदलना हो तो {name} को बताइए', back: 'वापस', search: 'खोजें', assistantName: 'सहायक का नाम' },
  mr: { title: 'हिशोब', ledger: 'खाते', booking: 'बुकिंग', order: 'ऑर्डर', measure: 'माप', customer: 'ग्राहक', rates: 'दरपत्रक', history: 'सगळा हिशोब', settings: 'सेटिंग', next: 'पुढचं काम', due: 'बाकी', paid: 'मिळाले', nothing: 'अजून काही नाही.', came: 'आले', spent: 'खर्च', kept: 'वाचले', owes: 'कोणाकडे किती बाकी', recent: 'अलीकडे मिळालेले पैसे', nextDay: 'पुढचा दिवस', play: 'ऐका', pause: 'थांबवा', hint: 'काही बदलायचं असेल तर {name}ला सांगा', back: 'मागे', search: 'शोधा', assistantName: 'सहायकाचं नाव' },
  gu: { title: 'હિસાબ', ledger: 'ખાતું', booking: 'બુકિંગ', order: 'ઑર્ડર', measure: 'માપ', customer: 'ગ્રાહક', rates: 'ભાવપત્રક', history: 'આખો હિસાબ', settings: 'સેટિંગ', next: 'આગળનું કામ', due: 'બાકી', paid: 'મળી ગયા', nothing: 'હજી કંઈ નથી.', came: 'આવ્યા', spent: 'ખર્ચ', kept: 'બચ્યા', owes: 'કોની પાસે કેટલા બાકી', recent: 'હમણાં મળેલા પૈસા', nextDay: 'પછીનો દિવસ', play: 'સાંભળો', pause: 'રોકો', hint: 'કંઈ બદલવું હોય તો {name}ને કહો', back: 'પાછા', search: 'શોધો', assistantName: 'સહાયકનું નામ' },
  pa: { title: 'ਹਿਸਾਬ', ledger: 'ਖਾਤਾ', booking: 'ਬੁਕਿੰਗ', order: 'ਆਰਡਰ', measure: 'ਨਾਪ', customer: 'ਗਾਹਕ', rates: 'ਰੇਟ ਕਾਰਡ', history: 'ਪੂਰਾ ਹਿਸਾਬ', settings: 'ਸੈਟਿੰਗ', next: 'ਅਗਲਾ ਕੰਮ', due: 'ਬਾਕੀ', paid: 'ਮਿਲ ਗਏ', nothing: 'ਹਾਲੇ ਕੁਝ ਨਹੀਂ।', came: 'ਆਏ', spent: 'ਖਰਚ', kept: 'ਬਚੇ', owes: 'ਕਿਸ ਦੇ ਕਿੰਨੇ ਬਾਕੀ', recent: 'ਹਾਲ ਵਿੱਚ ਮਿਲੇ ਪੈਸੇ', nextDay: 'ਅਗਲਾ ਦਿਨ', play: 'ਸੁਣੋ', pause: 'ਰੋਕੋ', hint: 'ਕੁਝ ਬਦਲਣਾ ਹੋਵੇ ਤਾਂ {name} ਨੂੰ ਦੱਸੋ', back: 'ਪਿੱਛੇ', search: 'ਖੋਜੋ', assistantName: 'ਸਹਾਇਕ ਦਾ ਨਾਂ' },
  ta: { title: 'கணக்கு', ledger: 'பணம்', booking: 'முன்பதிவு', order: 'ஆர்டர்', measure: 'அளவுகள்', customer: 'வாடிக்கையாளர்', rates: 'விலைப் பட்டியல்', history: 'முழுக் கணக்கு', settings: 'அமைப்புகள்', next: 'அடுத்த வேலை', due: 'பாக்கி', paid: 'வந்தது', nothing: 'இன்னும் எதுவும் இல்லை.', came: 'வந்தது', spent: 'செலவு', kept: 'மிச்சம்', owes: 'யாரிடம் எவ்வளவு பாக்கி', recent: 'சமீபத்தில் வந்த பணம்', nextDay: 'அடுத்த நாள்', play: 'கேளுங்கள்', pause: 'நிறுத்து', hint: 'எதையாவது மாற்ற {name}இடம் சொல்லுங்கள்', back: 'பின்', search: 'தேடு', assistantName: 'உதவியாளர் பெயர்' },
  te: { title: 'లెక్కలు', ledger: 'ఖాతా', booking: 'బుకింగ్', order: 'ఆర్డర్లు', measure: 'కొలతలు', customer: 'కస్టమర్లు', rates: 'ధరల పట్టిక', history: 'పూర్తి లెక్క', settings: 'సెట్టింగ్‌లు', next: 'తర్వాతి పని', due: 'బాకీ', paid: 'వచ్చింది', nothing: 'ఇంకా ఏమీ లేదు.', came: 'వచ్చింది', spent: 'ఖర్చు', kept: 'మిగిలింది', owes: 'ఎవరి దగ్గర ఎంత బాకీ', recent: 'ఇటీవల వచ్చిన డబ్బు', nextDay: 'తర్వాతి రోజు', play: 'వినండి', pause: 'ఆపండి', hint: 'ఏదైనా మార్చాలంటే {name}కి చెప్పండి', back: 'వెనక్కి', search: 'వెతకండి', assistantName: 'సహాయకుడి పేరు' },
});
// Hinglish has its own labels here, written the way people type them, not converted letter by letter.
PANEL.hl = { title: 'Hisaab', ledger: 'Khata', booking: 'Booking', order: 'Order', measure: 'Naap', customer: 'Customer', rates: 'Rate card', history: 'Saara hisaab', settings: 'Settings', next: 'Aage ka kaam', due: 'baaki', paid: 'mil gaya', nothing: 'Abhi kuch nahi hai.', came: 'Aaye', spent: 'Kharch', kept: 'Bache', owes: 'Kiska kitna baaki hai', recent: 'Haal mein mile paise', nextDay: 'Agla din', play: 'Suno', pause: 'Roko', hint: 'Kuch badalna ho toh {name} ko boliye', back: 'Back', search: 'Search', assistantName: 'Assistant ka naam' };


// Sentences for reading a change back before it is saved.
export type Readback = Record<'slot'|'deadline'|'repeat'|'voice'|'respectful'|'casual'|'rate'|'plan'|'customer'|'order', string>;
export const READBACK: Record<Lang, Readback> = withHl({
  en: { slot: 'You work by appointment.', deadline: 'You work to delivery dates.', repeat: 'Some customers pay you every month.', voice: 'You chose the voice of {name}.', respectful: 'I will speak to you formally.', casual: 'I will speak to you casually.', rate: 'Your time is counted at {amt} an hour.', plan: '{who} pays {fee} every month for {item}, starting {day}', customer: 'Noted for {who}: {fields}', order: '{who} wants {qty} {item} by {day}' },
  hi: { slot: 'आप समय लेकर काम करती हैं।', deadline: 'आप तारीख तक काम पूरा करती हैं।', repeat: 'कुछ ग्राहक हर महीने पैसे देते हैं।', voice: 'आवाज़ {name} की रहेगी।', respectful: 'बात आदर से होगी।', casual: 'बात दोस्ताना होगी।', rate: 'आपके एक घंटे का {amt} गिना जाएगा।', plan: '{who} हर महीने {item} के {fee} देंगे, {day} से', customer: '{who} के लिए लिखा: {fields}', order: '{who} को {day} तक {qty} {item} चाहिए' },
  mr: { slot: 'तुम्ही वेळ ठरवून काम करता.', deadline: 'तुम्ही दिलेल्या तारखेपर्यंत काम पूर्ण करता.', repeat: 'काही ग्राहक दर महिन्याला पैसे देतात.', voice: 'आवाज {name}चा असेल.', respectful: 'बोलणं आदराने होईल.', casual: 'बोलणं मोकळेपणाने होईल.', rate: 'तुमच्या एका तासाचे {amt} धरले जातील.', plan: '{who} दर महिन्याला {item}चे {fee} देतील, {day}पासून', customer: '{who} यांच्यासाठी लिहिलं: {fields}', order: '{who} यांना {day}पर्यंत {qty} {item} हवं' },
  gu: { slot: 'તમે સમય લઈને કામ કરો છો.', deadline: 'તમે તારીખ સુધીમાં કામ પૂરું કરો છો.', repeat: 'કેટલાક ગ્રાહકો દર મહિને પૈસા આપે છે.', voice: 'અવાજ {name}નો રહેશે.', respectful: 'વાત આદરથી થશે.', casual: 'વાત મિત્રની જેમ થશે.', rate: 'તમારા એક કલાકના {amt} ગણાશે.', plan: '{who} દર મહિને {item}ના {fee} આપશે, {day}થી', customer: '{who} માટે લખ્યું: {fields}', order: '{who}ને {day} સુધીમાં {qty} {item} જોઈએ' },
  pa: { slot: 'ਤੁਸੀਂ ਸਮਾਂ ਲੈ ਕੇ ਕੰਮ ਕਰਦੇ ਹੋ।', deadline: 'ਤੁਸੀਂ ਤਾਰੀਖ ਤੱਕ ਕੰਮ ਪੂਰਾ ਕਰਦੇ ਹੋ।', repeat: 'ਕੁਝ ਗਾਹਕ ਹਰ ਮਹੀਨੇ ਪੈਸੇ ਦਿੰਦੇ ਹਨ।', voice: 'ਆਵਾਜ਼ {name} ਦੀ ਰਹੇਗੀ।', respectful: 'ਗੱਲ ਆਦਰ ਨਾਲ ਹੋਵੇਗੀ।', casual: 'ਗੱਲ ਦੋਸਤਾਂ ਵਾਂਗ ਹੋਵੇਗੀ।', rate: 'ਤੁਹਾਡੇ ਇੱਕ ਘੰਟੇ ਦੇ {amt} ਗਿਣੇ ਜਾਣਗੇ।', plan: '{who} ਹਰ ਮਹੀਨੇ {item} ਦੇ {fee} ਦੇਣਗੇ, {day} ਤੋਂ', customer: '{who} ਲਈ ਲਿਖਿਆ: {fields}', order: '{who} ਨੂੰ {day} ਤੱਕ {qty} {item} ਚਾਹੀਦੇ ਹਨ' },
  ta: { slot: 'நீங்கள் நேரம் குறித்து வேலை செய்கிறீர்கள்.', deadline: 'நீங்கள் கெடு தேதிக்குள் வேலையை முடிக்கிறீர்கள்.', repeat: 'சில வாடிக்கையாளர்கள் மாதந்தோறும் பணம் தருகிறார்கள்.', voice: '{name} குரலில் பேசுவேன்.', respectful: 'உங்களிடம் மரியாதையாகப் பேசுவேன்.', casual: 'உங்களிடம் நண்பர் போலப் பேசுவேன்.', rate: 'உங்கள் ஒரு மணி நேரத்துக்கு {amt} கணக்கிடப்படும்.', plan: '{who} மாதந்தோறும் {item} வகையில் {fee} தருவார், {day} முதல்', customer: '{who} அவர்களுக்கு எழுதியது: {fields}', order: '{who} அவர்களுக்கு {day}க்குள் {qty} {item} வேண்டும்' },
  te: { slot: 'మీరు సమయం తీసుకుని పని చేస్తారు.', deadline: 'మీరు గడువు తేదీలోపు పని పూర్తి చేస్తారు.', repeat: 'కొందరు కస్టమర్లు ప్రతి నెలా డబ్బు ఇస్తారు.', voice: '{name} గొంతుతో మాట్లాడతాను.', respectful: 'మీతో గౌరవంగా మాట్లాడతాను.', casual: 'మీతో స్నేహంగా మాట్లాడతాను.', rate: 'మీ ఒక గంటకు {amt} లెక్కిస్తాను.', plan: '{who} ప్రతి నెలా {item} కోసం {fee} ఇస్తారు, {day} నుండి', customer: '{who} కోసం రాశాను: {fields}', order: '{who}కి {day} లోపు {qty} {item} కావాలి' },
});

/** Spoken readback before a save: whole sentences, never a list of fields. */
export type Spoken = Record<'job'|'by'|'at'|'sums'|'nothing'|'full'|'pay'|'clear'|'due'|'price'|'priceNew'|'batch'|'costs'|'got'|'fixed'|'given'|'dropped', string>;
export const SPOKEN: Record<Lang, Spoken> = withHl({
  en: { dropped: "{item} for {who}, {day}, cancelled.", fixed: "{who}: ₹{new} instead of ₹{old}.", given: "{item} handed over to {who}.", got: "{parts} received.", job: "{item} for {who}, {when}.", by: "by {day}", at: "{day}, {time}", sums: "A ₹{total} job, ₹{paid} advance received, ₹{left} still due.", nothing: "A ₹{total} job, nothing received yet.", full: "A ₹{total} job, paid in full.", pay: "{parts} received, ₹{sum} in all.", clear: "{who} is fully paid up.", due: "{who} still owes ₹{left}.", price: "{item} goes from ₹{old} to ₹{new}.", priceNew: "{item} at ₹{new}.", batch: "{units} {unit} of {item}", costs: "Costs: {lines}." },
  hi: { dropped: "{who} का {day} वाला {item} रद्द।", fixed: "{who} के ₹{old} की जगह ₹{new}।", given: "{who} को {item} दे दिया।", got: "{parts} मिले।", job: "{when} {who} के लिए {item}।", by: "{day} तक", at: "{day} {time}", sums: "₹{total} का काम, ₹{paid} एडवांस मिला, ₹{left} बाकी।", nothing: "₹{total} का काम, अभी कुछ नहीं मिला।", full: "₹{total} का काम, पूरा पैसा मिल गया।", pay: "{parts} मिले, कुल ₹{sum}।", clear: "{who} का हिसाब बराबर।", due: "{who} के ₹{left} अभी बाकी।", price: "{item} का दाम ₹{old} से ₹{new}।", priceNew: "{item} का दाम ₹{new}।", batch: "{units} {unit} {item}", costs: "खर्च: {lines}।" },
  mr: { dropped: "{who} यांचं {day}चं {item} रद्द.", fixed: "{who} यांचे ₹{old} ऐवजी ₹{new}.", given: "{who} यांना {item} दिलं.", got: "{parts} मिळाले.", job: "{when} {who} यांच्यासाठी {item}.", by: "{day} पर्यंत", at: "{day} {time}", sums: "₹{total} चं काम, ₹{paid} आगाऊ मिळाले, ₹{left} बाकी.", nothing: "₹{total} चं काम, अजून काही मिळालं नाही.", full: "₹{total} चं काम, पूर्ण पैसे मिळाले.", pay: "{parts} मिळाले, एकूण ₹{sum}.", clear: "{who} यांचा हिशोब पूर्ण.", due: "{who} यांचे ₹{left} अजून बाकी.", price: "{item} चा दर ₹{old} वरून ₹{new}.", priceNew: "{item} चा दर ₹{new}.", batch: "{units} {unit} {item}", costs: "खर्च: {lines}." },
  gu: { dropped: "{who}નું {day}નું {item} રદ.", fixed: "{who}ના ₹{old}ની જગ્યાએ ₹{new}.", given: "{who}ને {item} આપી દીધું.", got: "{parts} મળ્યા.", job: "{when} {who} માટે {item}.", by: "{day} સુધી", at: "{day} {time}", sums: "₹{total}નું કામ, ₹{paid} એડવાન્સ મળ્યા, ₹{left} બાકી.", nothing: "₹{total}નું કામ, હજી કંઈ મળ્યું નથી.", full: "₹{total}નું કામ, પૂરા પૈસા મળી ગયા.", pay: "{parts} મળ્યા, કુલ ₹{sum}.", clear: "{who}નો હિસાબ બરાબર.", due: "{who}ના ₹{left} હજી બાકી.", price: "{item}નો ભાવ ₹{old}થી ₹{new}.", priceNew: "{item}નો ભાવ ₹{new}.", batch: "{units} {unit} {item}", costs: "ખર્ચ: {lines}." },
  pa: { dropped: "{who} ਦਾ {day} ਵਾਲਾ {item} ਰੱਦ।", fixed: "{who} ਦੇ ₹{old} ਦੀ ਥਾਂ ₹{new}।", given: "{who} ਨੂੰ {item} ਦੇ ਦਿੱਤਾ।", got: "{parts} ਮਿਲੇ।", job: "{when} {who} ਲਈ {item}।", by: "{day} ਤੱਕ", at: "{day} {time}", sums: "₹{total} ਦਾ ਕੰਮ, ₹{paid} ਐਡਵਾਂਸ ਮਿਲਿਆ, ₹{left} ਬਾਕੀ।", nothing: "₹{total} ਦਾ ਕੰਮ, ਅਜੇ ਕੁਝ ਨਹੀਂ ਮਿਲਿਆ।", full: "₹{total} ਦਾ ਕੰਮ, ਪੂਰੇ ਪੈਸੇ ਮਿਲ ਗਏ।", pay: "{parts} ਮਿਲੇ, ਕੁੱਲ ₹{sum}।", clear: "{who} ਦਾ ਹਿਸਾਬ ਬਰਾਬਰ।", due: "{who} ਦੇ ₹{left} ਅਜੇ ਬਾਕੀ।", price: "{item} ਦਾ ਭਾਅ ₹{old} ਤੋਂ ₹{new}।", priceNew: "{item} ਦਾ ਭਾਅ ₹{new}।", batch: "{units} {unit} {item}", costs: "ਖਰਚਾ: {lines}।" },
  ta: { dropped: "{who} அவர்களின் {day} {item} ரத்து.", fixed: "{who}: ₹{old} க்குப் பதில் ₹{new}.", given: "{who} அவர்களிடம் {item} கொடுத்தாயிற்று.", got: "{parts} வந்தது.", job: "{when} {who} அவர்களுக்கு {item}.", by: "{day} க்குள்", at: "{day} {time}", sums: "₹{total} வேலை, ₹{paid} முன்பணம் வந்தது, ₹{left} பாக்கி.", nothing: "₹{total} வேலை, இன்னும் எதுவும் வரவில்லை.", full: "₹{total} வேலை, முழுப் பணமும் வந்தது.", pay: "{parts} வந்தது, மொத்தம் ₹{sum}.", clear: "{who} கணக்கு சரியாகிவிட்டது.", due: "{who} இன்னும் ₹{left} தர வேண்டும்.", price: "{item} விலை ₹{old} இலிருந்து ₹{new}.", priceNew: "{item} விலை ₹{new}.", batch: "{units} {unit} {item}", costs: "செலவு: {lines}." },
  te: { dropped: "{who} గారి {day} {item} రద్దు.", fixed: "{who}: ₹{old} బదులు ₹{new}.", given: "{who} గారికి {item} ఇచ్చేశారు.", got: "{parts} వచ్చాయి.", job: "{when} {who} గారికి {item}.", by: "{day} లోపు", at: "{day} {time}", sums: "₹{total} పని, ₹{paid} అడ్వాన్స్ వచ్చింది, ₹{left} బాకీ.", nothing: "₹{total} పని, ఇంకా ఏమీ రాలేదు.", full: "₹{total} పని, మొత్తం డబ్బు వచ్చింది.", pay: "{parts} వచ్చాయి, మొత్తం ₹{sum}.", clear: "{who} లెక్క సరిపోయింది.", due: "{who} ఇంకా ₹{left} ఇవ్వాలి.", price: "{item} ధర ₹{old} నుండి ₹{new}.", priceNew: "{item} ధర ₹{new}.", batch: "{units} {unit} {item}", costs: "ఖర్చు: {lines}." },
});
// Hinglish readbacks are written in Latin letters, not converted letter by letter.
SPOKEN.hl = { dropped: '{who} ka {day} wala {item} cancel.', fixed: '{who} ke ₹{old} ki jagah ₹{new}.', given: '{who} ko {item} de diya.', got: '{parts} mile.', job: '{when} {who} ke liye {item}.', by: '{day} tak', at: '{day} {time}', sums: '₹{total} ka kaam, ₹{paid} advance mila, ₹{left} baaki.', nothing: '₹{total} ka kaam, abhi kuch nahi mila.', full: '₹{total} ka kaam, poora paisa mil gaya.', pay: '{parts} mile, kul ₹{sum}.', clear: '{who} ka hisaab barabar.', due: '{who} ke ₹{left} abhi baaki.', price: '{item} ka daam ₹{old} se ₹{new}.', priceNew: '{item} ka daam ₹{new}.', batch: '{units} {unit} {item}', costs: 'Kharch: {lines}.' };

