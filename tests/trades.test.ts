import { expect,it } from 'vitest';
import { runTurn } from '../server/agent.js';
import { EMPTY_STATE,type State } from '../shared/types.js';
import { monthTotals } from '../shared/select.js';

const trades=['parlour','silai','repair','tiffin','pickle','cakes','mehndi','tuition','milk delivery','yoga','plumbing','photography','candles','dance','flowers'];
it.each(trades)('Hindi and Hinglish fallback loop for %s',async work=>{
  for(const hi of [false,true]) {
    let state:State=EMPTY_STATE;
    const today='2026-12-13';
    async function say(text:string) {
      const result=await runTurn({state,today,now:'10:00',lang:'hi',via:'voice',text,history:[]},()=>{},{forceDemo:true});
      state=result.state;
      return result;
    }
    await say(hi?'मैं रीता, करनाल से, '+work+' करती हूँ':'Main Rita, Karnal se, '+work+' karti hoon');
    expect(state.profile?.work).toBe(work);
    await say(work+(hi?' का रेट 300':' ka rate 300'));
    expect(state.items[0]?.price).toBe(300);
    await say(hi?'पूजा को कल 2, 100 एडवांस':'Pooja ko kal 2, 100 advance');
    expect(state.orders[0]).toMatchObject({customer:hi?'पूजा':'Pooja',total:600,paid:100,due:'2026-12-14'});
    await say(hi?'पूजा ने 200 दिए':'Pooja ne 200 diye');
    expect(monthTotals(state,today)).toEqual({in:300,out:0,pending:300});
    expect((await say(hi?'किसका बाकी है':'Who owes me')).wrote).toBe(false);
  }
});
