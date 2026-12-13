import {useState,useEffect,type CSSProperties} from 'react';
import {CheckCheck,Pause,Play} from 'lucide-react';
import {clock} from './boni';
import {PANEL} from '../../shared/strings.js';
import {quiet,replay,useStore} from './store';
import {playback} from './voice';

export function Avatar({small=false}:{small?:boolean}){
  return <img className={'bn-avatar'+(small?' bn-avatar--sm':'')} alt="" src="/assets/logos/boni-avatar.svg"/>;
}
export function Live(){return <span className="bn-live" aria-label="…"><i/><i/><i/><i/></span>}
export function Timer({start}:{start:number}){
  const [n,set]=useState(()=>Math.max(0,Math.floor((performance.now()-start)/1000)));
  useEffect(()=>{const id=setInterval(()=>set(Math.max(0,Math.floor((performance.now()-start)/1000))),250);return ()=>clearInterval(id)},[start]);
  return <>{clock(n)}</>
}
const pattern=[31,61,37,76,52,26,42,68,25,79,55,92,45,66,78,40,59,89,54,69,31,87,62,45,57,83,44,69,31,52,78,35,66,48,86,46,72,55];
export function Bars({live,big=false,progress=0,count=32}:{live?:()=>number;big?:boolean;progress?:number;count?:number}){
  const [level,set]=useState(0);
  useEffect(()=>{
    if(!live||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const id=setInterval(()=>{const v=live();set(v>0.02?Math.min(1,v*2):0)},90);
    return ()=>clearInterval(id);
  },[live]);
  return <div className={big?'ba-bigwave':'bn-wave'} aria-hidden="true">{pattern.slice(0,count).map((h,i)=><i key={i} className={live||i<count*progress?'is-played':''} style={{'--h':live?(big?h*(.8+level*.4):Math.max(8,h*level)):h} as CSSProperties}/>)}</div>
}
export function PlayNote({text,id,clip}:{text:string;id:string;clip?:Blob}){
  const st=useStore(), active=st.speaking&&st.playing===id;
  return <button type="button" className="bn-play" aria-label={active?PANEL[st.lang].pause:PANEL[st.lang].play} onClick={()=>active?quiet():replay(text,id,clip)}>{active?<Pause size={16} fill="currentColor"/>:<Play size={16} fill="currentColor"/>}</button>
}
export function Note({text,id,time,out=false,duration,clip,strip=false,source}:{text:string;id:string;time?:string;out?:boolean;duration?:number;clip?:Blob;strip?:boolean;source?:string}){
  const st=useStore(),active=st.speaking&&(st.playing===id||!out&&source===st.playing);
  const [position,set]=useState(0);
  const [seconds,setSeconds]=useState(duration??Math.max(1,Math.round(text.split(/\s+/).length/2.6)));
  useEffect(()=>setSeconds(duration??Math.max(1,Math.round(text.split(/\s+/).length/2.6))),[duration,text]);
  useEffect(()=>{
    if(!active){set(0);return}
    const id=setInterval(()=>{const p=playback();if(p){set(p.progress);setSeconds(Math.ceil(p.duration))}},100);
    return ()=>clearInterval(id);
  },[active]);
  const voice=<div className="bn-voice"><PlayNote text={source??text} id={active?st.playing!:id} clip={clip}/><div className="bn-voice__body"><Bars count={out?38:26} progress={active?position:out?1:0}/><div className="bn-voice__foot"><span>{clock(seconds)}</span><span className="bn-meta">{time}{out&&!strip&&<span className="bn-tick bn-tick--read"><CheckCheck size={16}/></span>}</span></div></div>{!out&&<Avatar small/>}</div>;
  if(strip)return <div className="ba-strip">{voice}</div>;
  return <div className={'bn-row'+(out?' bn-row--out':'')}><div className={'bn-bubble bn-bubble--'+(out?'out':'in')}>{voice}<p className="ba-said">{text}</p></div></div>
}
