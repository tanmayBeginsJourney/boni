import {Fragment,useEffect,useMemo,useRef,useState,type ChangeEvent,type KeyboardEvent as ReactKeyboardEvent,type MouseEvent} from 'react';
import {Phone,PhoneOff,Search,Camera,Keyboard,Mic,MicOff,Volume2,VolumeX,ArrowLeft,ChevronDown,X,CheckCheck,Send,Undo2} from 'lucide-react';
import {Bars,Note,PlayNote,Avatar,Timer,Live} from './Notes';
import {assistant,display,when} from './boni';
import {MessageCard,ChatImage} from './MessageCard';
import {postTurn} from './api';
import {playback} from './voice';
import {recordings,setSpeaker} from './store';
import {todayCard,balanceOf,ledgerCard} from '../../shared/select.js';
import { Fee } from './Fee';
import type { Card } from '../../shared/types.js';
import { line as fixedLine, chip } from '../../shared/lines.js';
import { PERSONAL, BUSINESS, ACTIVITY, REVIEW, STRINGS, UI, fill, type Panel } from '../../shared/strings.js';
import { type Ctx } from './cards';
import { History } from './History';
import { imageIn, shrink } from './photo';
import {
  attach,
  dismissNotice, shownNotices,
  detach,
  getState,
  openCard,
  quiet,
  replay,
  retryLast,
  send,
  setNote,
  undoLast,
  useStore,
  type Via,
} from './store';
import { canListen, cue, hasEars, listen, openMeter, type Listener, type Meter } from './voice';

const COUNT_MS = 1200; // dictation countdown before sending
const DICTATION_MIN = 12; // characters landing at once that mark dictated or pasted text
const HOLD_MS = 220; // how long the space bar is held before it becomes push-to-talk

type Live = { kind:'listen'|'count';text:string };
export function App() {
  const st = useStore();
  const s = STRINGS[st.lang];
  const u = UI[st.lang];
  const profile = st.data.profile;
  const blocked = !st.online;

  const fine = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches, []);
  const micLevel = useRef(0);
  const recordingStarted=useRef(0);
  const misses = useRef(0);
  const [focusMode, setFocusMode] = useState(false);
  const current = useRef<HTMLDivElement>(null);
  useEffect(() => {
    current.current?.scrollIntoView({ block: 'start' });
  }, [st.thread, st.line, st.busy, st.reviewing, focusMode]);
  const [text, setText] = useState('');
  const [live, setLive] = useState<Live | null>(null);
  const [panel, setPanel] = useState(false);
  const [panelStart, setPanelStart] = useState<keyof Panel>();
  const press = useRef<{ timer: number; long: boolean }>({ timer: 0, long: false });


  const [keyboard,setKeyboard]=useState(false);
  const [muted,mute]=useState(false);
  const [mini,minimize]=useState(false);
  const [callStart,setCallStart]=useState(0);
  const [query,setQuery]=useState(false);
  const [asking,setAsking]=useState(false);
  const [transcribing,transcribe]=useState(false);
  const [result,setResult]=useState<{question:string;answer:string;card?:Card;duration?:number;clip?:Blob;time:string}>();
  const sequence=useRef(0);
  const composeDraft=useRef('');
  const [via,setVia]=useState<Via>('typed');
  const latestClip=useRef<Blob|undefined>(undefined);
  // Both Hindi choices use the Hindi wording: Devanagari for shuddh Hindi, the Hinglish twin in Latin letters for Hinglish.
  const hi=st.lang==='hi'||st.lang==='hl', name=assistant(profile,st.contact,st.lang);
  const hn=(dev:string,latin:string)=>st.lang==='hl'?latin:dev;
  const t=(v:string)=>display(v,st.lang,name);
  const now=()=>new Date().toTimeString().slice(0,5);
  const [opened]=useState(now);
  useEffect(()=>()=>{sequence.current++},[]);
  const ask=async(question:string,via:Via,duration?:number,clip?:Blob)=>{
    if(!question.trim()||asking||st.busy)return;
    const token=++sequence.current,time=now(),base={question,duration,clip,time};
    quiet();setAsking(true);setResult({...base,answer:''});
    let answer='',card:Card|undefined,complete=false,wrote=false;
    try{
      await postTurn({text:question,lang:st.lang,via,state:st.data,history:[],today:st.today,now:time,activity:st.activity.slice(-8)},ev=>{
        if(ev.type==='state'){complete=true;wrote=ev.wrote}
        if(ev.type==='card')card=ev.card;
        if(ev.type==='say')answer=ev.text;
      });
      if(!complete||!answer)throw Error();
      if(!wrote&&!card){
        const normalized=' '+t(question).toLocaleLowerCase().replace(/[^\p{L}\p{M}\d]+/gu,' ')+' ';
        const isAbout=(customer:string)=>normalized.includes(' '+t(customer).toLocaleLowerCase().trim()+' ');
        const matches=st.data.orders.filter(o=>o.status!=='cancelled'&&isAbout(o.customer)&&balanceOf(o)>0);
        if(matches.length===1&&/बाकी|baa?ki|balance|owe|due/i.test(normalized)){
          const order=matches[0];
          card={kind:'order',order,balance:balanceOf(order)};
        }else if(/^(इस महीने कितना आया|Is mahine kitna aaya|How much came in this month)\??$/i.test(question)){
          card=ledgerCard(st.data,st.today);
        }
      }
      if(wrote){
        answer=hi?hn('कुछ बदलना हो तो चैट में बोलिए।','Kuch badalna ho toh chat mein boliye.'):'To make changes, ask in chat.';
        card=undefined;
      }
    }catch{answer=hi?hn('एक बार फिर पूछिए।','Ek baar phir poochhiye.'):'Please ask again.';card=undefined}
    if(sequence.current!==token)return;
    setAsking(false);setResult({...base,answer,card});
    if(st.speaker&&!document.hidden)replay(answer,'query-answer');
  };
  const field = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const bar = useRef<HTMLElement>(null);
  const prevLen = useRef(0);
  const burst = useRef({ start: 0, last: 0, chars: 0 });
  const counting = useRef<{ raf: number; timer: number } | null>(null);
  const pending = useRef(false); // dictated text waiting for the current turn to finish
  const listener = useRef<Listener | null>(null);
  const meter = useRef<Meter | null>(null);
  const heard = useRef('');
  const ptt = useRef<{ timer: number; live: boolean } | null>(null);
  const panelOpen = useRef(false);
  panelOpen.current = panel;

  // ---- the field keeps focus, so dictation (Wispr Flow) and plain typing always land in it ----

  const refocus = () => {
    if (!fine || query) return;
    requestAnimationFrame(() => {
      if (panelOpen.current) return;
      field.current?.focus({ preventScroll: true });
    });
  };

  const putText = (value: string) => {
    prevLen.current = value.length;
    setText(value);
  };

  // ---- her photo: picked, pasted or dropped, it waits for her next words ----

  const addPhoto = async (file: Blob) => {
    if(panelOpen.current||query)return;
    const made = await shrink(file);
    if (getState().busy) return;
    if (!made) { setNote('photoFailed'); return; }
    attach(made);
    refocus();
  };

  // ---- sending ----

  const stopCount = (): boolean => {
    const c = counting.current;
    if (!c) return false;
    cancelAnimationFrame(c.raf);
    clearTimeout(c.timer);
    counting.current = null;
    setLive(null);
    return true;
  };

  const submit = (raw: string, via: Via,clip?:Blob) => {
    const value = raw.trim() || (!query&&getState().pending ? s.photo : '');
    if (!value||asking) return;
    stopCount();
    const now = getState();
    if (now.busy || !now.online) {
      // Nothing is lost: spoken words wait in the field and go out when the current turn ends.
      if (via === 'voice') {
        putText(value);
        pending.current = now.online;
      }
      return;
    }
    putText('');
    const duration=via==='voice'&&recordingStarted.current?Math.max(1,Math.round((performance.now()-recordingStarted.current)/1000)):undefined;
    if(!query){setVia(via);latestClip.current=clip}
    setKeyboard(false);
    if(query)void ask(value,via,duration,clip);
    else void send(value,via,duration,clip);
    recordingStarted.current=0;
    refocus();
  };

  const sendChip = (value: string) => {
    if (getState().busy) return;
    stopCount();
    if(listener.current)cancelListen();
    putText('');
    if(!getState().reviewing)setVia('chip');
    void send(value,'chip');
    refocus();
  };

  const startCount = (value: string) => {
    stopCount();
    const t0 = performance.now();
    const c = { raf: 0, timer: 0 };
    const tick = (now: number) => {
      bar.current?.style.setProperty('--p', Math.min(1, (now - t0) / COUNT_MS).toFixed(3));
      c.raf = requestAnimationFrame(tick);
    };
    c.raf = requestAnimationFrame(tick);
    c.timer = window.setTimeout(() => {
      stopCount();
      submit(field.current?.value ?? value, 'voice');
    }, COUNT_MS);
    counting.current = c;
    setLive({ kind: 'count', text: value.trim() });
  };

  // ---- the mic ----

  const closeMeter = () => {
    meter.current?.close();
    meter.current = null;
  };

  const startListen = () => {
    if (document.hidden || listener.current || getState().busy || !getState().online) return;
    if (asking)return;
    if (!canListen()) {
      setKeyboard(true);
      setFocusMode(false);
      setNote('micFailed');
      return;
    }
    quiet();
    stopCount();
    setNote(null);
    heard.current = '';
    recordingStarted.current=performance.now();
    const l = listen(getState().lang, {
      onText: (t) => {
        heard.current = t;
        setLive({ kind: 'listen', text: t });
      },
      onLevel: (v) => {
        micLevel.current = v;
      },
      onThinking: () => {
        transcribe(true);
        cue('stop');
        micLevel.current = 0;
      },
      onDone: (t,clip) => {
        transcribe(false);
        misses.current = 0;
        micLevel.current = 0;
        listener.current = null;
        heard.current = '';
        closeMeter();
        setLive(null);
        // Anything she had already typed goes out with what she said.
        submit([field.current?.value.trim(), t].filter(Boolean).join(' '), 'voice',clip);
      },
      onError: (e) => {
        transcribe(false); if(e!=='nospeech')setKeyboard(true);
        recordingStarted.current=0;
        if (e !== 'nospeech' || ++misses.current >= 2) setFocusMode(false);
        listener.current = null;
        closeMeter();
        setLive(null);
        setNote(e === 'denied' ? 'micDenied' : e === 'nospeech' ? 'noSpeech' : 'micFailed');
        refocus();
      },
    });
    if (!l) {
      setFocusMode(false);
      setNote('micFailed');
      return;
    }
    listener.current = l;
    cue('start');
    setLive({ kind: 'listen', text: '' });
    // A second microphone stream measures loudness for the wave. On phones the recogniser needs the
    // microphone to itself, so the wave moves on its own there.
    if (fine && !hasEars()) {
      void openMeter().then((m) => {
        if (!m) return;
        if (listener.current === l) meter.current = m;
        else m.close();
      });
    }
  };

  /** She is done speaking: deliver what was heard. */
  const stopListen = () => listener.current?.stop();

  /** Stop without sending. What was heard so far stays as her words. */
  const cancelListen = () => {
    const l = listener.current;
    if (!l) return;
    recordingStarted.current=0;
    transcribe(false);l.cancel();
    listener.current = null;
    closeMeter();
    setLive(null);
    if (heard.current) putText([field.current?.value.trim(), heard.current].filter(Boolean).join(' '));
    heard.current = '';
    refocus();
  };

  // ---- the history panel ----

  const openPanel = (start?: keyof Panel) => {
    setPanelStart(start);
    setFocusMode(false); quiet();
    stopCount();
    cancelListen();
    setPanel(true);
  };
  const closePanel = () => {
    setPanel(false);
    panelOpen.current = false;
    refocus();
  };

  // Handlers below are read by window listeners, which outlive a render.
  const act = useRef({ stopCount, submit, startListen, stopListen, cancelListen, closePanel, refocus, putText, addPhoto });
  act.current = { stopCount, submit, startListen, stopListen, cancelListen, closePanel, refocus, putText, addPhoto };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const a = act.current;
      if (e.key === 'Escape' && panelOpen.current) {
        e.preventDefault();
        a.closePanel();
        return;
      }
      if (panelOpen.current || e.target instanceof HTMLInputElement) return;
      pending.current = false;
      quiet(); // a key press means she is about to type or dictate
      if (counting.current) {
        // Any key stops the countdown and leaves the words where they are. Enter sends them now.
        const value = field.current?.value ?? '';
        a.stopCount();
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          a.submit(value, 'voice');
        } else if (e.key === 'Escape') {
          setFocusMode(false);
          e.preventDefault();
          e.stopPropagation();
        }
        return;
      }
      if (e.key === 'Escape') {
        setFocusMode(false);
        e.preventDefault();
        if (listener.current) a.cancelListen();
        else if (field.current?.value) a.putText('');
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const here = e.target === field.current || e.target === document.body;
      if (e.code === 'Space' && here && field.current && !field.current.value.trim()) {
        // Holding space with nothing typed is push-to-talk.
        if (!canListen() || !getState().online) return;
        e.preventDefault();
        if (!e.repeat && !ptt.current && !listener.current) {
          const hold = { timer: 0, live: false };
          hold.timer = window.setTimeout(() => {
            if (ptt.current !== hold) return;
            hold.live = true;
            act.current.startListen();
          }, HOLD_MS);
          ptt.current = hold;
        }
        return;
      }
      // A letter typed with nothing focused belongs in the field.
      if (e.target === document.body && e.key.length === 1) field.current?.focus({ preventScroll: true });
    };
    const release = () => {
      const hold = ptt.current;
      if (!hold) return;
      ptt.current = null;
      clearTimeout(hold.timer);
      if (hold.live) act.current.stopListen();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') release();
    };
    const back = () => act.current.refocus();
    const paste = (e: ClipboardEvent) => {
      const file = imageIn(e.clipboardData);
      if (!file) return;
      e.preventDefault();
      void act.current.addPhoto(file);
    };
    const over = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
    };
    const drop = (e: DragEvent) => {
      const file = imageIn(e.dataTransfer);
      if (!file) return;
      e.preventDefault();
      void act.current.addPhoto(file);
    };
    window.addEventListener('paste', paste);
    window.addEventListener('dragover', over);
    window.addEventListener('drop', drop);
    window.addEventListener('keydown', down, true);
    window.addEventListener('keyup', up, true);
    window.addEventListener('blur', release);
    window.addEventListener('focus', back);
    back();
    return () => {
      window.removeEventListener('keydown', down, true);
      window.removeEventListener('keyup', up, true);
      window.removeEventListener('blur', release);
      window.removeEventListener('focus', back);
      window.removeEventListener('paste', paste);
      window.removeEventListener('dragover', over);
      window.removeEventListener('drop', drop);
      listener.current?.cancel();
      listener.current = null;
      meter.current?.close();
      meter.current = null;
      if (counting.current) {
        cancelAnimationFrame(counting.current.raf);
        clearTimeout(counting.current.timer);
        counting.current = null;
      }
    };
  }, []);

  // When a turn ends: take focus back, and send dictation that arrived while it ran.
  useEffect(() => {
    if (st.busy) return;
    refocus();
    if (pending.current) {
      pending.current = false;
      const value = field.current?.value ?? '';
      if (value.trim()) startCount(value);
    }
  }, [st.busy]);

  useEffect(() => {
    document.documentElement.lang = st.lang==='hl'?'hi-Latn':st.lang;
  }, [st.lang]);

  useEffect(() => {
    if (st.online) refocus();
  }, [st.online]);

  useEffect(() => {
    const hide = () => {
      if (!document.hidden) return;
      setFocusMode(false);
      act.current.cancelListen();
      act.current.stopCount();
      pending.current = false;
      quiet();
    };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);

  // ---- field events ----

  const onInput = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    const added = value.length - prevLen.current;
    prevLen.current = value.length;
    setText(value);
    quiet();
    if (st.note) setNote(null);

    if ((e.nativeEvent as InputEvent).isComposing) { stopCount(); return; }
    const type = (e.nativeEvent as InputEvent).inputType ?? '';
    // Characters arriving far faster than hands can type are dictation too, even one at a time.
    const now = performance.now();
    const b = burst.current;
    if (added > 0) {
      if (now - b.last > 40) {
        b.start = now;
        b.chars = 0;
      }
      b.chars += added;
      b.last = now;
    }
    const edit = type.startsWith('delete') || type.startsWith('history');
    const dropped = type === 'insertFromPaste' || type === 'insertFromDrop';
    // A short spoken command ("पोस्टर बनाओ") is under 12 characters but still arrives as one paste.
    const pasted = !edit && (added >= DICTATION_MIN || (dropped && added >= 2));
    const streamed = added > 0 && b.chars >= DICTATION_MIN && now - b.start < b.chars * 25;

    if (!value.trim()) {
      stopCount();
      return;
    }
    if (focusMode&&value&&added===1)minimize(true);
    if (keyboard || edit || (dropped && st.reviewing)) { stopCount(); return; }
    if (pasted || streamed || counting.current) {
      if (getState().busy) pending.current = true;
      else startCount(value);
    }
  };

  const onFieldKey = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit(e.currentTarget.value, 'typed');
    }
  };

  // A click on anything that is not a text field hands focus back to the hidden field.
  const onAppClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!fine || panelOpen.current || query) return;
    if ((e.target as HTMLElement).closest('input, textarea, a')) return;
    if (window.getSelection()?.toString()) return;
    refocus();
  };


  const b=BUSINESS[st.lang];
  const ctx:Ctx={s,u,lang:st.lang,today:st.today,profile,data:st.data,activity:st.activity,photoUrl:null,photoWait:false,say:sendChip};
  const listening=live?.kind==='listen';
  const busy=st.busy||asking||transcribing;
  const level=()=>listening?(meter.current?.level()??micLevel.current):playback()?.progress?0.5+0.4*Math.sin(performance.now()/155):0;
  const toggle=()=>listener.current?stopListen():startListen();
  const end=()=>{cancelListen();quiet();setFocusMode(false);minimize(false);mute(false)};
  function openSearch(){
    end();stopCount();setPanel(false);composeDraft.current=text;putText('');setQuery(true);setResult(undefined);
  }
  function back(){
    ++sequence.current;stopCount();cancelListen();quiet();setQuery(false);setAsking(false);setResult(undefined);putText(composeDraft.current);refocus();
  }
  useEffect(()=>{
    if(!focusMode||muted||live||busy||st.speaking||panel||st.retry||blocked||query||(mini&&(keyboard||text)))return;
    const timer=setTimeout(()=>{if(!document.hidden&&!getState().speaking)act.current.startListen()},350);
    return ()=>clearTimeout(timer);
  },[focusMode,muted,live,busy,st.speaking,panel,text,st.retry,blocked,st.pending,query,mini,keyboard]);
  useEffect(()=>{
    if(!panel&&!query)shownNotices();
  },[st.notices,panel,query]);
  useEffect(()=>{
    if(!panel&&!query&&(!focusMode||mini))current.current?.scrollIntoView({block:'end'});
  },[panel,query,mini,st.view,live?.kind,keyboard,st.pending,st.note,st.art]);
  useEffect(()=>{if(!panel&&(keyboard||fine))field.current?.focus({preventScroll:true})},[keyboard,panel,query,fine,focusMode,mini]);
  const note=st.note?t(st.note==='photoFailed'?ACTIVITY[st.lang].vision:st.note==='posterSaved'?s.posterSaved:st.note==='nothingToSend'?u.nothingToSend:s.err[st.note]):'';
  const welcome=fill(PERSONAL[st.lang].intro,{name});
  const intro=profile?fill(s.greeting,{name:profile.name})+' '+u.homeAsk:welcome;
  const line=t(note||st.line?.text||intro);
  // Each time a shop is opened, the hello is read aloud and then the day's nudges, one after another.
  const greeted=useRef(0);
  useEffect(()=>{
    if(!st.greet||st.greet===greeted.current)return;
    greeted.current=st.greet;
    // A shop opened from outside the screen leaves no call, search, panel, recording or typed text behind.
    ++sequence.current;cancelListen();stopCount();putText('');setPanel(false);panelOpen.current=false;setQuery(false);setAsking(false);setResult(undefined);setFocusMode(false);minimize(false);setKeyboard(false);
    if(!st.speaker||st.thread.length||st.line)return;
    const queue=[{text:t(intro),id:'intro'},...st.notices.map(n=>({text:t(n.text),id:n.id}))];
    const next=(i:number)=>{const q=queue[i];if(q&&!getState().busy)replay(q.text,q.id,undefined,()=>next(i+1))};
    next(0);
  },[st.greet]);
  // A long press on the name opens settings, where the shop can be switched.
  const holdName={
    onPointerDown:()=>{clearTimeout(press.current.timer);press.current.long=false;press.current.timer=window.setTimeout(()=>{press.current.long=true;openPanel('settings')},550)},
    onPointerUp:()=>clearTimeout(press.current.timer),
    onPointerLeave:()=>clearTimeout(press.current.timer),
    onContextMenu:(e:MouseEvent)=>e.preventDefault(),
  };

  const showQuick=!st.busy&&!live;
  const choices=st.reviewing&&hi?[{label:hn('हाँ, सही है','Haan, sahi hai'),say:REVIEW.hi.yes},{label:hn('नहीं','Nahi'),say:REVIEW.hi.no}]:st.chips;
  const quick=(showQuick||focusMode&&st.reviewing&&!busy)&&(st.retry||choices.length>0||st.undoState||st.note==='noSpeech')&&<div className="bn-quick">
    {st.retry?<button className="bn-quick__btn" onClick={retryLast}>{t(s.err.retry)}</button>:choices.map((c,i)=><button key={i} className="bn-quick__btn" onClick={()=>sendChip(c.say??c.label)}>{t(c.label)}</button>)}
    {st.note==='noSpeech'&&misses.current>=2&&!choices.length&&(['today','new_order','who_owes'] as const).map(k=><button className="bn-quick__btn" key={k} onClick={()=>sendChip(chip(k,st.lang).label)}>{t(chip(k,st.lang).label)}</button>)}
    {st.undoState&&!st.reviewing&&!query&&<button className="bn-quick__btn" onClick={undoLast}><Undo2 size={16}/> {hi?hn('वापस लें','Waapas lein'):t(s.undo)}</button>}
  </div>;
  const input=<textarea tabIndex={!keyboard&&!query&&!text?-1:0} ref={field} rows={1} className="field field--open" placeholder={query?(hi?hn('कुछ भी पूछिए','Kuch bhi poochho'):'Ask anything'):hi?hn('बोलो','Bolo'):'Message'} value={text} aria-label={query?(hi?hn('खोजें','Search'):'Search'):(hi?'संदेश':'Message')} onChange={onInput} onKeyDown={onFieldKey}/>;
  const rec=<div className="bn-input bn-input--rec"><span className="bn-recdot"/><span className="bn-rectime"><Timer start={recordingStarted.current}/></span><Bars live={level} count={12}/><span className="bn-rechint">{transcribing?<Live/>:hi?hn('भेजने के लिए फिर दबाएँ','Dobara dabao, bhej do'):'Tap again to send'}</span></div>;
  if(panel)return <History st={st} ctx={ctx} onClose={closePanel} search={openSearch} start={panelStart}/>;
  if(query){
    const examples=st.lang==='hl'?['Kal kya kaam hai?','Is mahine kitna aaya?',st.data.items[0]?t(st.data.items[0].name)+' ka rate kya hai?':'Kiska kitna baaki hai?']:hi?['कल क्या काम है?','इस महीने कितना आया?',st.data.items[0]?t(st.data.items[0].name)+' का दाम क्या है?':'किसका कितना बाकी है?']:['What’s on tomorrow?','How much came in this month?','Who owes me?'];
    return <div className="bn-root shell">
      <header className="bn-header query-head">
        <button className="bn-iconbtn" onClick={back} aria-label={hi?hn('वापस','Back'):'Back'}><ArrowLeft/></button>
        {listening?rec:<div className="bn-input">{input}</div>}
        <button className={'bn-mic'+(listening?' bn-mic--rec':'')} disabled={busy} aria-label={hi?hn('पूछें','Ask'):'Ask'} onClick={()=>text.trim()&&!listening?submit(text,'typed'):toggle()}>{text.trim()&&!listening?<Send/>:<Mic/>}</button>
      </header>
      <div className="bn-wall query-wall"><div className="bn-thread">
        {result&&<div className="ba-sheet"><div className="ba-cap">{hi?hn('आपने पूछा','Aapne poochha'):'Your question'}</div>
          <Note strip out text={t(result.question)} time={result.time} duration={result.duration} clip={result.clip} id="query-user"/>
          <p className="bn-text">{t(result.question)}</p><div className="ba-rule"/>
          <div className="answer"><Avatar small/>{asking?<Live/>:<><strong className="bn-text">{t(result.answer)}</strong><PlayNote text={t(result.answer)} id="query-answer"/></>}</div>
          {result.card&&<MessageCard flat show={result.card} ctx={ctx}/>}
        </div>}
        {note&&<div className="bn-bubble">{note}</div>}
        <div className="bn-quick">{examples.map(q=><button key={q} disabled={busy||listening} className="bn-quick__btn" onClick={()=>{stopCount();putText('');void ask(q,'chip')}}>{q}</button>)}</div>
      </div></div>
    </div>
  }
  if(focusMode&&!mini)return <div className="bn-root shell ba-call">
    <div className="bn-composer parked">{input}</div>
    <div className="call-head"><button className="bn-iconbtn" aria-label={hi?hn('चैट','Chat'):'Chat'} onClick={()=>minimize(true)}><ChevronDown/></button></div>
    <div className="call-title"><h1 className="ba-callname">{name}</h1><Timer start={callStart}/></div>
    <div className="call-center"><Avatar/><Bars big count={12} live={level}/>
      {busy?<Live/>:<p aria-live="polite">{t(live?.text||line)}</p>}
      {st.reviewing&&quick}
    </div>
    <div className="call-controls">
      <button aria-label={t(s.speaker)} aria-pressed={st.speaker} onClick={()=>setSpeaker(!st.speaker)}>{st.speaker?<Volume2/>:<VolumeX/>}</button>
      <button aria-label={hi?hn('माइक','Mic'):'Mic'} aria-pressed={muted} onClick={()=>{if(!muted){cancelListen();putText('')}mute(!muted)}}>{muted?<MicOff/>:<Mic/>}</button>
      <button aria-label={t(b.end)} onClick={end}><PhoneOff/></button>
    </div>
  </div>;
  const last=st.thread.at(-1);
  const standalone=st.view&&st.view.show!==last?.card;
  const bubble=(body:React.ReactNode,out=false)=><div className={'bn-row'+(out?' bn-row--out':'')}><div className={'bn-bubble bn-bubble--'+(out?'out':'in')}>{body}</div></div>;
  const lastDay=last?.day??st.today;
  const day=(date:string)=><div className="bn-day"><span>{date===st.today?(hi?hn('आज','Aaj'):s.today):when(date,st.lang,st.today)}</span></div>;
  const outgoing=(value:string,voice:boolean,id:string,time?:string,duration?:number,clip?:Blob)=>voice?<Note text={t(value)} out id={id} time={time} duration={duration} clip={clip}/>:bubble(<><p className="bn-text">{t(value)}</p><div className="bn-meta">{time}<CheckCheck className="bn-tick--read" size={16}/></div></>,true);
  return <div className="bn-root shell" onClick={onAppClick}>
    <header className="bn-header chat-header">
      <button className="ba-who" {...holdName} onClick={()=>{if(press.current.long)press.current.long=false;else openPanel()}} aria-label={hi?hn('हिसाब','Hisaab'):'Accounts'}><Avatar/><span className="bn-header__text"><span className="bn-header__name">{t(name)}</span><span className="bn-header__status">{busy?<Live/>:blocked?(hi?hn('ऑफ़लाइन','offline'):'offline'):(hi?hn('ऑनलाइन','online'):'online')}</span></span></button>
      <button aria-label={hi?hn('खोजें','Search'):'Search'} className="bn-iconbtn" onClick={openSearch}><Search/></button>
      <button aria-label={hi?hn('कॉल करें','Call'):t(b.call)} className="bn-iconbtn" onClick={()=>{if(!focusMode){setCallStart(performance.now());misses.current=0;mute(false);setFocusMode(true)}minimize(false)}}><Phone/></button>
    </header>
    <div className="bn-wall chat-wall">
      {focusMode&&<button className="ba-hint" onClick={()=>minimize(false)}><Phone size={16}/> {name}, <Timer start={callStart}/></button>}
      <div className="bn-thread" role="log" aria-live="polite">
        {!st.thread.length&&day(st.today)}
        {!st.thread.length&&!st.line&&!st.busy&&<Note text={t(intro)} id="intro" time={opened}/>}

        {st.thread.map((msg,i)=>{
          const date=msg.day??st.today;
          const id=[date,msg.time,i].join('/');
          const stale=!!msg.eventId&&st.activity.some(a=>a.reverses===msg.eventId);
          return <Fragment key={id}>
            {(i===0||date!==(st.thread[i-1]?.day??st.today))&&day(date)}
            {msg.image&&bubble(<ChatImage file={msg.image} label={s.photo}/>,true)}
            {msg.role==='user'?outgoing(msg.text,msg.via==='voice',id,msg.time,msg.duration,recordings.get(msg)):
              <Note text={t(msg.text)} source={msg===last?msg.text:undefined} id={id} time={msg.time}/>}
            {msg.card&&<MessageCard show={msg.card} ctx={ctx} time={msg.time} stale={stale}/>}
            {stale&&bubble(t(s.undone))}
          </Fragment>
        })}
        {lastDay!==st.today&&day(st.today)}
        {st.notices.map(n=><Fragment key={n.id}>
          <Note text={t(n.text)} id={n.id} time={opened}/>
          {!!n.fee&&bubble(<Fee lang={st.lang} amount={n.fee} week={st.today}/>)}
          {n.orderId&&!n.ready&&<MessageCard show={todayCard(st.data,st.today)} ctx={ctx}/>}
          <div className="bn-quick">
            {(n.customer||n.orderId)&&<button className="bn-quick__btn" onClick={()=>{
              const o=st.data.orders.find(o=>o.id===n.orderId);
              if(o){
                const balance=balanceOf(o);
                openCard({kind:'message',to:o.customer,text:n.ready?fixedLine('msg_order_ready',st.lang,{to:o.customer,me:profile?.name??'',balance})+(balance?' '+s.balance+' ₹'+balance:''):[o.customer,o.item,o.due,o.time,profile?.name].filter(Boolean).join(', ')});
              }else if(n.customer)sendChip(chip('reminder',st.lang,n.customer).say!);
            }}>{t(b.reminder)}</button>}
            <button className="bn-quick__btn" onClick={()=>dismissNotice(n.id)}>{t(b.later)}</button>
          </div>
        </Fragment>)}
        {(st.busy||st.reviewing||st.retry)&&st.currentImage&&bubble(<ChatImage file={st.currentImage} label={s.photo}/>,true)}
        {(st.busy||st.reviewing||st.retry)&&st.me&&outgoing(st.me,via==='voice','new',now(),undefined,latestClip.current)}
        {st.reviewing&&bubble(<p className="bn-text">{t(st.line?.text??'')}</p>)}
        {!st.reviewing&&st.line&&st.line.text!==last?.text&&!standalone&&<Note text={t(st.line.text)} source={st.line.text} id="reply" time={now()}/>}
        {standalone&&st.view&&<MessageCard show={st.view.show} ctx={ctx}/>}
        {busy&&bubble(<Live/>)}
        {note&&bubble(note)}
        {blocked&&bubble(t(s.err.offline))}
        {st.pending&&bubble(<div className="attachment"><ChatImage file={st.pending.blob} label={s.photo}/><button className="ba-side" aria-label={t(s.close)} onClick={detach}><X/></button></div>,true)}
        {live?.kind==='listen'&&live.text&&bubble(t(live.text),true)}
        {quick}

        <div ref={current}/>
      </div>
      {listening&&<div className="bn-composer">{rec}<button className="bn-mic bn-mic--rec" disabled={transcribing} aria-label={hi?hn('भेजें','Send'):'Send'} onClick={stopListen}><Mic/></button></div>}
      <div className={'bn-composer'+(!listening&&(keyboard||text||live?.kind==='count')?'':' parked')}>
        <div className="bn-input"><button className="bn-iconbtn" aria-label={t(s.close)} onClick={()=>{field.current?.blur();stopCount();putText('');setKeyboard(false)}}><X/></button>{input}</div>
        <button className="bn-mic" disabled={busy||blocked} onClick={()=>{stopCount();text.trim()||st.pending?submit(text,'typed'):startListen()}} aria-label={hi?hn('भेजें','Send'):'Send'}>{text.trim()||st.pending?<Send/>:<Mic/>}</button>
        {live?.kind==='count'&&<span className="count" ref={bar}/>}
      </div>
      {!listening&&!keyboard&&!text&&<div className="ba-dock">
        <button className="ba-side" aria-label={hi?hn('कीबोर्ड','Keyboard'):'Keyboard'} onClick={()=>{setKeyboard(true);field.current?.focus()}}><Keyboard/></button>
        <button className="ba-bolo" disabled={busy||blocked} onClick={toggle}><Mic/>{hi?hn('बोलो','Bolo'):st.lang==='en'?'Speak':s.mic}</button>
        {st.pending?<button className="ba-side" aria-label={hi?hn('भेजें','Send'):'Send'} onClick={()=>submit('','typed')}><Send/></button>:<button className="ba-side" aria-label={t(s.photo)} disabled={busy} onClick={()=>picker.current?.click()}><Camera/></button>}
      </div>}
      <input hidden type="file" accept="image/*" ref={picker} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void addPhoto(f)}}/>
    </div>
  </div>;
}
