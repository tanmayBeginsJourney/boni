import {display} from './boni';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { BUSINESS, OPTIONS, PERSONAL, money } from '../../shared/strings.js';
import type { Lang } from '../../shared/types.js';
import { replay, STAGE } from './store';

export function Fee({lang,amount,week}:{lang:Lang;amount:number;week:string}) {
  const [url,setUrl]=useState('');
  const [done,setDone]=useState(false);
  const o=OPTIONS[lang], b=BUSINESS[lang];
  useEffect(()=>{
    let active=true;
    setDone(false);
    QRCode.toDataURL(STAGE?'Boni '+week+' ₹'+amount:'BONI-DEMO-ONLY/'+week+'/'+amount).then(src=>{if(active)setUrl(src)}).catch(()=>{});
    return ()=>{active=false};
  },[amount,week]);
  // The stage build words it as a plain request to pay; the live app says plainly that this is a sample and takes nothing.
  const after=STAGE?o.thanks:PERSONAL[lang].paid;
  return done?<p>{display(after,lang)}</p>:<div>
    {url && <img width={128} height={128} src={url} alt={STAGE?b.weekly:b.fee}/>}
    <button type="button" className="pill" onClick={()=>{setDone(true);replay(after)}}>{STAGE?display(o.payNow,lang):display(o.demo,lang)+', '+display(o.pay,lang)} {money(amount)}</button>
  </div>;
}
