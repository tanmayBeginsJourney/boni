// Chip labels and reply lines in seven languages, used by the no-key rule parser, tool errors
// and as the last resort when a model reply cannot be used. With a key, Claude writes replies itself.
// A line may have variants; `seed` (her words) picks one, so the same sentence is not heard twice running.
import type { BaseLang, Card, Chip, Lang } from './types.js';
import { baseLang, withHl } from './types.js';
import { money } from './strings.js';
import { formatDay } from './dates.js';

type L7 = Record<BaseLang, string>;

export const CHIP_LABELS = {
  new_order: { hi: 'नया ऑर्डर', en: 'New order', mr: 'नवीन ऑर्डर', gu: 'નવો ઓર્ડર', pa: 'ਨਵਾਂ ਆਰਡਰ', ta: 'புதிய ஆர்டர்', te: 'కొత్త ఆర్డర్' },
  work_price: { hi: 'दाम निकालो', en: 'Work out a price', mr: 'भाव काढा', gu: 'ભાવ કાઢો', pa: 'ਰੇਟ ਕੱਢੋ', ta: 'விலை கணக்கிடு', te: 'ధర లెక్కించు' },
  raise_price: { hi: 'दाम बढ़ाओ', en: 'Raise price', mr: 'भाव वाढवा', gu: 'ભાવ વધારો', pa: 'ਰੇਟ ਵਧਾਓ', ta: 'விலையை ஏற்று', te: 'ధర పెంచు' },
  lower_price: { hi: 'दाम घटाओ', en: 'Lower price', mr: 'भाव कमी करा', gu: 'ભાવ ઘટાડો', pa: 'ਰੇਟ ਘਟਾਓ', ta: 'விலையை குறை', te: 'ధర తగ్గించు' },
  make_poster: { hi: 'पोस्टर बनाओ', en: 'Make poster', mr: 'पोस्टर बनवा', gu: 'પોસ્ટર બનાવો', pa: 'ਪੋਸਟਰ ਬਣਾਓ', ta: 'போஸ்டர் செய்', te: 'పోస్టర్ చేయి' },
  rate_card: { hi: 'रेट कार्ड बनाओ', en: 'Rate card poster', mr: 'रेट कार्ड बनवा', gu: 'રેટ કાર્ડ બનાવો', pa: 'ਰੇਟ ਕਾਰਡ ਬਣਾਓ', ta: 'ரேட் கார்டு செய்', te: 'రేట్ కార్డ్ చేయి' },
  payment_received: { hi: 'पैसे मिले', en: 'Payment received', mr: 'पैसे मिळाले', gu: 'પૈસા મળ્યા', pa: 'ਪੈਸੇ ਮਿਲੇ', ta: 'பணம் வந்தது', te: 'డబ్బు వచ్చింది' },
  reminder: { hi: 'याद दिलाओ', en: 'Send reminder', mr: 'आठवण करा', gu: 'યાદ કરાવો', pa: 'ਯਾਦ ਕਰਾਓ', ta: 'நினைவூட்டு', te: 'గుర్తు చేయి' },
  month_account: { hi: 'इस महीने का हिसाब', en: "This month's account", mr: 'या महिन्याचा हिशोब', gu: 'આ મહિનાનો હિસાબ', pa: 'ਇਸ ਮਹੀਨੇ ਦਾ ਹਿਸਾਬ', ta: 'இந்த மாத கணக்கு', te: 'ఈ నెల లెక్క' },
  who_owes: { hi: 'किसका बाकी है', en: 'Who owes me', mr: 'कोणाची बाकी आहे', gu: 'કોના બાકી છે', pa: 'ਕਿਸਦਾ ਬਾਕੀ ਹੈ', ta: 'யார் பாக்கி', te: 'ఎవరి బాకీ ఉంది' },
  today: { hi: 'आज का काम', en: "Today's work", mr: 'आजचं काम', gu: 'આજનું કામ', pa: 'ਅੱਜ ਦਾ ਕੰਮ', ta: 'இன்றைய வேலை', te: 'ఈ రోజు పని' },
  price_list: { hi: 'दाम सूची', en: 'Price list', mr: 'भाव यादी', gu: 'ભાવ યાદી', pa: 'ਰੇਟ ਲਿਸਟ', ta: 'விலை பட்டியல்', te: 'ధరల పట్టిక' },
  yes: { hi: 'हाँ', en: 'Yes', mr: 'हो', gu: 'હા', pa: 'ਹਾਂ', ta: 'ஆம்', te: 'అవును' },
  no: { hi: 'नहीं', en: 'No', mr: 'नाही', gu: 'ના', pa: 'ਨਹੀਂ', ta: 'இல்லை', te: 'కాదు' },
} satisfies Record<string, L7>;

export type ChipKey = keyof typeof CHIP_LABELS;

/** A chip in her language. With `arg` (an item or a customer) the tap sends "label: arg". */
export function chip(key: ChipKey, lang: Lang, arg?: string): Chip {
  const label = CHIP_LABELS[key][baseLang(lang)] ?? CHIP_LABELS[key].en;
  return arg ? { label, say: `${label}: ${arg}` } : { label };
}

const fold = (s: string) => s.trim().replace(/[।.!?]+$/u, '').replace(/\s+/g, ' ').toLocaleLowerCase();

/** Recognises a tapped chip in any of the seven languages: "दाम बढ़ाओ" or "दाम बढ़ाओ: आम का अचार". */
export function chipKeyOf(text: string): { key: ChipKey; arg?: string } | null {
  const idx = text.indexOf(':');
  const head = fold(idx >= 0 ? text.slice(0, idx) : text);
  const arg = idx >= 0 ? text.slice(idx + 1).trim() : '';
  for (const key of Object.keys(CHIP_LABELS) as ChipKey[]) {
    for (const label of Object.values(CHIP_LABELS[key])) {
      if (fold(label) === head) return arg ? { key, arg } : { key };
    }
  }
  return null;
}

type Tpl = string | readonly string[];

const HI = {
  busy: 'अभी जवाब नहीं बना पाई, सेवा में थोड़ी दिक्कत है। थोड़ी देर में फिर से बोलिए।',
  retry: ['माफ़ कीजिए, आवाज़ ठीक से नहीं पहुँची। एक बार फिर बोलेंगी?', 'शायद मुझसे सुनने में चूक हो गई। ज़रा फिर से बोलिए।', 'आवाज़ बीच में कट गई। एक बार और बोल दीजिए।'],
  unsure: [
    'माफ़ कीजिए, यह मैं ठीक से पकड़ नहीं पाई। ऐसे बोलकर देखिए: "शर्मा आंटी, दस जार, शनिवार तक" या "इस महीने का हिसाब"।',
    'शायद मुझसे सुनने में चूक हुई। आप कह सकती हैं: "गुप्ता जी ने दो सौ दे दिए" या "दाम बढ़ाओ"।',
    'यह मुझसे छूट गया, माफ़ कीजिए। ऐसे कहिए: "आज का काम दिखाओ" या "पोस्टर बनाओ"।',
  ],
  first: [
    'नमस्ते, मैं आशा हूँ। पहले थोड़ा अपने बारे में बताइए: नाम, शहर और काम। जैसे: मैं सुनीता, करनाल से, आम का अचार बनाती हूँ।',
    'नमस्ते जी, मैं आशा। आपका नाम क्या है, कहाँ से हैं और क्या बनाती हैं? जैसे: मैं सुनीता, करनाल से, आम का अचार बनाती हूँ।',
  ],
  welcome: ['नमस्ते {name} जी, आपकी दुकान तैयार है। अब जो बोलेंगी, मैं लिखती चलूँगी।', '{name} जी, आइए। आपकी दुकान बन गई, अब हिसाब मेरे ज़िम्मे।', 'बहुत अच्छा {name} जी, दुकान तैयार है। पहला दाम निकालें या कोई ऑर्डर लिखूँ?'],
  hello: ['नमस्ते जी। आज क्या करना है, कोई ऑर्डर लिखूँ या हिसाब देखें?', 'नमस्ते, मैं यहीं हूँ। बताइए, आज का काम देखें या दाम की बात करें?', 'जी नमस्ते। कहिए, आज क्या लिखना है?'],
  thanks: ['अरे, इसमें धन्यवाद कैसा। जब ज़रूरत हो, बस बोल दीजिए।', 'यह तो मेरा काम है जी। और कुछ लिखना हो तो बताइए।', 'खुशी हुई। मैं यहीं हूँ।'],
  whoami: ['मैं आशा हूँ, आपके काम की साथी। दाम निकालती हूँ, ऑर्डर और पैसे लिखती हूँ, हिसाब रखती हूँ।', 'आशा नाम है मेरा। आप बोलती जाइए, दाम, ऑर्डर और हिसाब मैं सँभाल लूँगी।'],
  tired: ['आज काफ़ी मेहनत हुई लगती है। थोड़ा आराम कर लीजिए, हिसाब मैं सँभाले हूँ।', 'थक गई होंगी आप। पानी पीजिए, दो मिनट बैठिए। लिखा-पढ़ी मेरे पास सुरक्षित है।'],
  ok: ['ठीक है जी।', 'जी, ठीक।', 'अच्छा, ठीक है।'],
  no_change: ['ठीक है, कुछ नहीं बदला।', 'जी, जैसा था वैसा ही रखा है।'],
  undone: ['पिछला काम वापस ले लिया।', 'हो गया, पिछली बात हटा दी।'],
  ask_units: 'कुल कितने नग बने? जैसे: 40 जार।',
  ask_hours: 'बनाने में कितने घंटे लगे?',
  hint_order: ['ऑर्डर ऐसे बोलिए: शर्मा आंटी, 10 जार, शनिवार तक, 200 एडवांस।', 'बस इतना बोल दीजिए: किसका ऑर्डर, कितना, कब तक। जैसे: शर्मा आंटी, 10 जार, शनिवार तक।'],
  hint_price: ['खर्च ऐसे बोलिए: आम 400, तेल 180, मसाला 150, जार 470, 40 जार बने, 4 घंटे लगे।', 'मुझे खर्च बता दीजिए, दाम मैं निकाल दूँगी। जैसे: आम 400, तेल 180, 40 जार बने, 4 घंटे लगे।'],
  hint_payment: ['ऐसे बोलिए: शर्मा आंटी ने 250 दे दिए।', 'किसने कितने दिए, बस इतना बोल दीजिए। जैसे: शर्मा आंटी ने 250 दे दिए।'],
  price: [
    '{item} का एक {unit} ₹{cost} में पड़ा। दाम ₹{price} रखिए, हर {unit} पर ₹{profit} बचेंगे।',
    'एक {unit} की लागत ₹{cost} आई है। ₹{price} में बेचिए तो हर {unit} पर ₹{profit} आपके, घंटे के ₹{perHour}।',
    'हिसाब लग गया। {item} ₹{price} का रखिए, लागत ₹{cost} है, तो हर {unit} पर ₹{profit} बचेंगे।',
  ],
  price_plain: ['{item} का दाम ₹{price} रख दिया।', 'हो गया, {item} अब ₹{price} का।'],
  service_price: ['{item} का दाम ₹{price} रखिए। {hours} घंटे का काम, ₹{rate} घंटे के हिसाब से।', '{item} के ₹{price} लीजिए। {hours} घंटे लगते हैं, घंटे के ₹{rate} जोड़े हैं।'],
  service_assumed: ' घंटे का रेट ₹{rate} माना है, अलग हो तो बता दीजिए।',
  order: ["लिख लिया, {customer} के {qty} {item} {day} के लिए। कुल ₹{total} हुए, ₹{balance} बाकी हैं।", "{customer} का ऑर्डर लिख लिया, {qty} {item} {day} के लिए। ₹{paid} मिल गए, ₹{balance} बाकी हैं।", "हो गया जी, {customer} के {qty} {item} {day} के लिए लिख लिए। अभी ₹{balance} लेने हैं।"],
  order_delivered: ["{customer} का ऑर्डर पहुँच गया, लिख लिया। अब ₹{balance} लेने बाकी हैं।", "ठीक है, {customer} का सामान पहुँच गया। ₹{balance} अभी लेने बाकी हैं।"],
  order_cancelled: ['{customer} का ऑर्डर रद्द कर दिया।', 'ठीक है, {customer} का ऑर्डर हटा दिया।'],
  assistant_readback: "आप मुझे {assistant} बुलाएँगी।",
  profile_readback: "आपका नाम {name} है, और आप {town} में {work} का काम करती हैं।",
  details: "{name} के बारे में लिखा है, {fields}।",
  order_progress: "{customer} के {qty} {item} में से {done} पहुँच गए हैं।",
  order_estimate: "{customer} के {item} का अंदाज़न दाम {total} है, पक्का होने पर बदल देंगे।",
  ask_which_item: "किसका दाम बदलना है?",
  ask_new_price: "{item} का नया दाम कितना रखूँ?",
  ask_lower: ["हाँ जी, कितने रुपये कम करूँ?", "जी, {item} का दाम कितना कम करूँ?"],
  rate_card_ready: 'नया रेट कार्ड तैयार है। व्हाट्सऐप पर भेज दीजिए।',
  today_free: 'आज कुछ नहीं देना है।',
  ask_naap: "{customer} का {parts} कितना है?",
  ask_raise: ["हाँ जी, कितने रुपये बढ़ाऊँ?", "जी, {item} का दाम कितना बढ़ाऊँ?"],
  payment: ['{customer} से ₹{amount} मिले, लिख लिया। अब उनके ₹{balance} बाकी हैं।', '₹{amount} मिल गए, लिख लिए। {customer} से अभी ₹{balance} और लेने हैं।'],
  payment_clear: ['₹{amount} लिख लिए। {customer} का हिसाब बराबर।', 'लिख लिया, ₹{amount}। {customer} का हिसाब बराबर।'],
  today: ['आज {n} काम हैं। इस महीने ₹{in} आए, ₹{pending} लेने बाकी हैं।', 'आज के {n} काम ये रहे। ₹{pending} अभी लोगों से लेने हैं।'],
  today_none: ['आज कोई काम नहीं है। इस महीने ₹{in} आए, ₹{pending} लेने बाकी हैं।', 'आज का दिन खाली है। ₹{pending} अभी लेने बाकी हैं।'],
  ledger: ['इस महीने ₹{in} आए, ₹{out} खर्च हुए, ₹{saved} बचे। ₹{pending} अभी लेने बाकी हैं।', 'महीने का हाल: ₹{in} आए और ₹{saved} बचे। ₹{pending} लोगों से लेने हैं।'],
  ledger_minus: ['इस महीने ₹{in} आए और ₹{out} खर्च हुए। ₹{pending} अभी लेने बाकी हैं।', 'अभी तक ₹{in} आए हैं, खर्च ₹{out} का हुआ। ₹{pending} आने बाकी हैं।'],
  catalog: 'आपकी दाम सूची में {n} चीज़ें हैं।',
  catalog_none: 'दाम सूची अभी खाली है। खर्च बताइए, पहला दाम निकाल देती हूँ।',
  customers: ['{name} के ₹{balance} बाकी हैं। कुल ₹{total} लेने हैं।', 'सबसे ऊपर {name}, ₹{balance}। सब मिलाकर ₹{total} आने हैं।'],
  customers_none: ['किसी का पैसा बाकी नहीं है।', 'सबका हिसाब साफ़ है, किसी से कुछ लेना नहीं।'],
  poster: ['पोस्टर तैयार है। व्हाट्सऐप पर भेज दीजिए।', 'लीजिए, पोस्टर बन गया। अब इसे व्हाट्सऐप पर डाल दीजिए।'],
  message: ['{to} के लिए संदेश तैयार है। देख लीजिए, फिर भेज दीजिए।', '{to} को भेजने का संदेश लिख दिया है।'],
  links: '{query} के वीडियो और फ़ोटो ये रहे।',
  poster_line1: 'घर का बना, ताज़ा और शुद्ध',
  poster_line2: 'ऑर्डर के लिए संदेश भेजिए',
  msg_payment_reminder: 'नमस्ते {to} जी, आपके ऑर्डर के ₹{balance} बाकी हैं। जब सुविधा हो, भेज दीजिए। धन्यवाद। {me}',
  msg_order_ready: 'नमस्ते {to} जी, आपका ऑर्डर तैयार है। जब चाहें ले जाइए। {me}',
  msg_thanks: 'नमस्ते {to} जी, ऑर्डर के लिए धन्यवाद। फिर सेवा का मौका दीजिए। {me}',
  err_need_name: 'पहले अपना नाम बता दीजिए।',
  err_bad_input: 'यह अधूरा रह गया। एक बार फिर पूरा बोल दीजिए।',
  err_no_item: '{item} दाम सूची में नहीं है।',
  err_no_item_price: '{item} का दाम अभी तय नहीं है। एक का दाम या पूरे ऑर्डर की रकम बता दीजिए।',
  err_at_limit: '{item} का दाम इससे आगे नहीं बदल सकता।',
  err_bad_day: 'दिन मैं ठीक से नहीं सुन पाई। आज, कल या वार का नाम बोलिए।',
  err_bad_time: 'समय मैं ठीक से नहीं सुन पाई। जैसे: दोपहर 2 बजे।',
  err_clash: 'उस समय {customer} की बुकिंग है। कोई और समय बताइए।',
  err_advance_over: 'एडवांस ₹{advance} कुल ₹{total} से ज़्यादा है।',
  err_no_customer: 'यह नाम मुझे नहीं मिला। बाकी वाले ग्राहक: {names}।',
  err_no_customer_none: 'यह नाम किसी ऑर्डर में नहीं मिला।',
  err_no_balance: '{customer} का कोई पैसा बाकी नहीं है।',
  err_over_balance: '{customer} के सिर्फ़ ₹{balance} बाकी हैं।',
  err_need_amount: '{customer} ने कितने पैसे दिए?',
  err_no_payment: '{customer} का कोई पिछला भुगतान नहीं मिला।',
  err_no_order: 'यह ऑर्डर मुझे नहीं मिला।',
  err_no_undo: 'वापस लेने के लिए कुछ नहीं है।',
} satisfies Record<string, Tpl>;

export type LineKey = keyof typeof HI;
type Table = Record<LineKey, Tpl>;

const EN: Table = {
  busy: 'I could not answer just now, the service is having trouble. Please say it again in a little while.',
  retry: ['Sorry, that did not reach me clearly. Could you say it once more?', 'I think I missed that. Please say it again.', 'The sound cut off midway. One more time, please.'],
  unsure: [
    'Sorry, I did not quite catch that. Try saying: "Sharma aunty, ten jars by Saturday" or "this month\'s account".',
    'I may have misheard. You can say: "Gupta ji paid two hundred" or "raise the price".',
    'That one slipped past me, sorry. Try: "show today\'s work" or "make a poster".',
  ],
  first: [
    'Namaste, I am Asha. First tell me a little about you: your name, town and work. For example: I am Sunita from Karnal, I make mango pickle.',
    'Namaste, Asha here. What is your name, where are you from and what do you make? For example: I am Sunita from Karnal, I make mango pickle.',
  ],
  welcome: ['Namaste {name} ji, your shop is ready. Just talk, and I will keep writing it down.', 'Welcome, {name} ji. Your shop is set up, and the accounts are my job now.', 'Lovely, {name} ji, the shop is ready. Shall we work out a price or write an order first?'],
  hello: ['Namaste. What shall we do today, write an order or look at the account?', "Namaste, I am right here. Shall we see today's work or talk about a price?", 'Hello ji. Tell me, what should I write down today?'],
  thanks: ['No need for thanks. Just say the word whenever you need me.', 'That is what I am here for. Tell me if there is more to write.', 'Glad to help. I am right here.'],
  whoami: ['I am Asha, your partner in the work. I work out prices, write orders and payments, and keep the account.', 'Asha is my name. You talk, and I look after prices, orders and the account.'],
  tired: ['Sounds like a long day. Rest a little, I am holding the account.', 'You must be tired. Have some water and sit for two minutes. Everything is written down safely with me.'],
  ok: ['All right.', 'Okay, done.', 'Sure, all right.'],
  no_change: ['All right, nothing changed.', 'Okay, I have left it as it was.'],
  undone: ['The last change has been taken back.', 'Done, I removed the last entry.'],
  ask_units: 'How many pieces did the batch make? For example: 40 jars.',
  ask_hours: 'How many hours did it take?',
  hint_order: ['Say an order like this: Sharma aunty, 10 jars by Saturday, 200 advance.', 'Just tell me who, how many and by when. For example: Sharma aunty, 10 jars by Saturday.'],
  hint_price: ['Say your costs like this: mango 400, oil 180, spices 150, jars 470, made 40 jars, took 4 hours.', 'Tell me what you spent and I will work out the price. For example: mango 400, oil 180, made 40 jars, took 4 hours.'],
  hint_payment: ['Say it like this: Sharma aunty paid 250.', 'Just tell me who paid and how much. For example: Sharma aunty paid 250.'],
  price: [
    'One {unit} of {item} costs you ₹{cost}. Sell at ₹{price} and you keep ₹{profit} on each {unit}.',
    'Each {unit} costs ₹{cost} to make. At ₹{price} you keep ₹{profit} per {unit}, about ₹{perHour} an hour.',
    'Worked it out. Price {item} at ₹{price}; it costs ₹{cost}, so ₹{profit} stays with you on every {unit}.',
  ],
  price_plain: ['{item} is now priced at ₹{price}.', 'Done, {item} is ₹{price} now.'],
  service_price: ['Charge ₹{price} for {item}. {hours} hours of work at ₹{rate} an hour.', 'Take ₹{price} for {item}. It is {hours} hours, counted at ₹{rate} an hour.'],
  service_assumed: ' I assumed ₹{rate} an hour. Tell me if your rate is different.',
  order: ["Done, {customer}'s {qty} {item} are written down for {day}. The total is ₹{total} and ₹{balance} is still to come.", "{customer}'s order for {qty} {item} is in for {day}. ₹{paid} came in and ₹{balance} is still to come.", "Done, {qty} {item} for {customer} by {day}. ₹{balance} is still to be collected."],
  order_delivered: ["{customer}'s order is delivered and written down. ₹{balance} is still to come.", "All right, {customer}'s order has gone out. ₹{balance} is still to come."],
  order_cancelled: ["{customer}'s order is cancelled.", "All right, I have removed {customer}'s order."],
  assistant_readback: "You will call me {assistant}.",
  profile_readback: "Your name is {name}, and you do {work} in {town}.",
  details: "Here is what I have for {name}: {fields}.",
  order_progress: "{done} of {customer}'s {qty} {item} have gone out.",
  order_estimate: "{customer}'s {item} is an estimate of {total} for now, and we can fix it once it is final.",
  ask_which_item: "Which price should I change?",
  ask_new_price: "What should the new price of {item} be?",
  ask_lower: ["Sure, by how much should I lower it?", "Sure, how much less should {item} cost?"],
  rate_card_ready: 'The new rate card is ready. Send it on WhatsApp.',
  today_free: 'Nothing is due today.',
  ask_naap: "What is {customer}'s {parts}?",
  ask_raise: ["Sure, by how much should I raise it?", "Sure, how much more should {item} cost?"],
  payment: ['Got it, ₹{amount} from {customer}. They still owe ₹{balance}.', '₹{amount} noted. {customer} has ₹{balance} left to pay.'],
  payment_clear: ['₹{amount} received from {customer}. They owe nothing now.', "₹{amount} noted. {customer}'s account is clear."],
  today: ['You have {n} jobs today. This month ₹{in} came in and ₹{pending} is still owed.', "Here are today's {n} jobs. ₹{pending} is still to be collected."],
  today_none: ['Nothing is due today. This month ₹{in} came in and ₹{pending} is still owed.', 'Today is free. ₹{pending} is still to be collected.'],
  ledger: ['This month ₹{in} came in, ₹{out} was spent, ₹{saved} saved. ₹{pending} is still owed to you.', 'The month so far: ₹{in} in and ₹{saved} saved. ₹{pending} is still to come.'],
  ledger_minus: ['This month ₹{in} came in and ₹{out} was spent. ₹{pending} is still owed to you.', 'So far ₹{in} has come in against ₹{out} spent. ₹{pending} is still to come.'],
  catalog: 'Your price list has {n} items.',
  catalog_none: 'Your price list is empty. Tell me your costs and I will work out the first price.',
  customers: ['{name} owes ₹{balance}. ₹{total} is owed to you in all.', '{name} is first, with ₹{balance}. Altogether ₹{total} is to come.'],
  customers_none: ['Nobody owes you money.', 'Every account is clear. Nothing is owed.'],
  poster: ['The poster is ready. Send it on WhatsApp.', 'Here, the poster is done. Put it on WhatsApp now.'],
  message: ['The message for {to} is ready. Have a look, then send it.', 'I have written the message for {to}.'],
  links: 'Here are videos and photos for {query}.',
  poster_line1: 'Home-made, fresh and pure',
  poster_line2: 'Message to order',
  msg_payment_reminder: 'Namaste {to} ji, ₹{balance} is pending on your order. Please send it when convenient. Thank you. {me}',
  msg_order_ready: 'Namaste {to} ji, your order is ready. Please collect it when convenient. {me}',
  msg_thanks: 'Namaste {to} ji, thank you for your order. {me}',
  err_need_name: 'Please tell me your name first.',
  err_bad_input: 'Something was missing. Please say it once more in full.',
  err_no_item: '{item} is not in your price list.',
  err_no_item_price: '{item} has no price yet. Tell me the price of one, or the total for this order.',
  err_at_limit: 'The price of {item} cannot move further that way.',
  err_bad_day: 'I did not catch the day. Say today, tomorrow or a weekday.',
  err_bad_time: 'I did not catch the time. For example: 2 in the afternoon.',
  err_clash: '{customer} is already booked at {time} that day. Pick another time.',
  err_advance_over: 'The advance ₹{advance} is more than the total ₹{total}.',
  err_no_customer: 'I could not find that name. Customers with a balance: {names}.',
  err_no_customer_none: 'I could not find that name in any order.',
  err_no_balance: '{customer} does not owe anything.',
  err_over_balance: '{customer} owes only ₹{balance}.',
  err_need_amount: 'How much did {customer} pay?',
  err_no_payment: 'I found no earlier payment from {customer}.',
  err_no_order: 'I could not find that order.',
  err_no_undo: 'There is nothing to take back.',
};

const MR: Table = {
  busy: 'आत्ता उत्तर देता आलं नाही, सेवेत थोडी अडचण आहे. थोड्या वेळाने पुन्हा सांगा.',
  retry: ['माफ करा, आवाज नीट पोहोचला नाही. पुन्हा एकदा सांगाल का?', 'बहुतेक माझ्याकडून ऐकण्यात चूक झाली. जरा पुन्हा सांगा.'],
  unsure: [
    'माफ करा, हे मला नीट कळलं नाही. असं म्हणून पाहा: "जोशी काकू, दहा जार, शनिवारपर्यंत" किंवा "या महिन्याचा हिशोब".',
    'बहुतेक माझ्याकडून ऐकण्यात चूक झाली. तुम्ही म्हणू शकता: "गुप्ता जींनी दोनशे दिले" किंवा "भाव वाढवा".',
  ],
  first: 'नमस्कार, मी आशा. आधी थोडं तुमच्याबद्दल सांगा: नाव, गाव आणि काम. जसं: मी सुनीता, करनालची, कैरीचं लोणचं बनवते.',
  welcome: ['नमस्कार {name} ताई, तुमचं दुकान तयार आहे. तुम्ही बोला, मी लिहीत जाईन.', '{name} ताई, या. दुकान तयार झालं, आता हिशोब माझ्याकडे.'],
  hello: ['नमस्कार. आज काय करूया, ऑर्डर लिहू की हिशोब पाहू?', 'नमस्कार, मी इथेच आहे. सांगा, आज काय लिहायचं?'],
  thanks: ['अहो, त्यात आभार कसले. गरज लागली की फक्त सांगा.', 'हे तर माझं कामच आहे. आणखी काही लिहायचं असेल तर सांगा.'],
  whoami: 'मी आशा, तुमच्या कामातली सोबतीण. भाव काढते, ऑर्डर आणि पैसे लिहिते, हिशोब ठेवते.',
  tired: ['आज खूप काम झालेलं दिसतंय. थोडी विश्रांती घ्या, हिशोब मी सांभाळते.', 'दमला असाल. पाणी प्या, दोन मिनिटं बसा. सगळं माझ्याकडे लिहिलेलं आहे.'],
  ok: ['ठीक आहे.', 'बरं, ठीक.'],
  no_change: 'ठीक आहे, काही बदललं नाही.',
  undone: 'मागचं काम परत घेतलं.',
  ask_units: 'एकूण किती नग झाले? जसं: 40 जार.',
  ask_hours: 'बनवायला किती तास लागले?',
  hint_order: 'ऑर्डर अशी सांगा: जोशी काकू, 10 जार, शनिवारपर्यंत, 200 आगाऊ.',
  hint_price: 'खर्च असा सांगा: कैरी 400, तेल 180, मसाला 150, जार 470, 40 जार झाले, 4 तास लागले.',
  hint_payment: 'असं सांगा: जोशी काकूंनी 250 दिले.',
  price: ['{item} चा एक {unit} ₹{cost} ला पडला. भाव ₹{price} ठेवा, प्रत्येक {unit} मागे ₹{profit} उरतील.', 'एका {unit} चा खर्च ₹{cost} आला. ₹{price} ला विका, प्रत्येकी ₹{profit} तुमचे, तासाला ₹{perHour}.'],
  price_plain: '{item} चा भाव ₹{price} ठेवला.',
  service_price: '{item} चा भाव ₹{price} ठेवा. {hours} तासांचं काम, तासाला ₹{rate} प्रमाणे.',
  service_assumed: ' तासाचा दर ₹{rate} धरला आहे, वेगळा असेल तर सांगा.',
  order: ["{customer} ची {qty} {item} ची ऑर्डर {day} साठी लिहून घेतली. एकूण ₹{total} झाले, ₹{balance} बाकी आहेत.", "{customer} ची ऑर्डर लिहिली, {day} साठी {qty} {item}. ₹{paid} मिळाले आणि ₹{balance} बाकी आहेत."],
  order_delivered: "{customer} ची ऑर्डर पोहोचली, लिहून घेतलं. अजून ₹{balance} यायचे आहेत.",
  order_cancelled: '{customer} ची ऑर्डर रद्द केली.',
  assistant_readback: "तुम्ही मला {assistant} म्हणाल.",
  profile_readback: "तुमचं नाव {name} आहे, आणि तुम्ही {town} मध्ये {work} चं काम करता.",
  details: "{name} बद्दल लिहिलेलं आहे, {fields}.",
  order_progress: "{customer} च्या {qty} {item} पैकी {done} पोहोचले आहेत.",
  order_estimate: "{customer} च्या {item} चा अंदाजे भाव {total} आहे, पक्का झाल्यावर बदलू.",
  ask_which_item: "कोणाचा भाव बदलायचा?",
  ask_new_price: "{item} चा नवीन भाव किती ठेवू?",
  ask_lower: "हो, किती रुपये कमी करू?",
  rate_card_ready: 'नवं दरपत्रक तयार आहे. व्हॉट्सॲपवर पाठवा.',
  today_free: 'आज काही द्यायचं नाही.',
  ask_naap: "{customer} यांचा {parts} किती आहे?",
  ask_raise: "हो, किती रुपये वाढवू?",
  payment: ['{customer} कडून ₹{amount} मिळाले, लिहिलं. आता त्यांची ₹{balance} बाकी आहे.', '₹{amount} नोंदवले. {customer} कडून अजून ₹{balance} यायचे आहेत.'],
  payment_clear: ['{customer} कडून ₹{amount} मिळाले. आता त्यांची काही बाकी नाही.', '₹{amount} लिहिले. {customer} चा हिशोब पूर्ण झाला.'],
  today: 'आज {n} कामं आहेत. या महिन्यात ₹{in} आले, ₹{pending} यायचे बाकी आहेत.',
  today_none: 'आज काही काम नाही. या महिन्यात ₹{in} आले, ₹{pending} यायचे बाकी आहेत.',
  ledger: 'या महिन्यात ₹{in} आले, ₹{out} खर्च झाले, ₹{saved} उरले. ₹{pending} अजून यायचे आहेत.',
  ledger_minus: 'या महिन्यात ₹{in} आले आणि ₹{out} खर्च झाले. ₹{pending} अजून यायचे आहेत.',
  catalog: 'तुमच्या भाव यादीत {n} वस्तू आहेत.',
  catalog_none: 'भाव यादी अजून रिकामी आहे.',
  customers: '{name} कडे ₹{balance} बाकी आहेत. एकूण ₹{total} यायचे आहेत.',
  customers_none: 'कोणाकडेही पैसे बाकी नाहीत.',
  poster: 'पोस्टर तयार आहे. व्हॉट्सॲपवर पाठवा.',
  message: '{to} साठी संदेश तयार आहे.',
  links: '{query} चे व्हिडिओ आणि फोटो हे पाहा.',
  poster_line1: 'घरगुती, ताजं आणि शुद्ध',
  poster_line2: 'ऑर्डरसाठी मेसेज करा',
  msg_payment_reminder: 'नमस्कार {to}, तुमच्या ऑर्डरचे ₹{balance} बाकी आहेत. सोयीनुसार पाठवा. धन्यवाद. {me}',
  msg_order_ready: 'नमस्कार {to}, तुमची ऑर्डर तयार आहे. सोयीनुसार घेऊन जा. {me}',
  msg_thanks: 'नमस्कार {to}, ऑर्डरसाठी धन्यवाद. पुन्हा सेवेची संधी द्या. {me}',
  err_need_name: 'आधी तुमचं नाव सांगा.',
  err_bad_input: 'हे अर्धवट राहिलं. पुन्हा एकदा पूर्ण सांगा.',
  err_no_item: '{item} भाव यादीत नाही.',
  err_no_item_price: '{item} चा भाव अजून ठरलेला नाही. एकाचा भाव किंवा पूर्ण ऑर्डरची रक्कम सांगा.',
  err_at_limit: '{item} चा भाव याच्या पुढे बदलता येणार नाही.',
  err_bad_day: 'दिवस मला नीट ऐकू आला नाही. आज, उद्या किंवा वाराचं नाव सांगा.',
  err_bad_time: 'वेळ मला नीट ऐकू आली नाही. जसं: दुपारी 2 वाजता.',
  err_clash: 'त्या दिवशी {time} ला {customer} चं काम आधीच आहे. दुसरी वेळ सांगा.',
  err_advance_over: 'आगाऊ ₹{advance} एकूण ₹{total} पेक्षा जास्त आहे.',
  err_no_customer: 'हे नाव मला सापडलं नाही. बाकी असलेले ग्राहक: {names}.',
  err_no_customer_none: 'हे नाव कोणत्याही ऑर्डरमध्ये सापडलं नाही.',
  err_no_balance: '{customer} कडे काही बाकी नाही.',
  err_over_balance: '{customer} कडे फक्त ₹{balance} बाकी आहेत.',
  err_need_amount: '{customer} ने किती पैसे दिले?',
  err_no_payment: '{customer} चं आधीचं पेमेंट सापडलं नाही.',
  err_no_order: 'ही ऑर्डर मला सापडली नाही.',
  err_no_undo: 'परत घेण्यासारखं काही नाही.',
};

const GU: Table = {
  busy: 'હમણાં જવાબ ન આપી શકી, સેવામાં થોડી તકલીફ છે. થોડી વારમાં ફરી બોલો.',
  retry: ['માફ કરજો, અવાજ બરાબર પહોંચ્યો નહીં. ફરી એક વાર બોલશો?', 'કદાચ મારાથી સાંભળવામાં ભૂલ થઈ. જરા ફરીથી બોલો.'],
  unsure: [
    'માફ કરજો, આ મને બરાબર સમજાયું નહીં. આમ બોલી જુઓ: "રેખાબેન, દસ જાર, શનિવાર સુધી" અથવા "આ મહિનાનો હિસાબ".',
    'કદાચ મારાથી સાંભળવામાં ભૂલ થઈ. તમે કહી શકો: "ગુપ્તાજીએ બસો આપ્યા" અથવા "ભાવ વધારો".',
  ],
  first: 'નમસ્તે, હું આશા. પહેલાં થોડું તમારા વિશે કહો: નામ, ગામ અને કામ. જેમ કે: હું સુનીતા, કરનાલથી, કેરીનું અથાણું બનાવું છું.',
  welcome: ['નમસ્તે {name}બેન, તમારી દુકાન તૈયાર છે. તમે બોલો, હું લખતી જઈશ.', '{name}બેન, આવો. દુકાન બની ગઈ, હવે હિસાબ મારા માથે.'],
  hello: ['નમસ્તે. આજે શું કરીએ, ઓર્ડર લખું કે હિસાબ જોઈએ?', 'નમસ્તે, હું અહીં જ છું. કહો, આજે શું લખવાનું છે?'],
  thanks: ['અરે, એમાં આભાર શાનો. જરૂર પડે ત્યારે બસ કહેજો.', 'આ તો મારું કામ છે. બીજું કંઈ લખવું હોય તો કહો.'],
  whoami: 'હું આશા, તમારા કામની સાથી. ભાવ કાઢું છું, ઓર્ડર અને પૈસા લખું છું, હિસાબ રાખું છું.',
  tired: ['આજે બહુ મહેનત થઈ લાગે છે. થોડો આરામ કરો, હિસાબ હું સંભાળું છું.', 'થાકી ગયાં હશો. પાણી પીઓ, બે મિનિટ બેસો. બધું મારી પાસે લખેલું છે.'],
  ok: ['સારું.', 'ભલે, સારું.'],
  no_change: 'સારું, કંઈ બદલાયું નથી.',
  undone: 'છેલ્લું કામ પાછું લઈ લીધું.',
  ask_units: 'કુલ કેટલા નંગ બન્યા? જેમ કે: 40 જાર.',
  ask_hours: 'બનાવવામાં કેટલા કલાક લાગ્યા?',
  hint_order: 'ઓર્ડર આમ બોલો: રેખાબેન, 10 જાર, શનિવાર સુધી, 200 એડવાન્સ.',
  hint_price: 'ખર્ચ આમ બોલો: કેરી 400, તેલ 180, મસાલો 150, જાર 470, 40 જાર બન્યા, 4 કલાક લાગ્યા.',
  hint_payment: 'આમ બોલો: રેખાબેને 250 આપ્યા.',
  price: ['{item} નો એક {unit} ₹{cost} માં પડ્યો. ભાવ ₹{price} રાખો, દરેક {unit} પર ₹{profit} બચશે.', 'એક {unit} નો ખર્ચ ₹{cost} આવ્યો. ₹{price} માં વેચો તો દરેક પર ₹{profit} તમારા, કલાકના ₹{perHour}.'],
  price_plain: '{item} નો ભાવ ₹{price} રાખ્યો.',
  service_price: '{item} નો ભાવ ₹{price} રાખો. {hours} કલાકનું કામ, કલાકના ₹{rate} પ્રમાણે.',
  service_assumed: ' કલાકનો દર ₹{rate} ધાર્યો છે, જુદો હોય તો કહો.',
  order: ["{customer} નો {qty} {item} નો ઓર્ડર {day} માટે લખી લીધો. કુલ ₹{total} થયા, ₹{balance} બાકી છે.", "{customer} નો ઓર્ડર લખી લીધો, {day} માટે {qty} {item}. ₹{paid} મળ્યા અને ₹{balance} બાકી છે."],
  order_delivered: "{customer} નો ઓર્ડર પહોંચી ગયો, લખી લીધું. હજુ ₹{balance} લેવાના છે.",
  order_cancelled: '{customer} નો ઓર્ડર રદ કર્યો.',
  assistant_readback: "તમે મને {assistant} કહેશો.",
  profile_readback: "તમારું નામ {name} છે, અને તમે {town} માં {work} નું કામ કરો છો.",
  details: "{name} વિશે લખેલું છે, {fields}.",
  order_progress: "{customer} ના {qty} {item} માંથી {done} પહોંચી ગયા છે.",
  order_estimate: "{customer} ના {item} નો અંદાજિત ભાવ {total} છે, પાકો થાય ત્યારે બદલીશું.",
  ask_which_item: "કયો ભાવ બદલવો છે?",
  ask_new_price: "{item} નો નવો ભાવ કેટલો રાખું?",
  ask_lower: "હા જી, કેટલા રૂપિયા ઓછા કરું?",
  rate_card_ready: 'નવું રેટ કાર્ડ તૈયાર છે. વોટ્સએપ પર મોકલી દો.',
  today_free: 'આજે કંઈ આપવાનું નથી.',
  ask_naap: "{customer}નું {parts} કેટલું છે?",
  ask_raise: "હા જી, કેટલા રૂપિયા વધારું?",
  payment: ['{customer} પાસેથી ₹{amount} મળ્યા, લખી લીધું. હવે તેમના ₹{balance} બાકી છે.', '₹{amount} નોંધ્યા. {customer} પાસેથી હજુ ₹{balance} લેવાના છે.'],
  payment_clear: ['{customer} પાસેથી ₹{amount} મળી ગયા. હવે તેમનું કંઈ બાકી નથી.', '₹{amount} લખી લીધા. {customer} નો હિસાબ ચોખ્ખો થઈ ગયો.'],
  today: 'આજે {n} કામ છે. આ મહિને ₹{in} આવ્યા, ₹{pending} લેવાના બાકી છે.',
  today_none: 'આજે કોઈ કામ નથી. આ મહિને ₹{in} આવ્યા, ₹{pending} લેવાના બાકી છે.',
  ledger: 'આ મહિને ₹{in} આવ્યા, ₹{out} ખર્ચ થયા, ₹{saved} બચ્યા. ₹{pending} હજુ લેવાના બાકી છે.',
  ledger_minus: 'આ મહિને ₹{in} આવ્યા અને ₹{out} ખર્ચ થયા. ₹{pending} હજુ લેવાના બાકી છે.',
  catalog: 'તમારી ભાવ યાદીમાં {n} વસ્તુઓ છે.',
  catalog_none: 'ભાવ યાદી હજુ ખાલી છે.',
  customers: '{name} ના ₹{balance} બાકી છે. કુલ ₹{total} લેવાના છે.',
  customers_none: 'કોઈના પૈસા બાકી નથી.',
  poster: 'પોસ્ટર તૈયાર છે. વોટ્સએપ પર મોકલી દો.',
  message: '{to} માટે સંદેશ તૈયાર છે.',
  links: '{query} ના વીડિયો અને ફોટા આ રહ્યા.',
  poster_line1: 'ઘરનું બનાવેલું, તાજું અને શુદ્ધ',
  poster_line2: 'ઓર્ડર માટે મેસેજ કરો',
  msg_payment_reminder: 'નમસ્તે {to}, તમારા ઓર્ડરના ₹{balance} બાકી છે. અનુકૂળતાએ મોકલી આપશો. આભાર. {me}',
  msg_order_ready: 'નમસ્તે {to}, તમારો ઓર્ડર તૈયાર છે. અનુકૂળતાએ લઈ જજો. {me}',
  msg_thanks: 'નમસ્તે {to}, ઓર્ડર માટે આભાર. ફરી સેવાની તક આપજો. {me}',
  err_need_name: 'પહેલાં તમારું નામ કહો.',
  err_bad_input: 'આ અધૂરું રહી ગયું. ફરી એક વાર આખું બોલો.',
  err_no_item: '{item} ભાવ યાદીમાં નથી.',
  err_no_item_price: '{item} નો ભાવ હજુ નક્કી નથી. એકનો ભાવ અથવા આખા ઓર્ડરની રકમ કહો.',
  err_at_limit: '{item} નો ભાવ આનાથી આગળ બદલી શકાતો નથી.',
  err_bad_day: 'દિવસ મને બરાબર સંભળાયો નહીં. આજ, કાલ અથવા વારનું નામ બોલો.',
  err_bad_time: 'સમય મને બરાબર સંભળાયો નહીં. જેમ કે: બપોરે 2 વાગ્યે.',
  err_clash: 'તે દિવસે {time} વાગ્યે {customer} નું કામ પહેલેથી છે. બીજો સમય કહો.',
  err_advance_over: 'એડવાન્સ ₹{advance} કુલ ₹{total} કરતાં વધારે છે.',
  err_no_customer: 'આ નામ મને મળ્યું નહીં. બાકીવાળા ગ્રાહકો: {names}.',
  err_no_customer_none: 'આ નામ કોઈ ઓર્ડરમાં મળ્યું નહીં.',
  err_no_balance: '{customer} ના કોઈ પૈસા બાકી નથી.',
  err_over_balance: '{customer} ના ફક્ત ₹{balance} બાકી છે.',
  err_need_amount: '{customer} એ કેટલા પૈસા આપ્યા?',
  err_no_payment: '{customer} ની કોઈ આગળની ચુકવણી મળી નહીં.',
  err_no_order: 'આ ઓર્ડર મને મળ્યો નહીં.',
  err_no_undo: 'પાછું લેવા જેવું કંઈ નથી.',
};

const PA: Table = {
  busy: 'ਹੁਣੇ ਜਵਾਬ ਨਹੀਂ ਦੇ ਸਕੀ, ਸੇਵਾ ਵਿੱਚ ਥੋੜ੍ਹੀ ਦਿੱਕਤ ਹੈ। ਥੋੜ੍ਹੀ ਦੇਰ ਵਿੱਚ ਫਿਰ ਬੋਲੋ।',
  retry: ['ਮਾਫ਼ ਕਰਨਾ, ਆਵਾਜ਼ ਠੀਕ ਤਰ੍ਹਾਂ ਨਹੀਂ ਪਹੁੰਚੀ। ਇੱਕ ਵਾਰ ਫਿਰ ਬੋਲੋਗੇ?', 'ਸ਼ਾਇਦ ਮੇਰੇ ਤੋਂ ਸੁਣਨ ਵਿੱਚ ਗਲਤੀ ਹੋ ਗਈ। ਜ਼ਰਾ ਫਿਰ ਬੋਲੋ ਜੀ।'],
  unsure: [
    'ਮਾਫ਼ ਕਰਨਾ, ਇਹ ਮੈਨੂੰ ਠੀਕ ਤਰ੍ਹਾਂ ਸਮਝ ਨਹੀਂ ਆਇਆ। ਇਉਂ ਬੋਲ ਕੇ ਦੇਖੋ: "ਸ਼ਰਮਾ ਆਂਟੀ, ਦਸ ਜਾਰ, ਸ਼ਨੀਵਾਰ ਤੱਕ" ਜਾਂ "ਇਸ ਮਹੀਨੇ ਦਾ ਹਿਸਾਬ"।',
    'ਸ਼ਾਇਦ ਮੇਰੇ ਤੋਂ ਸੁਣਨ ਵਿੱਚ ਗਲਤੀ ਹੋਈ। ਤੁਸੀਂ ਕਹਿ ਸਕਦੇ ਹੋ: "ਗੁਪਤਾ ਜੀ ਨੇ ਦੋ ਸੌ ਦੇ ਦਿੱਤੇ" ਜਾਂ "ਰੇਟ ਵਧਾਓ"।',
  ],
  first: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਮੈਂ ਆਸ਼ਾ ਹਾਂ। ਪਹਿਲਾਂ ਥੋੜ੍ਹਾ ਆਪਣੇ ਬਾਰੇ ਦੱਸੋ: ਨਾਮ, ਸ਼ਹਿਰ ਅਤੇ ਕੰਮ। ਜਿਵੇਂ: ਮੈਂ ਸੁਨੀਤਾ, ਕਰਨਾਲ ਤੋਂ, ਅੰਬ ਦਾ ਅਚਾਰ ਬਣਾਉਂਦੀ ਹਾਂ।',
  welcome: ['ਸਤ ਸ੍ਰੀ ਅਕਾਲ {name} ਜੀ, ਤੁਹਾਡੀ ਦੁਕਾਨ ਤਿਆਰ ਹੈ। ਤੁਸੀਂ ਬੋਲੋ, ਮੈਂ ਲਿਖਦੀ ਜਾਵਾਂਗੀ।', '{name} ਜੀ, ਆਓ। ਦੁਕਾਨ ਬਣ ਗਈ, ਹੁਣ ਹਿਸਾਬ ਮੇਰੇ ਜ਼ਿੰਮੇ।'],
  hello: ['ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਜੀ। ਅੱਜ ਕੀ ਕਰੀਏ, ਆਰਡਰ ਲਿਖਾਂ ਜਾਂ ਹਿਸਾਬ ਦੇਖੀਏ?', 'ਮੈਂ ਇੱਥੇ ਹੀ ਹਾਂ ਜੀ। ਦੱਸੋ, ਅੱਜ ਕੀ ਲਿਖਣਾ ਹੈ?'],
  thanks: ['ਓ ਜੀ, ਇਸ ਵਿੱਚ ਧੰਨਵਾਦ ਕਾਹਦਾ। ਜਦੋਂ ਲੋੜ ਹੋਵੇ, ਬੱਸ ਬੋਲ ਦਿਓ।', 'ਇਹ ਤਾਂ ਮੇਰਾ ਕੰਮ ਹੈ ਜੀ। ਹੋਰ ਕੁਝ ਲਿਖਣਾ ਹੋਵੇ ਤਾਂ ਦੱਸੋ।'],
  whoami: 'ਮੈਂ ਆਸ਼ਾ ਹਾਂ, ਤੁਹਾਡੇ ਕੰਮ ਦੀ ਸਾਥਣ। ਰੇਟ ਕੱਢਦੀ ਹਾਂ, ਆਰਡਰ ਤੇ ਪੈਸੇ ਲਿਖਦੀ ਹਾਂ, ਹਿਸਾਬ ਰੱਖਦੀ ਹਾਂ।',
  tired: ['ਅੱਜ ਬਹੁਤ ਮਿਹਨਤ ਹੋਈ ਲੱਗਦੀ ਹੈ। ਥੋੜ੍ਹਾ ਆਰਾਮ ਕਰ ਲਓ, ਹਿਸਾਬ ਮੈਂ ਸੰਭਾਲਿਆ ਹੋਇਆ ਹੈ।', 'ਥੱਕ ਗਏ ਹੋਵੋਗੇ। ਪਾਣੀ ਪੀਓ, ਦੋ ਮਿੰਟ ਬੈਠੋ। ਸਭ ਕੁਝ ਮੇਰੇ ਕੋਲ ਲਿਖਿਆ ਹੋਇਆ ਹੈ।'],
  ok: ['ਠੀਕ ਹੈ ਜੀ।', 'ਚੰਗਾ ਜੀ, ਠੀਕ।'],
  no_change: 'ਠੀਕ ਹੈ, ਕੁਝ ਨਹੀਂ ਬਦਲਿਆ।',
  undone: 'ਪਿਛਲਾ ਕੰਮ ਵਾਪਸ ਲੈ ਲਿਆ।',
  ask_units: 'ਕੁੱਲ ਕਿੰਨੇ ਨਗ ਬਣੇ? ਜਿਵੇਂ: 40 ਜਾਰ।',
  ask_hours: 'ਬਣਾਉਣ ਵਿੱਚ ਕਿੰਨੇ ਘੰਟੇ ਲੱਗੇ?',
  hint_order: 'ਆਰਡਰ ਇਉਂ ਬੋਲੋ: ਸ਼ਰਮਾ ਆਂਟੀ, 10 ਜਾਰ, ਸ਼ਨੀਵਾਰ ਤੱਕ, 200 ਐਡਵਾਂਸ।',
  hint_price: 'ਖਰਚਾ ਇਉਂ ਬੋਲੋ: ਅੰਬ 400, ਤੇਲ 180, ਮਸਾਲਾ 150, ਜਾਰ 470, 40 ਜਾਰ ਬਣੇ, 4 ਘੰਟੇ ਲੱਗੇ।',
  hint_payment: 'ਇਉਂ ਬੋਲੋ: ਸ਼ਰਮਾ ਆਂਟੀ ਨੇ 250 ਦੇ ਦਿੱਤੇ।',
  price: ['{item} ਦਾ ਇੱਕ {unit} ₹{cost} ਵਿੱਚ ਪਿਆ। ਰੇਟ ₹{price} ਰੱਖੋ, ਹਰ {unit} ਤੇ ₹{profit} ਬਚਣਗੇ।', 'ਇੱਕ {unit} ਦੀ ਲਾਗਤ ₹{cost} ਆਈ ਹੈ। ₹{price} ਵਿੱਚ ਵੇਚੋ ਤਾਂ ਹਰ ਇੱਕ ਤੇ ₹{profit} ਤੁਹਾਡੇ, ਘੰਟੇ ਦੇ ₹{perHour}।'],
  price_plain: '{item} ਦਾ ਰੇਟ ₹{price} ਰੱਖ ਦਿੱਤਾ।',
  service_price: '{item} ਦਾ ਰੇਟ ₹{price} ਰੱਖੋ। {hours} ਘੰਟੇ ਦਾ ਕੰਮ, ₹{rate} ਘੰਟੇ ਦੇ ਹਿਸਾਬ ਨਾਲ।',
  service_assumed: ' ਘੰਟੇ ਦਾ ਰੇਟ ₹{rate} ਮੰਨਿਆ ਹੈ, ਵੱਖਰਾ ਹੋਵੇ ਤਾਂ ਦੱਸੋ।',
  order: ["{customer} ਦਾ {qty} {item} ਦਾ ਆਰਡਰ {day} ਲਈ ਲਿਖ ਲਿਆ। ਕੁੱਲ ₹{total} ਹੋਏ, ₹{balance} ਬਾਕੀ ਹਨ।", "{customer} ਦਾ ਆਰਡਰ ਲਿਖ ਲਿਆ, {day} ਲਈ {qty} {item}। ₹{paid} ਮਿਲੇ ਅਤੇ ₹{balance} ਬਾਕੀ ਹਨ।"],
  order_delivered: "{customer} ਦਾ ਆਰਡਰ ਪਹੁੰਚ ਗਿਆ, ਲਿਖ ਲਿਆ। ਹਾਲੇ ₹{balance} ਲੈਣੇ ਬਾਕੀ ਹਨ।",
  order_cancelled: '{customer} ਦਾ ਆਰਡਰ ਰੱਦ ਕਰ ਦਿੱਤਾ।',
  assistant_readback: "ਤੁਸੀਂ ਮੈਨੂੰ {assistant} ਕਹੋਗੇ।",
  profile_readback: "ਤੁਹਾਡਾ ਨਾਮ {name} ਹੈ, ਅਤੇ ਤੁਸੀਂ {town} ਵਿੱਚ {work} ਦਾ ਕੰਮ ਕਰਦੇ ਹੋ।",
  details: "{name} ਬਾਰੇ ਲਿਖਿਆ ਹੈ, {fields}।",
  order_progress: "{customer} ਦੇ {qty} {item} ਵਿੱਚੋਂ {done} ਪਹੁੰਚ ਗਏ ਹਨ।",
  order_estimate: "{customer} ਦੇ {item} ਦਾ ਅੰਦਾਜ਼ਨ ਰੇਟ {total} ਹੈ, ਪੱਕਾ ਹੋਣ ਤੇ ਬਦਲ ਦਿਆਂਗੇ।",
  ask_which_item: "ਕਿਸ ਦਾ ਰੇਟ ਬਦਲਣਾ ਹੈ?",
  ask_new_price: "{item} ਦਾ ਨਵਾਂ ਰੇਟ ਕਿੰਨਾ ਰੱਖਾਂ?",
  ask_lower: "ਹਾਂ ਜੀ, ਕਿੰਨੇ ਰੁਪਏ ਘਟਾਵਾਂ?",
  rate_card_ready: 'ਨਵਾਂ ਰੇਟ ਕਾਰਡ ਤਿਆਰ ਹੈ। ਵਟਸਐਪ ਤੇ ਭੇਜ ਦਿਓ।',
  today_free: 'ਅੱਜ ਕੁਝ ਨਹੀਂ ਦੇਣਾ ਹੈ।',
  ask_naap: "{customer} ਦਾ {parts} ਕਿੰਨਾ ਹੈ?",
  ask_raise: "ਹਾਂ ਜੀ, ਕਿੰਨੇ ਰੁਪਏ ਵਧਾਵਾਂ?",
  payment: ['{customer} ਤੋਂ ₹{amount} ਮਿਲੇ, ਲਿਖ ਲਿਆ। ਹੁਣ ਉਨ੍ਹਾਂ ਦੇ ₹{balance} ਬਾਕੀ ਹਨ।', '₹{amount} ਦਰਜ ਕਰ ਦਿੱਤੇ। {customer} ਤੋਂ ਹਾਲੇ ₹{balance} ਹੋਰ ਲੈਣੇ ਹਨ।'],
  payment_clear: ['{customer} ਤੋਂ ₹{amount} ਮਿਲ ਗਏ। ਹੁਣ ਉਨ੍ਹਾਂ ਦਾ ਕੁਝ ਬਾਕੀ ਨਹੀਂ।', '₹{amount} ਲਿਖ ਲਏ। {customer} ਦਾ ਹਿਸਾਬ ਸਾਫ਼ ਹੋ ਗਿਆ।'],
  today: 'ਅੱਜ {n} ਕੰਮ ਹਨ। ਇਸ ਮਹੀਨੇ ₹{in} ਆਏ, ₹{pending} ਲੈਣੇ ਬਾਕੀ ਹਨ।',
  today_none: 'ਅੱਜ ਕੋਈ ਕੰਮ ਨਹੀਂ ਹੈ। ਇਸ ਮਹੀਨੇ ₹{in} ਆਏ, ₹{pending} ਲੈਣੇ ਬਾਕੀ ਹਨ।',
  ledger: 'ਇਸ ਮਹੀਨੇ ₹{in} ਆਏ, ₹{out} ਖਰਚ ਹੋਏ, ₹{saved} ਬਚੇ। ₹{pending} ਹਾਲੇ ਲੈਣੇ ਬਾਕੀ ਹਨ।',
  ledger_minus: 'ਇਸ ਮਹੀਨੇ ₹{in} ਆਏ ਅਤੇ ₹{out} ਖਰਚ ਹੋਏ। ₹{pending} ਹਾਲੇ ਲੈਣੇ ਬਾਕੀ ਹਨ।',
  catalog: 'ਤੁਹਾਡੀ ਰੇਟ ਲਿਸਟ ਵਿੱਚ {n} ਚੀਜ਼ਾਂ ਹਨ।',
  catalog_none: 'ਰੇਟ ਲਿਸਟ ਹਾਲੇ ਖਾਲੀ ਹੈ।',
  customers: '{name} ਦੇ ₹{balance} ਬਾਕੀ ਹਨ। ਕੁੱਲ ₹{total} ਲੈਣੇ ਹਨ।',
  customers_none: 'ਕਿਸੇ ਦਾ ਪੈਸਾ ਬਾਕੀ ਨਹੀਂ ਹੈ।',
  poster: 'ਪੋਸਟਰ ਤਿਆਰ ਹੈ। ਵਟਸਐਪ ਤੇ ਭੇਜ ਦਿਓ।',
  message: '{to} ਲਈ ਸੁਨੇਹਾ ਤਿਆਰ ਹੈ।',
  links: '{query} ਦੇ ਵੀਡੀਓ ਅਤੇ ਫੋਟੋ ਇਹ ਰਹੇ।',
  poster_line1: 'ਘਰ ਦਾ ਬਣਿਆ, ਤਾਜ਼ਾ ਅਤੇ ਸ਼ੁੱਧ',
  poster_line2: 'ਆਰਡਰ ਲਈ ਮੈਸੇਜ ਕਰੋ',
  msg_payment_reminder: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ {to}, ਤੁਹਾਡੇ ਆਰਡਰ ਦੇ ₹{balance} ਬਾਕੀ ਹਨ। ਜਦੋਂ ਸੌਖ ਹੋਵੇ, ਭੇਜ ਦੇਣਾ। ਧੰਨਵਾਦ। {me}',
  msg_order_ready: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ {to}, ਤੁਹਾਡਾ ਆਰਡਰ ਤਿਆਰ ਹੈ। ਜਦੋਂ ਚਾਹੋ ਲੈ ਜਾਣਾ। {me}',
  msg_thanks: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ {to}, ਆਰਡਰ ਲਈ ਧੰਨਵਾਦ। ਫਿਰ ਸੇਵਾ ਦਾ ਮੌਕਾ ਦੇਣਾ। {me}',
  err_need_name: 'ਪਹਿਲਾਂ ਆਪਣਾ ਨਾਮ ਦੱਸੋ ਜੀ।',
  err_bad_input: 'ਇਹ ਅਧੂਰਾ ਰਹਿ ਗਿਆ। ਇੱਕ ਵਾਰ ਫਿਰ ਪੂਰਾ ਬੋਲੋ।',
  err_no_item: '{item} ਰੇਟ ਲਿਸਟ ਵਿੱਚ ਨਹੀਂ ਹੈ।',
  err_no_item_price: '{item} ਦਾ ਰੇਟ ਹਾਲੇ ਤੈਅ ਨਹੀਂ ਹੈ। ਇੱਕ ਦਾ ਰੇਟ ਜਾਂ ਪੂਰੇ ਆਰਡਰ ਦੀ ਰਕਮ ਦੱਸੋ।',
  err_at_limit: '{item} ਦਾ ਰੇਟ ਇਸ ਤੋਂ ਅੱਗੇ ਨਹੀਂ ਬਦਲ ਸਕਦਾ।',
  err_bad_day: 'ਦਿਨ ਮੈਨੂੰ ਠੀਕ ਸੁਣਿਆ ਨਹੀਂ। ਅੱਜ, ਭਲਕੇ ਜਾਂ ਵਾਰ ਦਾ ਨਾਮ ਬੋਲੋ।',
  err_bad_time: 'ਸਮਾਂ ਮੈਨੂੰ ਠੀਕ ਸੁਣਿਆ ਨਹੀਂ। ਜਿਵੇਂ: ਦੁਪਹਿਰ 2 ਵਜੇ।',
  err_clash: 'ਉਸ ਦਿਨ {time} ਤੇ {customer} ਦਾ ਕੰਮ ਪਹਿਲਾਂ ਤੋਂ ਹੈ। ਹੋਰ ਸਮਾਂ ਦੱਸੋ।',
  err_advance_over: 'ਐਡਵਾਂਸ ₹{advance} ਕੁੱਲ ₹{total} ਤੋਂ ਵੱਧ ਹੈ।',
  err_no_customer: 'ਇਹ ਨਾਮ ਮੈਨੂੰ ਨਹੀਂ ਮਿਲਿਆ। ਬਾਕੀ ਵਾਲੇ ਗਾਹਕ: {names}।',
  err_no_customer_none: 'ਇਹ ਨਾਮ ਕਿਸੇ ਆਰਡਰ ਵਿੱਚ ਨਹੀਂ ਮਿਲਿਆ।',
  err_no_balance: '{customer} ਦਾ ਕੋਈ ਪੈਸਾ ਬਾਕੀ ਨਹੀਂ ਹੈ।',
  err_over_balance: '{customer} ਦੇ ਸਿਰਫ਼ ₹{balance} ਬਾਕੀ ਹਨ।',
  err_need_amount: '{customer} ਨੇ ਕਿੰਨੇ ਪੈਸੇ ਦਿੱਤੇ?',
  err_no_payment: '{customer} ਦਾ ਕੋਈ ਪਿਛਲਾ ਭੁਗਤਾਨ ਨਹੀਂ ਮਿਲਿਆ।',
  err_no_order: 'ਇਹ ਆਰਡਰ ਮੈਨੂੰ ਨਹੀਂ ਮਿਲਿਆ।',
  err_no_undo: 'ਵਾਪਸ ਲੈਣ ਲਈ ਕੁਝ ਨਹੀਂ ਹੈ।',
};

const TA: Table = {
  busy: 'இப்போது பதில் சொல்ல முடியவில்லை, சேவையில் சிறு தடங்கல். சற்று நேரத்தில் மீண்டும் சொல்லுங்கள்.',
  retry: ['மன்னிக்கவும், குரல் சரியாகக் கேட்கவில்லை. இன்னொரு முறை சொல்வீர்களா?', 'நான் சரியாகக் கேட்கவில்லை போல. கொஞ்சம் மறுபடி சொல்லுங்கள்.'],
  unsure: [
    'மன்னிக்கவும், இது எனக்குச் சரியாகப் புரியவில்லை. இப்படிச் சொல்லிப் பாருங்கள்: "லட்சுமி அக்கா, பத்து ஜார், சனிக்கிழமைக்குள்" அல்லது "இந்த மாத கணக்கு".',
    'நான் தவறாகக் கேட்டிருக்கலாம். நீங்கள் சொல்லலாம்: "குப்தா ஜி இருநூறு கொடுத்தார்" அல்லது "விலையை ஏற்று".',
  ],
  first: 'வணக்கம், நான் ஆஷா. முதலில் உங்களைப் பற்றிக் கொஞ்சம் சொல்லுங்கள்: பெயர், ஊர், வேலை. உதாரணம்: நான் சுனிதா, கர்னாலில் இருந்து, மாங்காய் ஊறுகாய் செய்கிறேன்.',
  welcome: ['வணக்கம் {name}, உங்கள் கடை தயார். நீங்கள் சொல்லுங்கள், நான் எழுதிக்கொண்டே வருகிறேன்.', 'வாங்க {name}. கடை அமைந்துவிட்டது, இனி கணக்கு என் பொறுப்பு.'],
  hello: ['வணக்கம். இன்று என்ன செய்யலாம், ஆர்டர் எழுதவா, கணக்கு பார்க்கவா?', 'வணக்கம், நான் இங்கேதான் இருக்கிறேன். சொல்லுங்கள், இன்று என்ன எழுத வேண்டும்?'],
  thanks: ['அட, இதற்கு நன்றி எதற்கு. தேவைப்படும்போது சொன்னால் போதும்.', 'இது என் வேலைதானே. வேறு ஏதாவது எழுத வேண்டுமென்றால் சொல்லுங்கள்.'],
  whoami: 'நான் ஆஷா, உங்கள் தொழிலின் துணை. விலை கணக்கிடுகிறேன், ஆர்டரும் பணமும் எழுதுகிறேன், கணக்கு வைக்கிறேன்.',
  tired: ['இன்று நிறைய வேலை போலிருக்கிறது. கொஞ்சம் ஓய்வெடுங்கள், கணக்கை நான் பார்த்துக்கொள்கிறேன்.', 'களைப்பாக இருப்பீர்கள். தண்ணீர் குடித்து இரண்டு நிமிடம் உட்காருங்கள். எல்லாம் என்னிடம் எழுதி இருக்கிறது.'],
  ok: ['சரி.', 'சரிங்க.'],
  no_change: 'சரி, எதுவும் மாறவில்லை.',
  undone: 'கடைசி மாற்றத்தைத் திரும்பப் பெற்றுவிட்டேன்.',
  ask_units: 'மொத்தம் எத்தனை எண்ணிக்கை வந்தது? உதாரணம்: 40 ஜார்.',
  ask_hours: 'செய்ய எத்தனை மணி நேரம் ஆனது?',
  hint_order: 'ஆர்டரை இப்படிச் சொல்லுங்கள்: லட்சுமி அக்கா, 10 ஜார், சனிக்கிழமைக்குள், 200 முன்பணம்.',
  hint_price: 'செலவை இப்படிச் சொல்லுங்கள்: மாங்காய் 400, எண்ணெய் 180, மசாலா 150, ஜார் 470, 40 ஜார் வந்தது, 4 மணி நேரம் ஆனது.',
  hint_payment: 'இப்படிச் சொல்லுங்கள்: லட்சுமி அக்கா 250 கொடுத்தார்.',
  price: ['{item} ஒரு {unit} செய்ய ₹{cost} ஆகிறது. விலை ₹{price} வையுங்கள், ஒவ்வொரு {unit} க்கும் ₹{profit} மிஞ்சும்.', 'ஒரு {unit} க்கு செலவு ₹{cost}. ₹{price} க்கு விற்றால் ஒவ்வொன்றிலும் ₹{profit} உங்களுக்கு, மணிக்கு ₹{perHour}.'],
  price_plain: '{item} விலை ₹{price} என வைத்துவிட்டேன்.',
  service_price: '{item} க்கு ₹{price} வாங்குங்கள். {hours} மணி நேர வேலை, மணிக்கு ₹{rate} கணக்கில்.',
  service_assumed: ' மணிக்கு ₹{rate} என்று எடுத்துக்கொண்டேன், வேறாக இருந்தால் சொல்லுங்கள்.',
  order: ["{customer} அவர்களின் {qty} {item} ஆர்டரை {day} க்கு எழுதிவிட்டேன். மொத்தம் ₹{total}, இன்னும் ₹{balance} பாக்கி இருக்கிறது.", "{customer} ஆர்டரை எழுதிவிட்டேன், {day} க்கு {qty} {item}. ₹{paid} வந்தது, இன்னும் ₹{balance} வர வேண்டும்."],
  order_delivered: "{customer} ஆர்டர் போய்ச் சேர்ந்தது, எழுதிவிட்டேன். இன்னும் ₹{balance} வர வேண்டும்.",
  order_cancelled: '{customer} ஆர்டரை ரத்து செய்துவிட்டேன்.',
  assistant_readback: "என்னை {assistant} என்று அழைப்பீர்கள்.",
  profile_readback: "உங்கள் பெயர் {name}, நீங்கள் {town} இல் {work} வேலை செய்கிறீர்கள்.",
  details: "{name} பற்றி எழுதியிருப்பது, {fields}.",
  order_progress: "{customer} அவர்களின் {qty} {item} இல் {done} போய்ச் சேர்ந்துவிட்டது.",
  order_estimate: "{customer} அவர்களின் {item} தோராயமான விலை {total}, உறுதியானதும் மாற்றலாம்.",
  ask_which_item: "எதன் விலையை மாற்ற வேண்டும்?",
  ask_new_price: "{item} புதிய விலை எவ்வளவு வைக்கட்டும்?",
  ask_lower: "சரி, எவ்வளவு ரூபாய் குறைக்கட்டும்?",
  rate_card_ready: 'புதிய விலைப் பட்டியல் தயார். வாட்ஸ்அப்பில் அனுப்புங்கள்.',
  today_free: 'இன்று கொடுக்க வேண்டியது எதுவும் இல்லை.',
  ask_naap: "{customer} அவர்களின் {parts} எவ்வளவு?",
  ask_raise: "சரி, எவ்வளவு ரூபாய் ஏற்றட்டும்?",
  payment: ['{customer} இடமிருந்து ₹{amount} வந்தது, எழுதிவிட்டேன். இன்னும் ₹{balance} பாக்கி இருக்கிறது.', '₹{amount} பதிவு செய்தேன். {customer} இன்னும் ₹{balance} தர வேண்டும்.'],
  payment_clear: ['{customer} இடமிருந்து ₹{amount} வந்துவிட்டது. இனி அவர்கள் பாக்கி எதுவும் இல்லை.', '₹{amount} எழுதிவிட்டேன். {customer} கணக்கு முடிந்தது.'],
  today: 'இன்று {n} வேலைகள் இருக்கின்றன. இந்த மாதம் ₹{in} வந்தது, ₹{pending} இன்னும் வர வேண்டும்.',
  today_none: 'இன்று வேலை எதுவும் இல்லை. இந்த மாதம் ₹{in} வந்தது, ₹{pending} இன்னும் வர வேண்டும்.',
  ledger: 'இந்த மாதம் ₹{in} வந்தது, ₹{out} செலவானது, ₹{saved} மிஞ்சியது. ₹{pending} இன்னும் வர வேண்டும்.',
  ledger_minus: 'இந்த மாதம் ₹{in} வந்தது, ₹{out} செலவானது. ₹{pending} இன்னும் வர வேண்டும்.',
  catalog: 'உங்கள் விலைப் பட்டியலில் {n} பொருட்கள் உள்ளன.',
  catalog_none: 'விலைப் பட்டியல் இன்னும் காலியாக உள்ளது.',
  customers: '{name} ₹{balance} தர வேண்டும். மொத்தம் ₹{total} வர வேண்டும்.',
  customers_none: 'யாரும் பணம் தர வேண்டியதில்லை.',
  poster: 'போஸ்டர் தயார். வாட்ஸ்அப்பில் அனுப்புங்கள்.',
  message: '{to} க்கான செய்தி தயார்.',
  links: '{query} க்கான வீடியோக்களும் படங்களும் இதோ.',
  poster_line1: 'வீட்டில் செய்தது, புதியது, தூய்மையானது',
  poster_line2: 'ஆர்டருக்கு மெசேஜ் செய்யுங்கள்',
  msg_payment_reminder: 'வணக்கம் {to}, உங்கள் ஆர்டருக்கு ₹{balance} பாக்கி உள்ளது. வசதிப்படும்போது அனுப்புங்கள். நன்றி. {me}',
  msg_order_ready: 'வணக்கம் {to}, உங்கள் ஆர்டர் தயார். வசதிப்படும்போது வாங்கிக்கொள்ளுங்கள். {me}',
  msg_thanks: 'வணக்கம் {to}, ஆர்டருக்கு நன்றி. மீண்டும் வாய்ப்பு தாருங்கள். {me}',
  err_need_name: 'முதலில் உங்கள் பெயரைச் சொல்லுங்கள்.',
  err_bad_input: 'இது பாதியில் நின்றுவிட்டது. இன்னொரு முறை முழுதாகச் சொல்லுங்கள்.',
  err_no_item: '{item} விலைப் பட்டியலில் இல்லை.',
  err_no_item_price: '{item} க்கு இன்னும் விலை இல்லை. ஒன்றின் விலை அல்லது முழு ஆர்டர் தொகையைச் சொல்லுங்கள்.',
  err_at_limit: '{item} விலையை இதற்கு மேல் மாற்ற முடியாது.',
  err_bad_day: 'நாள் எனக்குச் சரியாகக் கேட்கவில்லை. இன்று, நாளை அல்லது கிழமையின் பெயரைச் சொல்லுங்கள்.',
  err_bad_time: 'நேரம் எனக்குச் சரியாகக் கேட்கவில்லை. உதாரணம்: மதியம் 2 மணி.',
  err_clash: 'அன்று {time} க்கு {customer} வேலை ஏற்கனவே உள்ளது. வேறு நேரம் சொல்லுங்கள்.',
  err_advance_over: 'முன்பணம் ₹{advance} மொத்தம் ₹{total} ஐ விட அதிகம்.',
  err_no_customer: 'இந்தப் பெயர் கிடைக்கவில்லை. பாக்கி உள்ளவர்கள்: {names}.',
  err_no_customer_none: 'இந்தப் பெயர் எந்த ஆர்டரிலும் இல்லை.',
  err_no_balance: '{customer} பாக்கி எதுவும் இல்லை.',
  err_over_balance: '{customer} பாக்கி ₹{balance} மட்டுமே.',
  err_need_amount: '{customer} எவ்வளவு கொடுத்தார்?',
  err_no_payment: '{customer} முன்பு கொடுத்த பணம் எதுவும் கிடைக்கவில்லை.',
  err_no_order: 'இந்த ஆர்டர் கிடைக்கவில்லை.',
  err_no_undo: 'திரும்பப் பெற எதுவும் இல்லை.',
};

const TE: Table = {
  busy: 'ఇప్పుడు సమాధానం చెప్పలేకపోయాను, సేవలో చిన్న ఇబ్బంది ఉంది. కాసేపటికి మళ్ళీ చెప్పండి.',
  retry: ['క్షమించండి, మాట సరిగ్గా వినిపించలేదు. ఇంకోసారి చెప్తారా?', 'నేను సరిగ్గా వినలేదనుకుంటా. కొంచెం మళ్ళీ చెప్పండి.'],
  unsure: [
    'క్షమించండి, ఇది నాకు సరిగ్గా అర్థం కాలేదు. ఇలా చెప్పి చూడండి: "లక్ష్మి అక్క, పది జార్లు, శనివారం లోపు" లేదా "ఈ నెల లెక్క".',
    'నేను తప్పుగా విని ఉండవచ్చు. మీరు ఇలా అనవచ్చు: "గుప్తా గారు రెండు వందలు ఇచ్చారు" లేదా "ధర పెంచు".',
  ],
  first: 'నమస్తే, నేను ఆశ. ముందు మీ గురించి కొంచెం చెప్పండి: పేరు, ఊరు, పని. ఉదాహరణకు: నేను సునీత, కర్నాల్ నుండి, మామిడి ఊరగాయ చేస్తాను.',
  welcome: ['నమస్తే {name} గారు, మీ దుకాణం సిద్ధం. మీరు చెప్పండి, నేను రాస్తూ ఉంటాను.', 'రండి {name} గారు. దుకాణం తయారైంది, ఇక లెక్క నా బాధ్యత.'],
  hello: ['నమస్తే. ఈ రోజు ఏం చేద్దాం, ఆర్డర్ రాయనా, లెక్క చూద్దామా?', 'నమస్తే, నేను ఇక్కడే ఉన్నాను. చెప్పండి, ఈ రోజు ఏం రాయాలి?'],
  thanks: ['అయ్యో, దీనికి థాంక్స్ ఎందుకండి. అవసరమైనప్పుడు చెప్తే చాలు.', 'ఇది నా పనే కదండి. ఇంకేమైనా రాయాలంటే చెప్పండి.'],
  whoami: 'నేను ఆశ, మీ పనిలో తోడు. ధర లెక్కిస్తాను, ఆర్డర్లు, డబ్బు రాస్తాను, లెక్క ఉంచుతాను.',
  tired: ['ఈ రోజు చాలా పని అయినట్టుంది. కొంచెం విశ్రాంతి తీసుకోండి, లెక్క నేను చూసుకుంటున్నాను.', 'అలసిపోయి ఉంటారు. నీళ్ళు తాగి రెండు నిమిషాలు కూర్చోండి. అంతా నా దగ్గర రాసి ఉంది.'],
  ok: ['సరే.', 'సరేనండి.'],
  no_change: 'సరే, ఏమీ మారలేదు.',
  undone: 'చివరి మార్పును వెనక్కి తీసుకున్నాను.',
  ask_units: 'మొత్తం ఎన్ని తయారయ్యాయి? ఉదాహరణకు: 40 జార్లు.',
  ask_hours: 'చేయడానికి ఎన్ని గంటలు పట్టింది?',
  hint_order: 'ఆర్డర్ ఇలా చెప్పండి: లక్ష్మి అక్క, 10 జార్లు, శనివారం లోపు, 200 అడ్వాన్స్.',
  hint_price: 'ఖర్చు ఇలా చెప్పండి: మామిడి 400, నూనె 180, మసాలా 150, జార్లు 470, 40 జార్లు అయ్యాయి, 4 గంటలు పట్టింది.',
  hint_payment: 'ఇలా చెప్పండి: లక్ష్మి అక్క 250 ఇచ్చారు.',
  price: ['{item} ఒక {unit} కు ₹{cost} ఖర్చయింది. ధర ₹{price} పెట్టండి, ప్రతి {unit} మీద ₹{profit} మిగులుతుంది.', 'ఒక {unit} ఖర్చు ₹{cost}. ₹{price} కు అమ్మితే ఒక్కోదాని మీద ₹{profit} మీకు, గంటకు ₹{perHour}.'],
  price_plain: '{item} ధర ₹{price} గా పెట్టాను.',
  service_price: '{item} కు ₹{price} తీసుకోండి. {hours} గంటల పని, గంటకు ₹{rate} లెక్కన.',
  service_assumed: ' గంటకు ₹{rate} అనుకున్నాను, వేరే అయితే చెప్పండి.',
  order: ["{customer} గారి {qty} {item} ఆర్డర్ {day} కి రాసేశాను. మొత్తం ₹{total}, ఇంకా ₹{balance} బాకీ ఉంది.", "{customer} ఆర్డర్ రాసుకున్నాను, {day} కి {qty} {item}. ₹{paid} వచ్చింది, ఇంకా ₹{balance} రావాలి."],
  order_delivered: "{customer} ఆర్డర్ చేరింది, రాసుకున్నాను. ఇంకా ₹{balance} రావాలి.",
  order_cancelled: '{customer} ఆర్డర్ రద్దు చేశాను.',
  assistant_readback: "మీరు నన్ను {assistant} అని పిలుస్తారు.",
  profile_readback: "మీ పేరు {name}, మీరు {town} లో {work} పని చేస్తారు.",
  details: "{name} గురించి రాసింది, {fields}.",
  order_progress: "{customer} గారి {qty} {item} లో {done} చేరాయి.",
  order_estimate: "{customer} గారి {item} అంచనా ధర {total}, ఖరారయ్యాక మారుద్దాం.",
  ask_which_item: "దేని ధర మార్చాలి?",
  ask_new_price: "{item} కొత్త ధర ఎంత పెట్టాలి?",
  ask_lower: "సరే, ఎన్ని రూపాయలు తగ్గించాలి?",
  rate_card_ready: 'కొత్త రేట్ కార్డ్ సిద్ధం. వాట్సాప్‌లో పంపండి.',
  today_free: 'ఈ రోజు ఇవ్వాల్సింది ఏమీ లేదు.',
  ask_naap: "{customer} గారి {parts} ఎంత?",
  ask_raise: "సరే, ఎన్ని రూపాయలు పెంచాలి?",
  payment: ['{customer} నుండి ₹{amount} వచ్చింది, రాసుకున్నాను. ఇంకా ₹{balance} బాకీ ఉంది.', '₹{amount} నమోదు చేశాను. {customer} ఇంకా ₹{balance} ఇవ్వాలి.'],
  payment_clear: ['{customer} నుండి ₹{amount} వచ్చేసింది. ఇక వారి బాకీ ఏమీ లేదు.', '₹{amount} రాసుకున్నాను. {customer} లెక్క పూర్తయింది.'],
  today: 'ఈ రోజు {n} పనులు ఉన్నాయి. ఈ నెల ₹{in} వచ్చింది, ₹{pending} ఇంకా రావాలి.',
  today_none: 'ఈ రోజు పని ఏమీ లేదు. ఈ నెల ₹{in} వచ్చింది, ₹{pending} ఇంకా రావాలి.',
  ledger: 'ఈ నెల ₹{in} వచ్చింది, ₹{out} ఖర్చయింది, ₹{saved} మిగిలింది. ₹{pending} ఇంకా రావాలి.',
  ledger_minus: 'ఈ నెల ₹{in} వచ్చింది, ₹{out} ఖర్చయింది. ₹{pending} ఇంకా రావాలి.',
  catalog: 'మీ ధరల పట్టికలో {n} వస్తువులు ఉన్నాయి.',
  catalog_none: 'ధరల పట్టిక ఇంకా ఖాళీగా ఉంది.',
  customers: '{name} ₹{balance} ఇవ్వాలి. మొత్తం ₹{total} రావాలి.',
  customers_none: 'ఎవరూ డబ్బు ఇవ్వాల్సింది లేదు.',
  poster: 'పోస్టర్ సిద్ధం. వాట్సాప్‌లో పంపండి.',
  message: '{to} కోసం సందేశం సిద్ధం.',
  links: '{query} వీడియోలు, ఫోటోలు ఇవిగో.',
  poster_line1: 'ఇంట్లో చేసినది, తాజాది, స్వచ్ఛమైనది',
  poster_line2: 'ఆర్డర్ కోసం మెసేజ్ చేయండి',
  msg_payment_reminder: 'నమస్తే {to}, మీ ఆర్డర్‌కు ₹{balance} బాకీ ఉంది. వీలైనప్పుడు పంపండి. ధన్యవాదాలు. {me}',
  msg_order_ready: 'నమస్తే {to}, మీ ఆర్డర్ సిద్ధం. వీలైనప్పుడు తీసుకెళ్ళండి. {me}',
  msg_thanks: 'నమస్తే {to}, ఆర్డర్‌కు ధన్యవాదాలు. మళ్ళీ అవకాశం ఇవ్వండి. {me}',
  err_need_name: 'ముందు మీ పేరు చెప్పండి.',
  err_bad_input: 'ఇది సగంలో ఆగిపోయింది. ఇంకోసారి పూర్తిగా చెప్పండి.',
  err_no_item: '{item} ధరల పట్టికలో లేదు.',
  err_no_item_price: '{item} కు ఇంకా ధర లేదు. ఒకదాని ధర లేదా మొత్తం ఆర్డర్ మొత్తం చెప్పండి.',
  err_at_limit: '{item} ధరను ఇంతకు మించి మార్చలేను.',
  err_bad_day: 'రోజు నాకు సరిగ్గా వినిపించలేదు. ఈ రోజు, రేపు లేదా వారం పేరు చెప్పండి.',
  err_bad_time: 'సమయం నాకు సరిగ్గా వినిపించలేదు. ఉదాహరణకు: మధ్యాహ్నం 2 గంటలకు.',
  err_clash: 'ఆ రోజు {time} కు {customer} పని ముందే ఉంది. వేరే సమయం చెప్పండి.',
  err_advance_over: 'అడ్వాన్స్ ₹{advance} మొత్తం ₹{total} కంటే ఎక్కువ.',
  err_no_customer: 'ఈ పేరు దొరకలేదు. బాకీ ఉన్నవారు: {names}.',
  err_no_customer_none: 'ఈ పేరు ఏ ఆర్డర్‌లోనూ లేదు.',
  err_no_balance: '{customer} బాకీ ఏమీ లేదు.',
  err_over_balance: '{customer} బాకీ ₹{balance} మాత్రమే.',
  err_need_amount: '{customer} ఎంత ఇచ్చారు?',
  err_no_payment: '{customer} ఇంతకు ముందు ఇచ్చిన డబ్బు ఏదీ దొరకలేదు.',
  err_no_order: 'ఈ ఆర్డర్ దొరకలేదు.',
  err_no_undo: 'వెనక్కి తీసుకోవడానికి ఏమీ లేదు.',
};

const LINES: Record<Lang, Table> = withHl({ hi: HI, en: EN, mr: MR, gu: GU, pa: PA, ta: TA, te: TE });

type Vars = Record<string, string | number | undefined>;

const AND: Record<Lang, string> = { hl: "aur", hi: "और", en: "and", mr: "आणि", gu: "અને", pa: "ਅਤੇ", ta: "மற்றும்", te: "మరియు" };

/** "a", "a और b", "a, b और c": a spoken list joined the way a person says it. */
export function listOf(parts: string[], lang: Lang): string {
  const xs = parts.map((p) => p.trim()).filter(Boolean);
  if (xs.length <= 1) return xs.join('');
  return xs.slice(0, -1).join(', ') + ' ' + (AND[lang] ?? AND.en) + ' ' + xs[xs.length - 1];
}


const variantsOf = (t: Tpl): readonly string[] => (typeof t === 'string' ? [t] : t);

/** A small stable hash of her words, so the same input always picks the same variant. */
export function hashOf(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** 1200 -> "1,200", 120000 -> "1,20,000": the way amounts are written in India. */
export function indianNumber(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  const [whole, frac] = String(Math.abs(n)).split('.');
  const last3 = whole.slice(-3);
  const rest = whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return (n < 0 ? '-' : '') + (rest ? `${rest},${last3}` : last3) + (frac ? `.${frac}` : '');
}

/** The line in her language. `seed` picks among variants; without it the first is used. */
export function line(key: LineKey, lang: Lang, vars: Vars = {}, seed?: string): string {
  const every = variantsOf((LINES[lang] ?? LINES.hi)[key] ?? LINES.en[key]);
  // A wording that would say "₹0 received" is skipped when nothing was received.
  const fit = every.filter((t) => !/\{(paid|amount|advance)\}/.test(t) || ['paid', 'amount', 'advance'].every((k) => !(k in vars) || vars[k] !== 0));
  const all = fit.length ? fit : every;
  const tpl = all[seed === undefined ? 0 : hashOf(seed) % all.length];
  return tpl
    .replace(/\{(\w+)\}/g, (_, k: string) => {
      const v = vars[k];
      return typeof v === 'number' ? indianNumber(v) : String(v ?? '');
    })
    .replace(/\s+/g, ' ')
    .trim();
}

/** Every wording of a line in every language: the canned lines, for tests and evals. */
export function allLines(key: LineKey): string[] {
  return (Object.keys(LINES) as Lang[]).flatMap((l) => [...variantsOf(LINES[l][key])]);
}

/** Every canned line with no blanks to fill, in every language. A model reply should never equal one. */
export function everyLine(): string[] {
  return (Object.keys(HI) as LineKey[]).flatMap((k) => allLines(k)).filter((t) => !t.includes('{'));
}

/** True when `text` is exactly this line in any language (used to recognise the brain's own questions). */
export function isLine(key: LineKey, text: string): boolean {
  return allLines(key).includes(text.trim());
}

/** The one-sentence reply for a card, used by the demo brain and when the guard rejects a reply. */
export function fallbackLine(card: Card, lang: Lang, extra: { today?: string; seed?: string } = {}): string {
  const L = (key: LineKey, vars: Vars = {}) => line(key, lang, vars, extra.seed);
  switch (card.kind) {
    case 'price': {
      const it = card.item;
      if (!it.sheet || it.sheet.lines.length === 0 || it.unitCost === undefined) {
        return L('price_plain', { item: it.name, price: it.price });
      }
      return L('price', {
        item: it.name,
        unit: it.unit,
        cost: it.unitCost,
        price: it.price,
        profit: card.profitPerUnit,
        perHour: card.perHour,
      });
    }
    case 'service_price':
      return (
        L('service_price', { item: card.item.name, price: card.item.price, hours: card.hours, rate: card.hourlyRate }) +
        (card.assumedRate ? ' ' + L('service_assumed', { rate: card.hourlyRate }) : '')
      );
    case 'order': {
      const o = card.order;
      if (o.estimate && o.status!=='cancelled') return L('order_estimate', { customer: o.customer, item: o.item, total: money(o.total) });
      if (o.status === 'open' && o.fulfilled) return L('order_progress', { customer: o.customer, item: o.item, qty: o.qty, done: o.fulfilled });
      if (o.status === 'cancelled') return L('order_cancelled', { customer: o.customer });
      if (o.status === 'delivered') return L('order_delivered', { customer: o.customer, balance: card.balance });
      return L('order', {
        customer: o.customer,
        qty: o.qty,
        item: o.item,
        day: formatDay(o.due, lang, extra.today),
        total: o.total,
        paid: o.paid,
        balance: card.balance,
      });
    }
    case 'payment':
      return L(card.balance > 0 ? 'payment' : 'payment_clear', { customer: card.customer, amount: card.amount, balance: card.balance });
    case 'today':
      return L(card.due.length ? 'today' : 'today_none', { n: card.due.length, in: card.month.in, pending: card.month.pending });
    case 'ledger':
      return L(card.saved >= 0 ? 'ledger' : 'ledger_minus', { in: card.in, out: card.out, saved: card.saved, pending: card.pending });
    case 'report': return [card.title,...card.rows.map(r => r.label + ' ' + r.value)].join('. ');
    case 'details':
      if (!card.customer.fields.length) return card.customer.name;
      return L('details', { name: card.customer.name, fields: listOf(card.customer.fields.map(f => f.label + ' ' + f.value), lang) });
    case 'catalog':
      return L(card.items.length ? 'catalog' : 'catalog_none', { n: card.items.length });
    case 'customers': {
      const owing = card.rows.filter((r) => r.balance > 0);
      if (!owing.length) return L('customers_none');
      return L('customers', { name: owing[0].name, balance: owing[0].balance, total: owing.reduce((s, r) => s + r.balance, 0) });
    }
    case 'poster':
      return L('poster');
    case 'message':
      return L('message', { to: card.to });
    case 'links':
      return L('links', { query: card.query });
  }
}

/**
 * Her profile said back as a sentence, not a list of fields: "आपका नाम सुनीता है, और आप करनाल में
 * अचार का काम करती हैं।" For the readback before a profile is saved.
 */
export function profileSentence(p: { name?: string; town?: string; work?: string; assistant?: string }, lang: Lang): string {
  const parts: string[] = [];
  if (p.name && p.town && p.work) parts.push(line('profile_readback', lang, { name: p.name, town: p.town, work: p.work }));
  else {
    const bits = [p.name, p.work, p.town].filter((x): x is string => !!x?.trim());
    if (bits.length) parts.push(listOf(bits, lang) + (lang === 'hi' || lang === 'pa' ? '।' : '.'));
  }
  if (p.assistant) parts.push(line('assistant_readback', lang, { assistant: p.assistant }));
  return parts.join(' ');
}
