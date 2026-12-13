import {display} from './boni';
import { customersCard, customerKey, balanceOf, ledgerCard, todayCard } from '../../shared/select.js';
import { statement, paymentTotals } from '../../shared/business.js';
import { BUSINESS, REVIEW, methodLabel, money } from '../../shared/strings.js';
import { chip } from '../../shared/lines.js';
import type { Order } from '../../shared/types.js';
import { openCard, replay, send, type Show } from './store';
import type { Ctx } from './cards';

type Row = {label:string;value:string;open:()=>void};

export function Book({ctx,close}:{ctx:Ctx;close:()=>void}) {
  const {data,today,lang,s}=ctx;
  const b=BUSINESS[lang];
  const t=(v:string)=>display(v,lang);
  const work=todayCard(data,today), month=ledgerCard(data,today), methods=paymentTotals(data,today);
  const customers=customersCard(data).rows;
  const show=(card:Show)=>()=>openCard(card);
  const job=(o:Order)=>show({kind:'order',order:o,balance:balanceOf(o)});
  function section(title:string,rows:Row[]) {
    if (!rows.length) return null;
    return <section><p className="day">{t(title)} <button type="button" aria-label={REVIEW[lang].replay+' '+title}
      onClick={()=>replay([title,...rows.map(r=>r.label+' '+r.value)].join('. '))}>▶</button></p>
      {rows.map((r,i)=><button type="button" key={i} className="entry" onClick={()=>{r.open();close()}}>
        <span className="entry-words">{t(r.label)}</span><span className="entry-amount">{t(r.value)}</span>
      </button>)}</section>;
  }
  const account=(name:string)=>{
    const card=statement(data,name,today,lang);
    const details=data.customers?.find(c=>customerKey(c.name)===customerKey(name));
    if (details) card.rows.push(...details.fields);
    return show(card);
  };
  const jobs=(orders:Order[])=>orders.map(o=>({label:[o.customer,o.item,o.ready&&b.ready].filter(Boolean).join(' · '),
    value:[o.due,o.time].filter(Boolean).join(' '),open:o.planId?account(o.customer):job(o)}));
  const entries=data.ledger.slice().reverse().sort((a,b)=>b.date.localeCompare(a.date));
  return <>
    {section(s.monthAccount,[[s.cameIn,month.in],[s.spent,month.out],[s.saved,month.saved],[s.stillOwed,month.pending],
      [methodLabel('cash',lang),methods.cash],['UPI',methods.upi],[b.other,methods.unspecified]].map(([label,amount])=>({label:String(label),value:money(Number(amount)),open:show(month)})))}
    {section(s.today,jobs(work.due))}
    {section(s.stillOwed,customers.filter(c=>c.balance>0).map(c=>{
      const first=data.orders.filter(o=>customerKey(o.customer)===customerKey(c.name)&&balanceOf(o)>0).map(o=>o.due).sort()[0];
      return {label:c.name+' · '+first,value:money(c.balance),open:()=>void send(chip('reminder',lang,c.name).say!,'chip')};
    }))}
    {section(s.upcoming,jobs(work.upcoming))}
    {section(s.customers,customers.map(c=>({label:c.name+' · '+c.orders,value:money(c.balance),open:account(c.name)})))}
    {section(s.priceList,data.items.map(i=>({label:i.name,value:money(i.price),open:show({kind:'catalog',items:[i]})})))}
    {[...new Set(entries.map(e=>e.date.slice(0,7)))].map(m=><div key={m}>{section(s.book+' · '+m,entries.filter(e=>e.date.startsWith(m)).map(e=>{
      const o=data.orders.find(o=>o.id===e.orderId);
      return {label:[e.date,e.note,methodLabel(e.method,lang)].filter(Boolean).join(' · '),value:(e.kind==='in'?'+':'−')+money(e.amount),open:o?job(o):()=>openCard(ledgerCard(data,e.date))};
    }))}</div>)}
  </>;
}
