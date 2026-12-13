// The opening screen: language, assistant and who she is, set once before the chat opens.
// A demo shop or "skip" are one tap away. Settings > Reset brings this screen back.
import { useState, type FormEvent } from 'react';
import { LANGS, type Lang, type Profile } from '../../shared/types.js';
import { STRINGS } from '../../shared/strings.js';
import type { Shop } from '../../shared/seed.js';
import { Contact } from './Contact';
import { display, tri } from './boni';
import { finishSetup, setLang, startDemo, startShop, useStore } from './store';

type Work = { label: [hinglish: string, hindi: string, english: string]; work: [hindi: string, english: string]; kind: Profile['kind']; schedule: Profile['schedule'] };
const WORKS: Work[] = [
  { label: ['Parlour / Mehndi', 'पार्लर / मेहंदी', 'Parlour / Mehndi'], work: ['पार्लर और मेहंदी', 'Parlour and mehndi'], kind: 'service', schedule: 'slot' },
  { label: ['Silai / Tailor', 'सिलाई', 'Tailoring'], work: ['सिलाई', 'Tailoring'], kind: 'service', schedule: 'deadline' },
  { label: ['Achaar / Khana', 'अचार / खाना', 'Pickles / Food'], work: ['अचार', 'Pickles'], kind: 'goods', schedule: 'deadline' },
];
const DEMOS: { shop: Shop; label: [string, string, string] }[] = [
  { shop: 'rita', label: ['Rita · Beauty Parlour', 'रीता · ब्यूटी पार्लर', 'Rita · Beauty Parlour'] },
  { shop: 'rekha', label: ['Rekha · Tailors', 'रेखा · सिलाई', 'Rekha · Tailors'] },
  { shop: 'sunita', label: ['Sunita · Achaar, Karnal', 'सुनीता · अचार, करनाल', 'Sunita · Pickles, Karnal'] },
];
const GOODS = /achaar|achar|pickle|papad|cake|bak|tiffin|khana|food|snack|namkeen|sweet|mithai|अचार|पापड़|केक|टिफ़िन|टिफिन|खाना|मिठाई|नमकीन/i;

export function Setup() {
  const st = useStore();
  const l: Lang = st.lang;
  const say = (hinglish: string, hindi: string, english: string) => tri(l, hinglish, hindi, english);
  const pick = (v: [string, string, string]) => say(...v);
  const [name, setName] = useState('');
  const [town, setTown] = useState('');
  const [preset, setPreset] = useState<number | null>(null);
  const [work, setWork] = useState('');
  const [upi, setUpi] = useState('');
  const [error, setError] = useState(false);

  const choose = (i: number) => {
    setPreset(i);
    setWork(display(WORKS[i].work[l === 'en' ? 1 : 0], l));
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !work.trim()) { setError(true); return; }
    const p = preset !== null && work === display(WORKS[preset].work[l === 'en' ? 1 : 0], l) ? WORKS[preset] : null;
    const profile: Profile = {
      name: name.trim(),
      town: town.trim(),
      work: p ? p.work[l === 'en' ? 1 : 0] : work.trim(),
      kind: p ? p.kind : GOODS.test(work) ? 'goods' : 'service',
      ...(p?.schedule ? { schedule: p.schedule } : {}),
      ...(upi.trim() ? { upi: upi.trim() } : {}),
    };
    if (!startShop(profile)) setError(true);
  };

  return <div className="bn-root shell book setup">
    <header className="bn-header"><div className="bn-header__text">
      <div className="bn-header__name">Saathi</div>
      <div className="bn-header__status">{say('Shuru karne se pehle', 'शुरू करने से पहले', 'Before we start')}</div>
    </div></header>
    <form className="ba-info setup-form" onSubmit={submit}>
      <div className="setup-group">
        <span className="setup-head">{say('Bhasha', 'भाषा', 'Language')}</span>
        <span className="langs">
          {LANGS.map((v) => <button type="button" className="pill" key={v} aria-pressed={v === l} onClick={() => setLang(v)}>
            {v === 'hl' ? 'Hinglish' : v === 'hi' ? 'शुद्ध हिंदी' : STRINGS[v].name}
          </button>)}
        </span>
      </div>

      <div className="setup-group">
        <span className="setup-head">{say('Aapki saathi · awaaz aur naam', 'आपकी साथी · आवाज़ और नाम', 'Your assistant · voice and name')}</span>
        <Contact />
      </div>

      <div className="setup-group">
        <span className="setup-head">{say('Aapke baare mein', 'आपके बारे में', 'About you')}</span>
        <label className="setup-field"><span>{say('Aapka naam', 'आपका नाम', 'Your name')}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" maxLength={60} /></label>
        <label className="setup-field"><span>{say('Shehar', 'शहर', 'Town')}</span>
          <input value={town} onChange={(e) => setTown(e.target.value)} autoComplete="off" maxLength={60} /></label>
        <span className="setup-field">{say('Kaam', 'काम', 'Work')}</span>
        <span className="langs">{WORKS.map((w, i) => <button type="button" key={i} className="pill" aria-pressed={preset === i} onClick={() => choose(i)}>{pick(w.label)}</button>)}</span>
        <input aria-label={say('Kaam', 'काम', 'Work')} value={work} onChange={(e) => { setWork(e.target.value); setPreset(null); }}
          placeholder={say('Ya apna kaam likhiye', 'या अपना काम लिखिए', 'Or type your work')} autoComplete="off" maxLength={60} />
        <label className="setup-field"><span>{say('UPI ID (zaroori nahi)', 'यूपीआई आईडी (ज़रूरी नहीं)', 'UPI ID (optional)')}</span>
          <input value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="name@upi" inputMode="email" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} /></label>
      </div>
      {error && <span role="alert">{say('Naam aur kaam bataiye', 'नाम और काम बताइए', 'Add your name and work')}</span>}
      <button className="pill" type="submit" disabled={st.busy}>{say('Shuru karein', 'शुरू करें', 'Start')}</button>

      <div className="setup-group">
        <span className="setup-head">{say('Ya demo dukaan kholiye', 'या नमूना दुकान खोलिए', 'Or open a demo shop')}</span>
        {DEMOS.map((d) => <button type="button" key={d.shop} className="pill setup-demo" disabled={st.busy} onClick={() => startDemo(d.shop)}>{pick(d.label)}</button>)}
      </div>
      <button type="button" className="quiet" onClick={finishSetup}>{say('Abhi nahi, seedha baat karein', 'अभी नहीं, सीधे बात करें', 'Skip for now')}</button>
    </form>
  </div>;
}
