import {Play} from 'lucide-react';
import {display} from './boni';
import { PERSONAL, BUSINESS, fill } from '../../shared/strings.js';
import { setContact, replay, useStore } from './store';

export function Contact() {
  const st=useStore();
  const p=PERSONAL[st.lang==='hl'?'en':st.lang];
  const label=st.lang==='hl'?'Assistant ka naam':BUSINESS[st.lang].assistant;
  const contact=st.data.profile ?? st.contact;
  return <div className="set-row set-row--stack">
    <span className="langs">{(['female','male'] as const).map(voice=>
      <button key={voice} type="button" className="pill" disabled={st.busy || st.reviewing}
        aria-pressed={voice===(contact.voice??'female')} onClick={()=>{
          const assistant=contact.assistant && ![p.female,p.male].includes(contact.assistant)?contact.assistant:p[voice];
          setContact({voice,assistant});
          replay(fill(PERSONAL[st.lang].intro,{name:assistant}));
        }}><Play size={16}/>{p[voice]}</button>)}</span>
    <input key={contact.assistant} aria-label={label} maxLength={60} defaultValue={display(contact.assistant??'',st.lang)}
      placeholder={label} onBlur={e=>{const assistant=e.target.value.trim();if(assistant && assistant!==display(contact.assistant??'',st.lang))setContact({assistant})}}
      onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}/>
  </div>;
}
