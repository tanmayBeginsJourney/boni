import type { Lang, Profile } from '../../shared/types.js';
import { addDays, formatDay, formatTime } from '../../shared/dates.js';

const words: Record<string,string> = {
  'क्या':'kya','करना':'karna','कविता':'Kavita','थ्रेडिंग':'Threading','फेशियल':'Facial','कितना':'kitna','कितने':'kitne','मिला':'mila','आए':'aaye','लेने':'lene','कैसे':'kaise','लूँ':'loon','किसका':'kiska','फ़ोटो':'Photo','फोटो':'Photo','बुक':'book','सर्विस':'service','दुकान':'dukaan','आपको':'aapko','कॉल':'call','खाली':'khaali','दिसंबर':'Dec','जनवरी':'Jan','मेरी':'meri','पहले':'pehle','अभी':'abhi','बोलिए':'boliye','सुनाना':'sunana','भाषा':'Bhasha','पढ़कर':'padhkar','गहरा':'gehra','करती':'karti','दूसरी':'doosri','चाहती':'chahti','पिछला':'pichhla','बदलना':'badalna','सुबह':'subah','रात':'raat','शाम':'shaam','दोपहर':'dopahar','बताना':'batana','कुछ':'kuch','नया':'naya','आपने':'aapne','महीने':'mahine','इस':'is','यह':'yeh','हो':'ho','देखें':'dekhein','जोड़ें':'jodein','हुआ':'hua','फिर':'phir','खाता':'khata','दाम':'daam','भाव':'bhaav','या':'ya','और':'aur','कीजिए':'kijiye','चुना':'chuna','होने':'hone','किया':'kiya','गलत':'galat','दिया':'diya','करूँ':'karoon','चाहिये':'chahiye','बहुत':'bahut','थोड़ा':'thoda','वापस':'waapas','बही':'bahi','हफ़्ते':'hafte','हम':'hum','अपना':'apna','अपनी':'apni',
  'साथी':'Asha','नमस्ते':'Namaste','एंट्री':'Entry','लें':'lein','दिलाओ':'dilao','मिटाएँ':'mitaayein','बंद':'Band','हाँजी':'Haanji','कमीज':'Kameez','सीना':'Seena','कंधा':'Kandha','लंबाई':'Lambai','कमर':'Kamar','बाज़ू':'Baazu','आप':'aap','आपका':'aapka','आपकी':'aapki','मैं':'main','हूँ':'hoon',
  'की':'ki','आज':'Aaj','कल':'Kal','है':'hai','हैं':'hain','जी':'ji','से':'se','का':'ka','के':'ke','में':'mein',
  'स्कैन':'scan','करके':'karke','पेमेंट':'payment','जार':'jar','पैकेट':'packet','किलो':'kilo',
  'ब्यूटी':'Beauty','आइब्रो':'Eyebrows','सीमा':'Seema','सपना':'Sapna','नीतू':'Neetu','प्रिया':'Priya','लेडीज़':'Ladies','लेडीज':'Ladies','ब्लाउज़':'blouse','ब्लाउज':'blouse','सलवार':'salwar','बत्रा':'Batra','आंटी':'aunty','गला':'Gala','कमला':'Kamla','उषा':'Usha','बबीता':'Babita','जसलीन':'Jasleen','नींबू':'nimbu','रानी':'Rani','टेलर्स':'Tailors','टेलर':'tailor','अंजलि':'Anjali','रजनी':'Rajni','सुमन':'Suman','कोमल':'Komal','सरोज':'Saroj','हरी':'hari','मिर्च':'mirch','कुर्ती':'kurti','लगाना':'lagana','ऑफ़':'off','सेल':'sale','दिवाली':'Diwali','पोस्टर':'poster','हेयरस्टाइल':'hairstyle',
  'पूजा':'Pooja','रेखा':'Rekha','शर्मा':'Sharma','मीना':'Meena','रोहतक':'Rohtak','सूट':'suit','सिलाई':'silai','दुल्हन':'dulhan','मेकअप':'makeup','गुप्ता':'Gupta','वर्मा':'Verma','करनाल':'Karnal','पानीपत':'Panipat','रीता':'Rita','सुनीता':'Sunita','नेहा':'Neha','आशा':'Asha','रवि':'Ravi','नहीं':'Nahi',
  'मेहंदी':'mehndi','अचार':'achaar','पार्लर':'parlour','पैसे':'paise','दिए':'diye','लिए':'liye','चाहिए':'chahiye',
  'बाकी':'baaki','रुपये':'rupaye','सही':'sahi','हाँ':'Haan','ऑर्डर':'order','बुकिंग':'booking','हिसाब':'hisaab',
  'यूपीआई':'UPI','नकद':'cash','नाम':'naam','बजे':'baje','कुल':'Total','काम':'kaam','मिले':'mile','खर्च':'kharch',
  'लिखो':'bolo','लिखिए':'boliye','बताइए':'bataiye','करें':'karein','गया':'gaya','लिख':'likh','लिया':'liya',
  'अडवांस':'advance','एडवांस':'advance','बचा':'bacha','रहे':'rahe','रखें':'rakhein','घंटे':'ghante','घंटा':'ghanta'
};
const sounds:Record<string,string>={अ:'a',आ:'aa',इ:'i',ई:'ee',उ:'u',ऊ:'oo',ए:'e',ऐ:'ai',ओ:'o',औ:'au',ऑ:'o',ऋ:'ri',
  'ा':'aa','ि':'i','ी':'i','ु':'u','ू':'oo','े':'e','ै':'ai','ो':'o','ौ':'au','ं':'n','ँ':'n','ृ':'ri','ॉ':'o','ः':'h','्':'','़':''};
const consonants=Object.fromEntries(Array.from('कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहळ').map((c,i)=>[c,'k kh g gh n ch chh j jh n t th d dh n t th d dh n p ph b bh m y r l v sh sh s h l'.split(' ')[i]]));
function roman(w:string){
  if(words[w])return words[w];
  let out='';
  for(let i=0;i<w.length;i++){
    const ch=w[i];
    if(consonants[ch]){
      out+=consonants[ch];
      if(w[i+1]==='़')i++;
      if(i+1<w.length&&!/[ािीुूृेैॉोौ्]/.test(w[i+1]))out+='a';
    }else out+=sounds[ch]??ch;
  }
  return out;
}
export const cash=(n:number)=>'₹'+Math.round(n).toLocaleString('en-IN');
/** A fixed label in Hinglish (the default), shuddh Hindi, or the other language's own words. */
export const tri=(lang:Lang,hinglish:string,hindi:string,other:string)=>lang==='hl'?hinglish:lang==='hi'?hindi:other;
// Shuddh Hindi for the fixed Hinglish labels on screen; a missing one falls back to its Hinglish.
const SHUDDH:Record<string,string>={
  'Kuch badalna ho toh chat mein boliye.':'कुछ बदलना हो तो बातचीत में बोलिए।','Ek baar phir poochhiye.':'एक बार फिर पूछिए।',
  'Kuch bhi poochho':'कुछ भी पूछिए','Bolo':'बोलिए','Dobara dabao, bhej do':'दोबारा दबाइए, भेज दूँगी','Aapne poochha':'आपने पूछा',
  'Kal kya kaam hai?':'कल क्या काम है?','Is mahine kitna aaya?':'इस महीने कितना आया?','Kiska baaki hai?':'किसका बकाया है?',
  'baaki':'शेष','mil gaya':'मिल गया','Abhi kuch nahi hai.':'अभी कुछ नहीं है।','Agli':'अगला','Agla din':'अगला दिन','Suno':'सुनिए',
  'Hisaab':'हिसाब','Khata':'खाता','Booking':'आरक्षण','Order':'आदेश','Naap':'नाप','Rate card':'मूल्य सूची','Customer':'ग्राहक','History':'पूरा हिसाब',
  'Total':'कुल','Advance':'अग्रिम',
  'Naap aur order':'नाप और आदेश','Kaam likh liya':'काम लिख लिया','Booking pakki':'समय पक्का','Order likh liya':'आदेश लिख लिया','Kitne':'कितने',
  'Bill bana':'पर्ची बनी','Paisa mila':'भुगतान मिला','Daam nikala':'दाम निकाला','Ek ka kharch':'एक की लागत','Bache':'बचत',
  'Naap aur jaankari':'नाप और जानकारी','Kiska baaki':'किसका बकाया','Mahine ka hisaab':'महीने का हिसाब','Aaye':'आए','Kharch':'खर्च',
  'Aaj ka kaam':'आज का काम','Bhejne ke liye':'भेजने के लिए','Poster taiyaar':'विज्ञापन तैयार','WhatsApp par bhejo':'व्हाट्सऐप पर भेजिए','Purani parchi':'पुरानी पर्ची',
};
/** A fixed Hinglish label: as is in Hinglish, in shuddh Hindi for Hindi, else the English. */
export const hx=(lang:Lang,hinglish:string,english:string)=>lang==='hl'?hinglish:lang==='hi'?SHUDDH[hinglish]??hinglish:english;
export function display(value:string,lang:Lang,name=lang==='hi'?'आशा':'Asha',romanize=true){
  const v=value.replace(/saathi|साथी|સાથી|ਸਾਥੀ|சாத்தி|సాథీ/gi,()=>name)
    .replace(/\b(ledger|dashboard)\b/ig,lang==='hi'?'हिसाब':lang==='en'?'book':'Hisaab').replace(/\bpending\b/ig,lang==='en'?'due':lang==='hi'?'बकाया':'baaki')
    .replace(/\bsubscription\b/ig,'plan').replace(/\bAI\b/g,()=>name).replace(/\blikho\b/gi,lang==='hi'?'बोलो':'bolo')
    .replace(/[!]+/g,'.').replace(/\p{Extended_Pictographic}\uFE0F?/gu,'').replace(/₹\s*[\d,]+(?:\.\d+)?/g,x=>cash(Number(x.replace(/[,₹\s]/g,''))));
  // Several things in one line read as a sentence with commas, never joined by dots.
  const w=v.replace(/ *[·•] */g,', ');
  return romanize&&lang==='hl'?w.replace(/[०-९]/g,c=>String(c.charCodeAt(0)-2406)).replace(/[ऀ-ॣॱ-ॿ]+/g,roman).replaceAll('।','.'):w;
}
export const person=(s:string,l:Lang,p?:Profile|null)=>(l==='hl'||l==='hi')&&p?.tone!=='casual'&&!/(?:\bji|जी)$/i.test(s)?s+(l==='hi'?' जी':' ji'):s;
export const clock=(seconds:number)=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
export function when(day:string,lang:Lang,today?:string){
  if (!day) return '';
  if(lang!=='hl')return formatDay(day,lang,today);
  const d=new Date(day+'T12:00:00Z');
  if(!Number.isFinite(d.getTime()))return day;
  const wd=['Ravivaar','Somvaar','Mangalvaar','Budhvaar','Guruvaar','Shukravaar','Shanivaar'][d.getUTCDay()];
  const label=today===day?'Aaj':today && [addDays(today,-1),addDays(today,1)].includes(day)?'Kal':wd;
  return label+', '+d.toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
}
export function hour(time:string,lang:Lang){
  if(lang!=='hl')return formatTime(time,lang);
  const [h,m]=time.split(':');
  return (Number(h)%12||12)+(m==='00'?'':':'+m)+' baje';
}
export function assistant(profile:Profile|null,contact:{assistant?:string;voice?:string},lang?:Lang){
  const p=profile??contact;
  if(lang==='hi'&&(!p.assistant||/^(asha|ravi|saathi|साथी)$/i.test(p.assistant)))return p.voice==='male'||p.assistant==='Ravi'?'रवि':'आशा';
  return (p.assistant&&!/^(saathi|साथी)$/i.test(p.assistant)?p.assistant:null) || (p.voice==='male'?'Ravi':'Asha');
}

// The Hinglish for fixed Hindi labels on cards and the header, as people type it.
const LATIN:Record<string,string>={'बाकी':'baaki','मिल गया':'mil gaya','नाप और ऑर्डर':'Naap aur order','कितने':'Kitne','कुल':'Total','अग्रिम':'Advance',
  'बिल तैयार है':'Bill bana','पैसे मिल गए':'Paisa mila','दाम निकाल लिया':'Daam nikala','एक का खर्च':'Ek ka kharch','बचे':'Bache','नाप और जानकारी':'Naap aur jaankari',
  'रेट कार्ड':'Rate card','किसका कितना बाकी है':'Kiska kitna baaki','महीने का हिसाब':'Mahine ka hisaab','आए':'Aaye','खर्च':'Kharch','आज का काम':'Aaj ka kaam',
  'भेजने के लिए':'Bhejne ke liye','पोस्टर तैयार है':'Poster taiyaar','WhatsApp पर भेजें':'WhatsApp par bhejo','पुरानी पर्ची':'Purani parchi','ऑनलाइन':'online','ऑफ़लाइन':'offline'};
/** A fixed Hindi label: Devanagari for shuddh Hindi, its Hinglish for Hinglish, the English otherwise. */
export const hn=(lang:Lang,dev:string,english:string)=>lang==='hl'?LATIN[dev]??display(dev,'hl'):lang==='hi'?dev:english;
