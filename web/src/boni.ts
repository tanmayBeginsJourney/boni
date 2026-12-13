import type { Lang, Profile } from '../../shared/types.js';
import { formatDay, formatTime } from '../../shared/dates.js';

export const cash=(n:number)=>'₹'+Math.round(n).toLocaleString('en-IN');
export function display(value:string,lang:Lang,name=lang==='hi'?'आशा':'Asha'){
  const v=value.replace(/saathi|साथी|સાથી|ਸਾਥੀ|சாத்தி|సాథీ/gi,()=>name)
    .replace(/\b(ledger|dashboard)\b/ig,lang==='hi'?'हिसाब':'book').replace(/\bpending\b/ig,lang==='hi'?'बाकी':'due')
    .replace(/\bsubscription\b/ig,'plan').replace(/\bAI\b/g,()=>name).replace(/\blikho\b/gi,lang==='hi'?'बोलो':'bolo')
    .replace(/[!]+/g,'.').replace(/\p{Extended_Pictographic}\uFE0F?/gu,'').replace(/₹\s*[\d,]+(?:\.\d+)?/g,x=>cash(Number(x.replace(/[,₹\s]/g,''))));
  return v.replace(/ *[·•] */g,', ');
}
export const person=(s:string,l:Lang,p?:Profile|null)=>l==='hi'&&p?.tone!=='casual'&&!/(?:\bji|जी)$/i.test(s)?s+' जी':s;
export const clock=(seconds:number)=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
export function when(day:string,lang:Lang,today?:string){
  if (!day) return '';
  return formatDay(day,lang,today);
}
export function hour(time:string,lang:Lang){
  return formatTime(time,lang);
}
export function assistant(profile:Profile|null,contact:{assistant?:string;voice?:string},lang?:Lang){
  const p=profile??contact;
  if(lang==='hi'&&(!p.assistant||/^(asha|ravi|saathi|साथी)$/i.test(p.assistant)))return p.voice==='male'||p.assistant==='Ravi'?'रवि':'आशा';
  return (p.assistant&&!/^(saathi|साथी)$/i.test(p.assistant)?p.assistant:null) || (p.voice==='male'?'Ravi':'Asha');
}
