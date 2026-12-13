import { useEffect, useState, type ReactNode } from 'react';
import { BUSINESS, OPTIONS, STRINGS } from '../../shared/strings.js';
import { quiet, useStore } from './store';

const key='saathi_screen';
type Shield = {salt:string;digest:string;attempts:number;until:number};
function read():Shield|null {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null }
}
export async function digest(pin:string,salt:string) {
  const enc=new TextEncoder();
  const password=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveBits']);
  const bytes=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),hash:'SHA-256',iterations:600000},password,256);
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}

export function Pin({unlock}:{unlock?:()=>void}) {
  const {lang}=useStore();
  const [shield,setShield]=useState(read);
  const [value,setValue]=useState('');
  const [again,setAgain]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  const o=OPTIONS[lang];
  if(!unlock && !globalThis.crypto?.subtle) return null;
  const submit=async()=>{
    setError(false);
    if(busy) return;
    setBusy(true);
    try {
      const current=read();
      if(current){
        if(current.until>Date.now()) {setError(true);return}
        const valid=await digest(value,current.salt)===current.digest;
        if(!valid){
          const attempts=current.attempts+1;
          localStorage.setItem(key,JSON.stringify({...current,attempts,until:Date.now()+(attempts>=5?30000:0)}));
          setError(true);return;
        }
        if(unlock){
          localStorage.setItem(key,JSON.stringify({...current,attempts:0,until:0}));
          if(!document.hidden)unlock();
        } else {localStorage.removeItem(key);setShield(null)}
      } else if(!unlock && value===again && /^\d{6}$/.test(value)){
        const salt=crypto.randomUUID();
        const next={salt,digest:await digest(value,salt),attempts:0,until:0};
        localStorage.setItem(key,JSON.stringify(next));
        setShield(next);
      } else if(unlock) unlock();
      else setError(true);
    } catch {setError(true)}
    finally {setValue('');setAgain('');setBusy(false)}
  };
  return <form className="set-row set-row--stack" onSubmit={e=>{e.preventDefault();void submit()}}>
    <label>{lang==='hl'?'Screen lock · 6 digit PIN':o.lock}<input type="password" inputMode="numeric" autoComplete="off" minLength={6} maxLength={6} required pattern="[0-9]{6}" value={value} onChange={e=>setValue(e.target.value)}/></label>
    {!shield && !unlock && <label>{lang==='hl'?'PIN dobara daalein':o.again}<input type="password" inputMode="numeric" autoComplete="off" maxLength={6} required value={again} onChange={e=>setAgain(e.target.value)}/></label>}
    <button className="pill" type="submit" disabled={busy}>{lang==='hl'?(shield?'Kholein':'Theek hai'):shield?o.unlock:BUSINESS[lang].ok}</button>
    {error && <span role="alert">{lang==='hl'?'PIN check karein':o.wrong}</span>}
  </form>;
}

export function Screen({children}:{children:ReactNode}) {
  const [locked,setLocked]=useState(()=>!!read());
  const {lang}=useStore();
  useEffect(()=>{
    const hide=()=>{if(document.hidden && read()){quiet();setLocked(true)}};
    const change=(e:StorageEvent)=>{if(e.key===key && !!e.newValue){quiet();setLocked(true)}};
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('storage',change);
    return ()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('storage',change)};
  },[]);
  if(locked)return <main className="bn-root shell" data-lang={lang}><div className="settings"><h2>Boni</h2><Pin unlock={()=>setLocked(false)}/></div></main>;
  return children;
}
