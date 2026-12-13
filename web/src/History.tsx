import { Pin } from './Lock';
import { Book } from './Book';
import { Contact } from './Contact';
// The history panel: this month's savings, past work grouped by day, and a quiet settings block.
import { useEffect, useRef, useState } from 'react';
import { LANGS } from '../../shared/types.js';
import type { Order } from '../../shared/types.js';
import { addDays } from '../../shared/dates.js';
import { customerKey, ledgerCard, monthTotals } from '../../shared/select.js';
import { describeActivity } from '../../shared/activity.js';
import { LEAVE_DEMO, STRINGS } from '../../shared/strings.js';
import type { Ctx } from './cards';
import {
  clearAll,
  loadShop,
  resetEverything,
  openCard,
  setLang,
  setSpeaker,
  setTheme,
  setUpi,
  type Show,
  type Store,
} from './store';


import {ArrowLeft,Search,ChevronRight,Settings,Volume2} from 'lucide-react';
import {assistant,display,person,when,hour,cash,hx,tri} from './boni';
import {Grid} from './MessageCard';
import {balanceOf,customersCard,todayCard} from '../../shared/select.js';
import {methodLabel} from '../../shared/strings.js';
import {replay,quiet,nextMorning} from './store';

function Switch({ label, on, onChange }: { label: string; on: boolean; onChange(on: boolean): void }) {
  return (
    <button type="button" className="set-row" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span>{label}</span>
      <span className="switch" aria-hidden="true" />
    </button>
  );
}


export function History({st,ctx,onClose,search}:{st:Store;ctx:Ctx;onClose():void;search():void}){
  const {lang,data,today}=st,{s,u}=ctx,p=data.profile,profile=p;
  const [askClear,setAskClear]=useState(false);
  const name=display(assistant(p,st.contact),lang),hi=lang==='hl';
  const tabName=(v:string)=>hx(lang,v,v);
  const t=(v:string)=>display(v,lang,name);
  const who=(v:string)=>t(person(v,lang,p));
  const tailor=/tailor|silai|boutique|stitch|suit|blouse|सिलाई|दर्जी/i.test(p?.work??'')||data.customers?.some(c=>c.fields.some(f=>/waist|kamar|chest|seena|कमर|सीना/i.test(f.label)));
  const slot=!tailor&&(p?.schedule==='slot'||data.orders.some(o=>o.time)||/parlo|salon|mehndi|पार्लर|मेहंदी/i.test(p?.work??''));
  const tabs=['Khata',slot?'Booking':'Order',...(tailor?['Naap']:slot?['Rate card']:[]),'Customer',...(!slot&&data.items.length?['Rate card']:[]),hi?'Saara hisaab':'History','Settings'];
  const [tab,choose]=useState(0);
  const list=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(list.current)list.current.scrollTop=0;quiet()},[tab]);
  const current=tabs[tab], month=monthTotals(data,today);
  const customers=customersCard(data).rows;
  const dated=[...(data.customers??[])].sort((a,b)=>b.updated.localeCompare(a.updated));
  const [expanded,expand]=useState<string[]>([]);
  const then=(fn:()=>void)=>()=>{fn();onClose()};
  const pick=(show:Show)=>{if(!st.reviewing)openCard(show);onClose()};
  const latest=(key:string)=>data.orders.slice().reverse().find(o=>customerKey(o.customer)===customerKey(key)&&o.status!=='cancelled');
  function item(a:string,b:string,right:React.ReactNode,action?:()=>void,time?:string){
    const content=<>{time&&<span className="ba-time">{time}</span>}<span className="ba-main"><span className="ba-name">{t(a)}</span>{b&&<span className="ba-sub">{t(b)}</span>}</span><span className="ba-right">{right}</span></>;
    return action?<button className="ba-rowi" onClick={action}>{content}</button>:<div className="ba-rowi">{content}</div>
  }
  function amount(n:number,tag?:boolean){
    return <><span className="ba-amt">{cash(n)}</span>{tag!=null&&<span className={'bn-chip bn-chip--'+(tag?'due':'paid')}>{tag?hx(lang,'baaki','due'):hx(lang,'mil gaya','paid')}</span>}</>
  }
  const openJob=(o:Order)=>()=>pick({kind:'order',order:o,balance:balanceOf(o)});
  const jobs=todayCard(data,today);
  const work=[...jobs.due,...jobs.upcoming,...data.orders.filter(o=>o.status==='open'&&o.due>addDays(today,7)).sort((a,b)=>a.due.localeCompare(b.due))];
  const next=work.find(o=>o.due>today||o.due===today&&(!o.time||o.time>=new Date().toTimeString().slice(0,5)))??work[0];
  const timeline=data.ledger.slice().reverse().sort((a,b)=>b.date.localeCompare(a.date)).filter(e=>e.kind==='in');
  const empty=<p className="ba-rowi">{hx(lang,'Abhi kuch nahi hai.','Nothing here yet.')}</p>;
  return <div className="bn-root shell book">
    <header className="bn-header"><button className="bn-iconbtn" aria-label="Back" onClick={onClose}><ArrowLeft/></button>
      <div className="bn-header__text"><div className="bn-header__name">{tabName('Hisaab')}</div><div className="bn-header__status">{t([p?.name,p?.work].filter(Boolean).join(' '))}</div></div>
      <button className="bn-iconbtn" aria-label="Search" onClick={search}><Search/></button></header>
    <nav className="ba-tabs">{tabs.map((v,i)=><button className={'ba-tab'+(i===tab?' is-on':'')} key={v} aria-pressed={i===tab} onClick={e=>{choose(i);e.currentTarget.scrollIntoView({inline:'nearest',block:'nearest'})}}>{v==='Settings'?<Settings aria-label="Settings"/>:tabName(v)}</button>)}</nav>
    <div className="ba-info" ref={list}>
      {tab===0&&<>
        <button className="ba-block" onClick={()=>pick(ledgerCard(data,today))}>
          <div className="ba-lab">{new Date(today+'T12:00:00Z').toLocaleString(hi?'en-IN':lang,{month:'long',timeZone:'UTC'})}</div>
          <div className="ba-three">{[[hi?'Aaye':s.cameIn,month.in],[hi?'Kharch':s.spent,month.out],[hi?'Bache':s.saved,month.in-month.out]].map(([label,n])=><div key={label}><span>{t(String(label))}</span><b>{cash(+n)}</b></div>)}</div>
        </button>
        <div className="ba-sec">{hi?'Kiska baaki':t(u.whoOwes)}<span className="ba-right">{amount(month.pending)}</span></div>
        {customers.filter(c=>c.balance>0).map(c=>{
          const o=data.orders.find(o=>customerKey(o.customer)===customerKey(c.name)&&balanceOf(o)>0);
          return <div key={c.name}>{item(who(c.name),o?o.item+', '+when(o.due,lang).split(', ').pop():'',amount(c.balance,true),()=>{expand([c.name]);choose(tabs.indexOf('Customer'))})}</div>
        })}
        <div className="ba-sec">{hi?'Haal hi mein mila':t(s.received)}</div>
        {!timeline.length&&empty}
        {timeline.slice(0,10).map(e=>{
          const o=data.orders.find(o=>o.id===e.orderId);
          return <div key={e.id}>{item(o?who(o.customer):e.note,[e.date===today?(hi?'Aaj':s.today):e.date===addDays(today,-1)?(hi?'Kal':u.yesterday):when(e.date,lang).split(', ').pop(),methodLabel(e.method,lang)].filter(Boolean).join(', '),amount(e.amount,false),o?openJob(o):undefined)}</div>
        })}
      </>}
      {tab===1&&<>
        {next?<div className="ba-block"><div className="ba-lab">{hx(lang,'Agli','Next')} {tabName(current)}</div><div className="ba-big">{when(next.due,lang,today).split(',')[0]} {next.time&&hour(next.time,lang)}, {who(next.customer)}</div><span className="ba-sub">{t(next.item)}</span></div>:empty}
        {work.map((o,i)=><div key={o.due+'/'+o.id}>
          {o.due!==work[i-1]?.due&&<div className="ba-sec">{when(o.due,lang,today)}</div>}
          {item(who(o.customer),o.item,o.planId?<ChevronRight/>:amount(balanceOf(o)||o.total,balanceOf(o)?true:o.paid&&!balanceOf(o)?false:undefined),o.planId?()=>choose(tabs.indexOf('Customer')):openJob(o),o.time&&hour(o.time,lang))}
        </div>)}
      </>}
      {current==='Naap'&&<div className="measurements">{!dated.length&&empty}{dated.map((c,i)=>{
        const desc=[latest(c.name)?.item,when(c.updated,lang).split(', ').pop()].filter(Boolean).join(', ');
        return i<2||expanded.includes(c.name)?<button className="ba-naap" key={c.name} onClick={()=>pick({kind:'details',customer:c})}><span className="ba-name">{who(c.name)}</span><span className="ba-sub">{t(desc)}</span><Grid fields={c.fields.map(f=>({label:t(f.label),value:t(f.value)}))}/></button>:<div key={c.name}>{item(who(c.name),desc,<ChevronRight/>,()=>expand([...expanded,c.name]))}</div>
      })}</div>}
      {current==='Rate card'&&(!data.items.length?empty:data.items.map(i=><div key={i.id}>{item(i.name,i.unit,amount(i.price),()=>pick({kind:'catalog',items:[i]}))}</div>))}
      {current==='Customer'&&(!customers.length?empty:customers.map(c=>{
        const details=dated.find(d=>customerKey(d.name)===customerKey(c.name));
        const all=data.orders.filter(o=>customerKey(o.customer)===customerKey(c.name));
        return <div key={c.name}>{item(who(c.name),latest(c.name)?.item??'',amount(c.balance,c.balance?true:undefined),()=>expand(expanded.includes(c.name)?[]:[c.name]))}
          {expanded.includes(c.name)&&<div className="ba-block">
            {details&&<button onClick={()=>pick({kind:'details',customer:details})}><Grid fields={details.fields.map(f=>({label:t(f.label),value:t(f.value)}))}/></button>}
            {all.map(o=><div key={o.id}>{item(o.item,o.due,amount(o.total),openJob(o))}</div>)}
            {data.ledger.filter(e=>all.some(o=>o.id===e.orderId)).map(e=><div key={e.id}>{item(e.kind==='in'?s.received:s.spent,e.date,amount(e.amount))}</div>)}
          </div>}</div>
      }))}
      {tab===tabs.length-2&&<><Book ctx={ctx} close={onClose}/>
        {st.activity.slice().reverse().map(a=>{const v=describeActivity(a,lang);return v&&<div key={a.id}>{item(t(v),a.day+' · '+a.time,'#'+a.id,()=>replay(v))}</div>})}
        {st.made.map(m=><div key={m.key}>{item(m.card.title,m.day,<ChevronRight/>,()=>pick(m.card))}</div>)}
      </>}
      {current==='Settings'?<div className="settings">
            <Contact />
            {!st.practice && <Pin />}
            <div className="set-row set-row--stack">
              <span className="label">{t(u.language)}</span>
              <span className="langs">
                {LANGS.map((l) => (
                  <button type="button" className="pill" key={l} lang={l} aria-pressed={l === st.lang} onClick={() => setLang(l)}>
                    {l==='hl'?'Hinglish':l==='hi'?'शुद्ध हिंदी':STRINGS[l].name}
                  </button>
                ))}
              </span>
            </div>
            {profile ? (
              <label className="set-row">
                <span>UPI ID</span>
                <input
                  type="text"
                  key={profile.upi}
                  defaultValue={profile.upi ?? ''}
                  onBlur={e=>{ if(e.target.value!==(profile.upi ?? ''))setUpi(e.target.value) }}
                  onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
                  placeholder="name@upi"
                  inputMode="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
            ) : null}
            <Switch label={hi?'Jawaab padhkar sunayein':t(s.speaker)} on={st.speaker} onChange={setSpeaker} />
            <Switch label={hi?'Gehra rang':t(u.dark)} on={st.theme === 'dark'} onChange={(on) => setTheme(on ? 'dark' : 'light')} />
            <button type="button" className="set-row" onClick={then(() => loadShop('sunita'))}>
              {t(s.seeSunita)}
            </button>
            <button type="button" className="set-row" onClick={then(() => loadShop('rita'))}>
              {t(s.seeRita)}
            </button>
            <button type="button" className="set-row" onClick={then(() => loadShop('rekha'))}>
              {t(s.seeRekha)}
            </button>
            {st.practice&&<button className="set-row" disabled={st.busy||st.reviewing} onClick={then(nextMorning)}>{hx(lang,'Agla din','Next day')} · {st.today}</button>}
            {st.practice && (
              <button type="button" className="set-row" onClick={then(clearAll)}>{t(LEAVE_DEMO[st.lang])}</button>
            )}
            {askClear ? (
              <div className="set-row set-row--stack" role="alert">
                <span>{tri(lang,'Sab kuch mit jayega: khata, chat, bhasha, assistant, PIN. App shuru se khulega.','सब कुछ मिट जाएगा: खाता, बातचीत, भाषा, सहायक, पिन। ऐप शुरू से खुलेगा।','Everything on this phone goes: book, chat, language, assistant, PIN. The app opens from the start.')}</span>
                <span className="confirm">
                  <button type="button" className="quiet quiet--alert" disabled={st.busy} onClick={() => void resetEverything()}>
                    {tri(lang,'Haan, reset karo','हाँ, सब मिटाइए','Yes, reset')}
                  </button>
                  <button type="button" className="quiet" onClick={() => setAskClear(false)}>
                    {t(s.clear.no)}
                  </button>
                </span>
              </div>
            ) : (
              <button type="button" className="set-row" onClick={() => setAskClear(true)}>
                {tri(lang,'Reset (testing) · sab saaf, shuru se','रीसेट (परीक्षण) · सब साफ़, शुरू से','Reset (testing) · clear all, start over')}
              </button>
            )}
            <button type="button" className="set-row" onClick={() => pick({ kind: 'help' })}>
              {t(s.whatCan)}
            </button>
            {st.brain === 'demo' ? <p className="label demo-note">{t(s.demo)}</p> : null}
          </div>:<button className="ba-rowi" onClick={()=>st.speaking?quiet():replay(list.current?.innerText??current)} aria-label="Play"><Volume2/>{hx(lang,'Suno','Play')}</button>}
    </div>
    <button className="ba-hint" onClick={onClose}>{tri(lang,'Kuch badalna ho toh '+name+' ko boliye','कुछ बदलना हो तो '+name+' को बोलिए','To make changes, ask '+name)}</button>
  </div>
}
