import { describe, expect, it } from 'vitest';
import { runTool } from '../server/tools.js';
import { parseTurnRequest, stateBlock } from '../server/agent.js';
import { EMPTY_STATE, LANGS, type State } from '../shared/types.js';
import { balanceOf, todayCard, monthTotals } from '../shared/select.js';
import { monthlyJobs, notices, paymentTotals, weekly, shopping } from '../shared/business.js';
import { readback } from '../shared/review.js';
import { upiUrl } from '../web/src/poster.js';

const ctx = { today:'2026-12-13', now:'09:00', lang:'en' as const };
const shop: State = {...EMPTY_STATE, profile:{name:'Rita',kind:'goods',town:'Karnal',work:'Food',upi:'rita@upi',started:'2026-10-01'},
  items:[{name:'Cake',id:'cake',price:100,unit:'box',sheet:{units:2,marginPct:20,hours:1,lines:[{label:'Flour',amount:60}]}}]};
function run(state:State,name:string,input:unknown) {
  const before=JSON.stringify(state);
  const out=runTool(name,state,input,ctx);
  expect(JSON.stringify(state)).toBe(before);
  expect(out.result.error).toBeUndefined();
  if(out.state!==state) expect(readback(state,out.state,'en')).toBeTruthy();
  return out;
}
function refuses(state:State,name:string,input:unknown) {
  const out=runTool(name,state,input,ctx);
  expect(out.result.error).toBeDefined();
  expect(out.state).toBe(state);
}
const job={customer:'Rani',item:'Cake',qty:4,day:'tomorrow',advance:300,method:'cash'};
const book=()=>run(shop,'add_order',job).state;
const update=(s:State,input:object)=>run(s,'update_order',{id:1,...input}).state;

describe('post-booking',()=>{
  it('never assumes a refund, keeps cash and actual returns separate',()=>{
    const c=update(book(),{status:'cancelled'});
    expect(c.orders[0].refundDue).toBe(300);
    expect(monthTotals(c,ctx.today)).toEqual({in:300,out:0,pending:0});
    const kept=update(c,{action:'keep'});
    expect(kept.orders[0].refundDue).toBeUndefined();
    refuses(kept,'update_order',{id:1,action:'refund'});
    const partial=update(c,{action:'refund',amount:100,method:'upi'});
    expect(partial.orders[0].refundDue).toBe(200);
    refuses(partial,'update_order',{id:1,action:'refund',amount:201});
    const done=update(partial,{action:'refund',method:'cash'});
    refuses(done,'update_order',{id:1,action:'refund'});
    expect(paymentTotals(done,ctx.today)).toEqual({cash:100,upi:-100,unspecified:0});
    expect(JSON.parse(stateBlock(done,ctx)).orders[0].paid).toBe(0);
    expect(parseTurnRequest({...ctx,via:'typed',state:done,text:'statement',history:[]})?.state).toEqual(done);
  });
  it('limits returns to delivered quantity and recalculates the old price',()=>{
    const first=update(book(),{action:'partial',quantity:3});
    expect(shopping(first,'2026-12-14')).toEqual([{label:'Flour',value:'≈ ₹30'}]);
    refuses(first,'update_order',{id:1,action:'return',quantity:4});
    refuses(first,'update_order',{id:1,action:'partial',quantity:2});
    const result=update(first,{action:'return',quantity:2});
    expect(result.orders[0]).toMatchObject({qty:2,total:200,fulfilled:1,refundDue:100});
    expect(update(result,{action:'partial',quantity:1}).orders[0].status).toBe('delivered');
  });
  it('reopens work without duplicate income, tracks pickup',()=>{
    const ready=update(book(),{action:'ready'});
    expect(notices(ready,'2026-12-17','10:00','en')[0].ready).toBe(true);
    const redo=update(update(ready,{status:'delivered'}),{action:'redo',day:'tomorrow',amount:50});
    expect(redo.orders[0]).toMatchObject({status:'open',total:450,fulfilled:0,paid:300});
    expect(redo.ledger).toHaveLength(1);
  });
  it('distinguishes estimates from collectible money',()=>{
    const draft=run(shop,'add_order',{...job,estimate:true,advance:0}).state;
    expect(balanceOf(draft.orders[0])).toBe(0);
    refuses(draft,'update_order',{id:1,status:'delivered'});
    expect(balanceOf(update(draft,{total:500}).orders[0])).toBe(500);
  });
  it('repeats with current rates, keeps measurements and omits old payment',()=>{
    const a=run(book(),'customer_details',{customer:'Rani',fields:[{label:'size',value:'M'}]}).state;
    const repeat=run({...a,items:[{...shop.items[0],price:150}]},'repeat_order',{customer:'Rani',day:'tomorrow'}).state;
    expect(repeat.orders[1]).toMatchObject({total:600,paid:0,customerFields:[{label:'size',value:'M'}]});
    refuses(repeat,'update_order',{customer:'Rani',status:'cancelled'});
  });
  it('produces a receipt only after settlement, QR uses the actual amount',()=>{
    const a=book();
    refuses(a,'business_report',{id:1,view:'receipt'});
    const reminder=run(a,'draft_message',{customer:'Rani',purpose:'payment_reminder',text:'Pay ₹400'}).card;
    expect(reminder).toMatchObject({kind:'message',amount:100});
    expect(upiUrl(a.profile!,100)).toContain('&am=100');
    const paid=run(a,'record_payment',{customer:'Rani',full:true}).state;
    expect(run(paid,'business_report',{view:'receipt',id:1}).card).toMatchObject({kind:'report',image:true});
  });
});
describe('monthly and weekly books',()=>{
  const start={action:'start',item:'Tuition',fee:900,customer:'Meena',days:[0,1],time:'10:00',day:'today'};
  it('includes only active days and issues at most one bill per calendar month',()=>{
    const a=run(shop,'manage_plan',start).state;
    expect(todayCard(a,ctx.today).due).toHaveLength(1);
    refuses(a,'manage_plan',{...start,customer:'Another'});
    refuses(a,'add_order',{...job,time:'10:30'});
    const paused=run(a,'manage_plan',{action:'pause',customer:'Meena',day:'tomorrow',until:'2027-01-31'}).state;
    expect(todayCard(paused,'2026-12-14').due).toHaveLength(0);
    const rolled=monthlyJobs(paused,'2027-02-01');
    expect(rolled.orders.map(o=>o.period)).toEqual(['2026-12','2027-02']);
    expect(monthlyJobs(rolled,'2027-02-01')).toBe(rolled);
    expect(rolled.ledger).toHaveLength(0);
    expect(run(rolled,'record_payment',{order_id:2,customer:'Meena',full:true}).state.orders.map(o=>o.paid)).toEqual([0,900]);
    const stopped=run(a,'manage_plan',{action:'stop',customer:'Meena',day:'tomorrow'}).state;
    expect(monthlyJobs(stopped,'2027-02-01')).toBe(stopped);
    for(const lang of LANGS) expect(readback(a,paused,lang)).toContain('2027-01-31');
  });
  it('imports old dues atomically without fees or receipts',()=>{
    const row={customer:'Rani',amount:500};
    refuses(shop,'import_balances',{rows:[row,row]});
    const a=run(shop,'import_balances',{rows:[row]}).state;
    expect(weekly(a,ctx.today)).toMatchObject({jobs:0,fee:0,income:0});
    expect(monthTotals(a,ctx.today).pending).toBe(500);
    refuses(a,'import_balances',{rows:[row]});
    expect(weekly(book(),ctx.today).fee).toBe(10);
  });
  it('limits nudges, suppresses repeats and preserves original rates',()=>{
    const a=run(book(),'promotion',{festival:'Fair',day:'2026-12-23'}).state;
    const alerts=notices(a,ctx.today,'09:00','en');
    expect(alerts).toHaveLength(2);
    expect(notices(a,ctx.today,'09:00','en',Object.fromEntries(alerts.map(n=>[n.id,ctx.today])))).toHaveLength(0);
    const offer=run(a,'promotion',{day:'tomorrow',item:'Cake',discount:20});
    expect(offer.result.price).toBe(80);
    expect(offer.state).toBe(a);
  });
});

it('checks an unusual cost without recording new spending',()=>{
  const out=run(shop,'set_price',{item:'Cake',material:{label:'Flour',amount:600}});
  expect(out.state.items[0]).toMatchObject({unitCost:300,price:100});
  expect(out.state.ledger).toEqual([]);
  expect(readback(shop,out.state,'en')).toContain('₹60 → ₹600');
});
it('keeps a separate second real batch distinct from a reprice',()=>{
  const input={item:'Cake',unit:'box',units:4,lines:[{label:'Flour',amount:210}]};
  const first=run(shop,'price_batch',input).state;
  const next=run(first,'price_batch',{...input,another_batch:true}).state;
  expect(next.ledger.map(e=>e.amount)).toEqual([210,210]);
});
it('shows actual service earnings for a named final price',()=>{
  const out=run(shop,'price_service',{item:'Visit',hours:2,travel:100,material:250,labour:190,price:500});
  expect(out.result).toMatchObject({suggested:540,keeps:150,price:500});
});
it('computes the free period and weekly fee brackets without billing',()=>{
  for (const [jobs,fee] of [[0,0],[5,10],[6,30],[20,30],[21,50]]){
    const data={...shop,orders:Array.from({length:jobs},(_,i)=>({...book().orders[0],id:i+1}))};
    expect(weekly(data,ctx.today).fee).toBe(fee);
    expect(weekly({...data,profile:{...data.profile!,started:'2026-12-01'}},ctx.today).fee).toBe(0);
    expect(data.ledger).toEqual([]);
  }
});

it('can advertise a monthly service without disclosing customer identity',()=>{
  const a=run(shop,'manage_plan',{customer:'Private Name',item:'Tiffin',fee:2400,day:'tomorrow',action:'start'}).state;
  const poster=run(a,'make_poster',{monthly:true}).card;
  expect(JSON.stringify(poster)).not.toContain('Private Name');
  expect(poster).toMatchObject({variant:'rate_card',items:[{name:'Tiffin',price:2400}]});
});
it('preserves pauses, invoices and payments after HTTP state validation',()=>{
  const a=run(shop,'manage_plan',{customer:'Maya',item:'Tiffin',fee:2400,day:'today',action:'start'}).state;
  const b=run(a,'manage_plan',{customer:'Maya',action:'pause',day:'tomorrow',until:'2026-12-30'}).state;
  const c=run(b,'record_payment',{customer:'Maya',amount:400}).state;
  expect(parseTurnRequest({...ctx,text:'show',via:'voice',history:[],state:c})?.state).toEqual(c);
});


describe('the Boni demo shops', () => {
  const TODAY = '2026-11-30'; // a Monday
  const ctx = { today: TODAY, now: '10:00', lang: 'hl' as const };
  it('greets the tailor with Sharma ji, two days out, and nothing else', async () => {
    const { seedShop } = await import('../shared/seed.js');
    const list = notices(seedShop('rekha', TODAY), TODAY, '08:00', 'hl');
    expect(list).toHaveLength(1);
    expect(list[0].text).toContain('शर्मा जी');
    expect(list[0].text).toContain('₹500');
  });
  it('settles Kavita ji with 500 cash and 1500 by UPI', async () => {
    const { seedShop } = await import('../shared/seed.js');
    const first = runTool('record_payment', seedShop('rita', TODAY), { customer: 'कविता', amount: 500, method: 'cash' }, ctx);
    const second = runTool('record_payment', first.state, { customer: 'कविता', amount: 1500, method: 'upi' }, ctx);
    expect(second.result.error).toBeUndefined();
    expect(balanceOf(second.state.orders[0])).toBe(0);
    expect(monthTotals(second.state, TODAY).in).toBe(2000);
    expect(runTool('record_payment', seedShop('rita', TODAY), { customer: 'कविता', amount: 3000 }, ctx).result.error).toBeDefined();
  });
  it('charges a weekly fee from the fee table once a job is written this week', async () => {
    const { seedShop } = await import('../shared/seed.js');
    const shop = seedShop('rekha', TODAY);
    expect(weekly(shop, TODAY).fee).toBe(0);
    const added = runTool('add_order', shop, { customer: 'मीना', item: 'सूट', day: 'sat', total: 800, advance: 300 }, ctx);
    expect(weekly(added.state, TODAY)).toMatchObject({ jobs: 1, fee: 10 });
  });
});
