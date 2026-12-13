import {display} from './boni';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { BUSINESS, OPTIONS, PERSONAL, money } from '../../shared/strings.js';
import type { Lang } from '../../shared/types.js';
import { replay } from './store';

export function Fee({lang,amount,week}:{lang:Lang;amount:number;week:string}) {
  const [url,setUrl]=useState('');
  const [done,setDone]=useState(false);
  const o=OPTIONS[lang], b=BUSINESS[lang];
  useEffect(()=>{
    let active=true;
    setDone(false);
    QRCode.toDataURL('BONI-DEMO-ONLY/'+week+'/'+amount).then(src=>{if(active)setUrl(src)}).catch(()=>{});
    return ()=>{active=false};
  },[amount,week]);
  return done?<p>{display(PERSONAL[lang].paid,lang)}</p>:<div>
    {url && <img width={128} height={128} src={url} alt={b.fee}/>}
    <button type="button" className="pill" onClick={()=>{setDone(true);replay(PERSONAL[lang].paid)}}>{display(o.demo,lang)} · {display(o.pay,lang)} {money(amount)}</button>
  </div>;
}
