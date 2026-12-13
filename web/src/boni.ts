import type { Lang, Profile } from '../../shared/types.js';
import { addDays, formatDay, formatTime } from '../../shared/dates.js';

const words: Record<string,string> = {
  'क्या':'kya','करना':'karna','कविता':'Kavita','थ्रेडिंग':'Threading','फेशियल':'Facial','कितना':'kitna','कितने':'kitne','मिला':'mila','आए':'aaye','लेने':'lene','कैसे':'kaise','लूँ':'loon','किसका':'kiska','फ़ोटो':'Photo','फोटो':'Photo','बुक':'book','सर्विस':'service','दुकान':'dukaan','आपको':'aapko','कॉल':'call','खाली':'khaali','दिसंबर':'Dec','जनवरी':'Jan','मेरी':'meri','पहले':'pehle','अभी':'abhi','बोलिए':'boliye','सुनाना':'sunana','भाषा':'Bhasha','पढ़कर':'padhkar','गहरा':'gehra','करती':'karti','दूसरी':'doosri','चाहती':'chahti','पिछला':'pichhla','बदलना':'badalna','सुबह':'subah','रात':'raat','शाम':'shaam','दोपहर':'dopahar','बताना':'batana','कुछ':'kuch','नया':'naya','आपने':'aapne','महीने':'mahine','इस':'is','यह':'yeh','हो':'ho','देखें':'dekhein','जोड़ें':'jodein','हुआ':'hua','फिर':'phir','खाता':'khata','दाम':'daam','भाव':'bhaav','या':'ya','और':'aur','कीजिए':'kijiye','चुना':'chuna','होने':'hone','किया':'kiya','गलत':'galat','दिया':'diya','करूँ':'karoon','चाहिये':'chahiye','बहुत':'bahut','थोड़ा':'thoda','वापस':'waapas','बही':'bahi','हफ़्ते':'hafte','हम':'hum','अपना':'apna','अपनी':'apni',
  'साथी':'Asha','नमस्ते':'Namaste','एंट्री':'Entry','लें':'lein','दिलाओ':'dilao','मिटाएँ':'mitaayein','बंद':'Band','हाँजी':'Haanji','कमीज':'Kameez','सीना':'Seena','कंधा':'Kandha','लंबाई':'Lambai','कमर':'Kamar','बाज़ू':'Baazu','आप':'aap','आपका':'aapka','आपकी':'aapki','मैं':'main','हूँ':'hoon',
  'की':'ki','आज':'Aaj','कल':'Kal','है':'hai','हैं':'hain','जी':'ji','से':'se','का':'ka','के':'ke','में':'mein',
  'पूजा':'Pooja','रीता':'Rita','सुनीता':'Sunita','नेहा':'Neha','आशा':'Asha','रवि':'Ravi','नहीं':'Nahi',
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
export function display(value:string,lang:Lang,name='Asha',romanize=true){
  const v=value.replace(/saathi|साथी|સાથી|ਸਾਥੀ|சாத்தி|సాథీ/gi,()=>name)
    .replace(/\b(ledger|dashboard)\b/ig,'Hisaab').replace(/\bpending\b/ig,lang==='en'?'due':'baaki')
    .replace(/\bsubscription\b/ig,'plan').replace(/\bAI\b/g,()=>name).replace(/\blikho\b/gi,'bolo')
    .replace(/[!]+/g,'.').replace(/\p{Extended_Pictographic}\uFE0F?/gu,'').replace(/₹\s*[\d,]+(?:\.\d+)?/g,x=>cash(Number(x.replace(/[,₹\s]/g,''))));
  return romanize&&lang==='hi'?v.replace(/[०-९]/g,c=>String(c.charCodeAt(0)-2406)).replace(/[ऀ-ॣॱ-ॿ]+/g,roman).replaceAll('।','.'):v;
}
export const person=(s:string,l:Lang,p?:Profile|null)=>l==='hi'&&p?.tone!=='casual'&&!/(?:\bji|जी)$/i.test(s)?s+' ji':s;
export const clock=(seconds:number)=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
export function when(day:string,lang:Lang,today?:string){
  if (!day) return '';
  if(lang!=='hi')return formatDay(day,lang,today);
  const d=new Date(day+'T12:00:00Z');
  if(!Number.isFinite(d.getTime()))return day;
  const wd=['Ravivaar','Somvaar','Mangalvaar','Budhvaar','Guruvaar','Shukravaar','Shanivaar'][d.getUTCDay()];
  const label=today===day?'Aaj':today && [addDays(today,-1),addDays(today,1)].includes(day)?'Kal':wd;
  return label+', '+d.toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
}
export function hour(time:string,lang:Lang){
  if(lang!=='hi')return formatTime(time,lang);
  const [h,m]=time.split(':');
  return (Number(h)%12||12)+(m==='00'?'':':'+m)+' baje';
}
export function assistant(profile:Profile|null,contact:{assistant?:string;voice?:string}){
  const p=profile??contact;
  return (p.assistant&&!/^(saathi|साथी)$/i.test(p.assistant)?p.assistant:null) || (p.voice==='male'?'Ravi':'Asha');
}
