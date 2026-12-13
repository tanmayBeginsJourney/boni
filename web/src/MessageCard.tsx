import {useEffect,useState,useMemo,type ReactNode} from 'react';
import {Share2,ChevronRight} from 'lucide-react';
import {artKey,useStore,wantArt,setNote,type Show} from './store';
import {drawPoster,drawDetails} from './poster';
import {posterPages,sharePoster} from './sharing';
import {shareText,posterCaption,type Ctx} from './cards';
import {ACTIVITY,BUSINESS,methodLabel} from '../../shared/strings.js';
import type {CardOf,Card,Profile} from '../../shared/types.js';
import {balanceOf} from '../../shared/select.js';
import {assistant,cash,display,person,when,hour,hn} from './boni';
import {Fee} from './Fee';

const NO_PROFILE:Profile={name:'',town:'',work:'',kind:'goods'};
const FILE_NAME='boni-poster.png';
function usePhotoUrl(file: Blob | null) {
  const [source, setSource] = useState<{ file: Blob; url: string }>();
  useEffect(() => {
    if (!file) { setSource(undefined); return; }
    const url = URL.createObjectURL(file);
    setSource({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return source?.file === file ? source.url : null;
}

export function ChatImage({ file, label }: { file: Blob; label: string }) {
  const url = usePhotoUrl(file);
  return url ? <img className="chat-image" src={url} alt={label} /> : null;
}



export function Grid({fields}:{fields:{label:string;value:string}[]}){
  return <div className="bn-card__grid">{fields.map((f,i)=><div className="bn-card__cell" key={i}><span>{f.label}</span><b>{f.value}</b></div>)}</div>
}

export function MessageCard({show,ctx,time,flat=false,stale=false}:{show:Show;ctx:Ctx;time?:string;flat?:boolean;stale?:boolean}){
  const st=useStore(), {profile,s,lang,today}=ctx;
  const target:Card|null=show.kind==='help'?null:show;
  const say=(t:string)=>display(t,lang,assistant(profile,st.contact,st.lang));
  const [rendered,setRendered]=useState<{key:string;same?:string;files:File[]}|null>(null);
  const posterCard: CardOf<'poster'> | null =
    show?.kind === 'poster' ? show : target?.kind === 'poster' ? target : null;
  const original = st.made.find(m => m.card === posterCard);
  const art = original ? st.art[artKey(original.card, original.photoId)] : undefined;
  const posterPhoto = art instanceof Blob ? art : original?.photo ?? null;
  // With her own photo the poster is on screen at once and the cleaned-up picture replaces it; without one there is nothing to show yet.
  const improving = posterCard?.variant === 'product' && art === 'wait' && !!original?.photo;
  const waitingForArt = posterCard?.variant === 'product' && art === 'wait' && !original?.photo;


  // A product poster on screen asks for its photo once; the answer is kept for the session.
  const shownPoster = !stale && show?.kind === 'poster' ? show : null;
  useEffect(() => {
    if (shownPoster && st.view?.show===shownPoster) wantArt(shownPoster);
  }, [shownPoster, st.photoId,st.view]);

  const details = useMemo(() => show?.kind === 'details' ? show.customer :
    show?.kind === 'message' && show.amount ? {name:show.to,updated:st.today,fields:[{label:profile?.name ?? 'Boni',value:show.text}]} :
    show?.kind === 'report' && show.image ? {name:show.title,updated:show.date,fields:show.rows} : null,[show,st.today,profile,s]);
  const posterKey = JSON.stringify([details, original?.key, st.lang, profile, !!posterPhoto, art instanceof Blob]);
  // The same poster with a better photo keeps the old picture up until the new one is drawn.
  const same = original ? JSON.stringify([original.key, st.lang, profile]) : undefined;
  const previews = rendered && (rendered.key === posterKey || (same && rendered.same === same)) ? rendered.files : [];
  useEffect(() => {
    setRendered(r => same && r?.same === same ? r : null);
    let active = true;
    if (details) {
      drawDetails({...details,name:say(details.name),fields:details.fields.map(f=>({label:say(f.label),value:say(f.value)}))}, st.lang, show?.kind==='message' && show.amount && profile ? {profile, amount:show.amount} : undefined).then(blob => {
        if (active) setRendered({ key: posterKey, files: [new File([blob], 'boni-details.png', { type: 'image/png' })] });
      }).catch(() => { if (active) setNote('turn'); });
      return () => { active = false; };
    }
    if (!posterCard || waitingForArt) return;
    const pages = posterPages(posterCard);
    Promise.all(pages.map(async (page, i) => {
      const blob = await drawPoster({...page,title:say(page.title),lines:page.lines.map(say),items:page.items?.map(i=>({...i,name:say(i.name)}))}, profile ?? NO_PROFILE, st.lang, posterPhoto);
      return new File([blob], pages.length === 1 ? FILE_NAME : 'boni-' + (i + 1) + '.png', { type: 'image/png' });
    })).then(files => {
      if (active) setRendered({ key: posterKey, same, files });
    }).catch(() => { if (active) setNote('turn'); });
    return () => { active = false; };
  }, [details, posterCard, posterKey, posterPhoto, waitingForArt]);

  const share = async (file = previews[0]) => {
    if (!target) return;
    if (target.kind !== 'poster' && target.kind !== 'details' && target.kind !== 'report' && !(target.kind==='message' && target.amount)) {
      const body = say(shareText(target,ctx) ?? '');
      if (body) window.open(`https://wa.me/?text=${encodeURIComponent(body)}`, '_blank', 'noopener');
      return;
    }
    if (!file || waitingForArt) return;
    const caption = say(target.kind==='message' ? target.text : target.kind === 'report' ? target.title : target.kind === 'details' ? ACTIVITY[st.lang].details : posterCaption(target, profile));
    if (await sharePoster(file, caption) !== 'download') return;
    const a = document.createElement('a');
    const url = URL.createObjectURL(file);
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    window.open(`https://wa.me/?text=${encodeURIComponent(caption)}`, '_blank', 'noopener');
    setNote('posterSaved');
  };


  const b=BUSINESS[lang];
  const title=(h:string,e:string)=>hn(lang,h,e);
  const due=title('बाकी','due'),paid=title('मिल गया','paid');
  const chip=(isDue:boolean)=><span className={'bn-chip bn-chip--'+(isDue?'due':'paid')}>{isDue?due:paid}</span>;
  const rows:ReactNode[]=[];
  function row(label:string,value:ReactNode,tag?:boolean){
    rows.push(<div className="bn-card__row" key={rows.length}><span>{say(label)}</span><span className="bn-card__val">{typeof value==='string'?say(value):value}{tag!==undefined&&chip(tag)}</span></div>);
  }
  let batch=0,head='',subject='',sub='',note='',total:ReactNode=null;
  function sum(label:string,n:number,tag?:boolean){
    total=<div className={'bn-card__total'+(tag===false?' bn-card__total--paid':'')}>{tag===undefined?<span className="bn-card__total-label">{say(label)}</span>:chip(tag)}<span className="bn-amount">{cash(n)}</span></div>;
  }
  const name=(n:string)=>person(n,lang,profile);
  const repair=/repair|plumb|electric|मरम्मत/i.test(profile?.work??'');
  switch(show.kind){
    case 'order':{
      const o=show.order;
      head=o.status==='cancelled'?s.status.cancelled:o.ready?b.ready:o.status==='delivered'?s.status.delivered:o.customerFields?.length?title('नाप और ऑर्डर','Measurements'):repair?title('काम लिख लिया','Visit booked'):o.time?title('बुकिंग पक्की','Booking confirmed'):title('ऑर्डर लिख लिया','Order saved');
      subject=name(o.customer)+', '+o.item;
      sub=[when(o.due,lang),o.time&&hour(o.time,lang)].filter(Boolean).join(', ');
      if(o.customerFields) rows.push(<Grid key="fields" fields={o.customerFields.map(f=>({label:say(f.label),value:say(f.value)}))}/>);
      if(o.qty!==1)row(title('कितने','Quantity'),String(o.qty));
      if(o.fulfilled)row(b.progress,String(o.fulfilled));
      if(o.status!=='cancelled')row(o.estimate?b.estimate:title('कुल','Total'),cash(o.total));
      if(o.paid)row(o.advanceKept?b.kept:o.status==='delivered'?paid:title('अग्रिम','Advance'),cash(o.paid),false);
      if(o.refundDue)sum(b.refund,o.refundDue);
      else if(!o.estimate&&o.status!=='cancelled')sum(due,show.balance,show.balance>0);
      note=o.note??''; break;
    }
    case 'payment':
      head=repair?title('बिल तैयार है','Bill'):title('पैसे मिल गए','Payment received');subject=name(show.customer);
      sum(paid,show.amount,false);note=due+', '+cash(show.balance);break;
    case 'service_price':
    case 'price':{
      const i=show.item;subject=i.name;head=title('दाम निकाल लिया','Price');
      if(show.kind==='price'){
        const sheet=i.sheet;
        if(sheet) {sub=sheet.units+' '+i.unit;sheet.lines.forEach(l=>row(l.label,cash(l.amount)))}
        if(i.unitCost!=null){row(title('एक का खर्च','Unit cost'),cash(i.unitCost));note=title('बचे','Earnings')+', '+cash(show.profitPerUnit)+(i.unit?' / '+say(i.unit):'');batch=show.batchProfit}
      }else{
        row(s.material,cash(show.material));row(s.travel,cash(show.travel));row(show.hours+' × '+cash(show.hourlyRate),show.difficulty);
      }
      sum(s.price,i.price);
      if(batch>0)note+=', '+title('पूरे बैच पर बचे','whole batch')+' '+cash(batch);break;
    }
    case 'report':
      head=show.title;sub=when(show.date,lang);show.rows.forEach(r=>row(r.label,r.value));
      if(show.fee)rows.push(<Fee key="fee" lang={lang} amount={show.fee} week={show.date}/>);break;
    case 'details':
      head=title('नाप और जानकारी','Customer details');subject=name(show.customer.name);sub=when(show.customer.updated,lang);
      rows.push(<Grid key="grid" fields={show.customer.fields.map(f=>({label:say(f.label),value:say(f.value)}))}/>);break;
    case 'catalog':
      head=title('रेट कार्ड','Rate card');subject=profile?.work??'';show.items.forEach(i=>row(i.name,cash(i.price)));break;
    case 'customers':
      head=title('किसका कितना बाकी है','Customer balances');
      show.rows.forEach(r=>row(name(r.name),cash(r.balance),!!r.balance));sum(due,show.rows.reduce((n,r)=>n+r.balance,0));break;
    case 'ledger':
      head=title('महीने का हिसाब','This month');
      row(title('आए','Received'),cash(show.in));row(title('खर्च','Spent'),cash(show.out));row(due,cash(show.pending),show.pending>0);
      sum(title('बचे','Net'),show.saved);break;
    case 'today':
      head=title('आज का काम','Today’s work');
      [...show.due,...show.upcoming].forEach(o=>row(name(o.customer)+', '+o.item,[o.due!==today&&when(o.due,lang,today),o.time&&hour(o.time,lang),balanceOf(o)?cash(balanceOf(o)):null].filter(Boolean).join(', ')));
      if(!rows.length)note=s.emptyToday;break;
    case 'message':head=title('भेजने के लिए','Message');subject=name(show.to);note=show.text;break;
    case 'poster':head=waitingForArt||improving?title('पोस्टर बन रहा है','Making your poster'):show.variant==='rate_card'?title('रेट कार्ड','Rate card'):title('पोस्टर तैयार है','Poster ready');if(!previews.length){subject=show.title;note=show.lines.join(' ')}break;
    case 'links':
      head=show.query;
      for(const l of [...(show.results??[]),{title:'YouTube',url:show.youtube},{title:s.links.images,url:show.images}]){
        if(/^https:\/\//.test(l.url))rows.push(<a className="bn-card__row" key={l.url} href={l.url} rel="noopener noreferrer" target="_blank">{say(l.title)}<ChevronRight/></a>);
      }break;
    case 'help':
      head=s.whatCan;s.abilities.forEach(a=>rows.push(<button className="bn-card__row" key={a.name} onClick={()=>ctx.say(a.example)}>{say(a.example)}</button>));break;
  }
  const currentOrder=show.kind==='order'?ctx.data.orders.find(o=>o.id===show.order.id):null;
  const outdated=show.kind==='order'&&(!currentOrder||currentOrder.status!==show.order.status||currentOrder.paid!==show.order.paid||currentOrder.total!==show.order.total||currentOrder.due!==show.order.due||currentOrder.time!==show.order.time||currentOrder.item!==show.order.item||currentOrder.customer!==show.order.customer);
  const canSend=!stale && !outdated && (['catalog','message','poster','payment','details'].includes(show.kind)||show.kind==='order'&&show.order.status!=='cancelled'||show.kind==='report'&&show.image);
  const forward=title('WhatsApp पर भेजें','Share on WhatsApp');
  const content=<><div className="bn-card">
    <div className="bn-card__head"><img className="bn-mark" height={22} alt="" src="/assets/logos/boni-mark-ink.svg"/><span className="bn-card__label">{say(head)}</span></div>
    <div className="bn-card__body">
      {subject&&<div className="bn-card__subject">{say(subject)}</div>}
      {sub&&<div className="bn-card__when">{say(sub)}</div>}
      {rows}{total}{note&&<p className="bn-card__note">{say(note)}</p>}
      {show.kind==='poster' && !waitingForArt && previews.map((file,i)=><button className="preview" disabled={!canSend} key={i} onClick={()=>void share(file)}><ChatImage file={file} label={say(show.title)}/>{previews.length>1&&<span>{forward} {i+1}/{previews.length}</span>}</button>)}
      {(waitingForArt||improving)&&<div className="bn-live"><i/><i/><i/><i/></div>}
      {show.kind==='message' && show.amount && previews[0] && <ChatImage file={previews[0]} label="UPI"/>}
    </div>
  </div>
  {outdated&&!stale&&<div className="bn-meta">{title('पुरानी पर्ची','Earlier slip')}</div>}
  {canSend&&previews.length<=1&&<button className="ba-fwd" disabled={waitingForArt||!!(posterCard||details)&&!previews.length} onClick={()=>void share()}><Share2 size={20}/>{forward}</button>}
  {time&&<div className="bn-meta">{time}</div>}</>;
  return flat?content:<div className="bn-row"><div className="bn-bubble bn-bubble--in bn-bubble--card">{content}</div></div>;
}
