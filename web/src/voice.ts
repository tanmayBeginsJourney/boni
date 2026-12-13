import { looksHinglish } from '../../shared/words.js';
import { PERSONAL, fill } from '../../shared/strings.js';
// Speech in, speech out, and which language her words are in.
import type { Lang } from '../../shared/types.js';

const BCP: Record<Lang, string> = {
  hl: 'hi-IN',
  hi: 'hi-IN',
  en: 'en-IN',
  mr: 'mr-IN',
  gu: 'gu-IN',
  pa: 'pa-IN',
  ta: 'ta-IN',
  te: 'te-IN',
};

type Script = 'deva' | 'gu' | 'pa' | 'ta' | 'te' | 'latin';

/** The script most of the letters are in, or null when there are no letters. */
export function scriptOf(text: string): Script | null {
  const count: Record<Script, number> = { deva: 0, gu: 0, pa: 0, ta: 0, te: 0, latin: 0 };
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0;
    if (c >= 0x0900 && c <= 0x097f) count.deva++;
    else if (c >= 0x0a00 && c <= 0x0a7f) count.pa++;
    else if (c >= 0x0a80 && c <= 0x0aff) count.gu++;
    else if (c >= 0x0b80 && c <= 0x0bff) count.ta++;
    else if (c >= 0x0c00 && c <= 0x0c7f) count.te++;
    else if ((c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a)) count.latin++;
  }
  let best: Script | null = null;
  for (const key of Object.keys(count) as Script[]) {
    if (count[key] > 0 && (best === null || count[key] > count[best])) best = key;
  }
  return best;
}

/** Language follows her: a new script switches; Devanagari keeps Marathi if chosen; Latin keeps the current choice. */
export function followLang(text: string, current: Lang): Lang {
  const script = scriptOf(text);
  // Hindi typed or heard in Latin letters moves an English screen to Hinglish, as Hindi in its own letters already does.
  if (current === 'en' && script === 'latin' && looksHinglish(text)) return 'hl';
  if (script === null || script === 'latin') return current;
  if (script === 'deva') return current === 'mr' || current === 'hi' ? current : 'hl';
  return script;
}

/** The language to read a reply in. A reply in Latin letters is read by an English voice. */
export function replyLang(text: string, current: Lang): Lang {
  return scriptOf(text) === 'latin' ? 'en' : followLang(text, current);
}

// ---- listening (Web Speech API) ----

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

function recognitionCtor(): (new () => Recognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  return ((w.SpeechRecognition ?? w.webkitSpeechRecognition) as new () => Recognition) ?? null;
}

/** Quiet this long after she spoke means she is done. Shorter feels quicker; much shorter cuts her off mid-thought. */
const SILENCE_MS = 1500;

let ears = false;
/** Told by the health check: the server can transcribe a recording. */
export function setEars(on: boolean): void {
  ears = on;
}
export const hasEars = (): boolean => ears;
const canRecord = (): boolean =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

export const canListen = (): boolean => (ears && canRecord()) || recognitionCtor() !== null;

export type ListenError = 'denied' | 'nospeech' | 'failed';
export type Listener = {
  /** Finish now and deliver what was heard. */
  stop(): void;
  /** Stop without delivering anything. */
  cancel(): void;
};

/** Starts listening. Stops by itself on silence. Exactly one of onDone / onError fires unless cancelled. */
export function listen(
  lang: Lang,
  on: {
    onText(text: string): void;
    onDone(text: string, audio?:Blob): void;
    onError(error: ListenError): void;
    onLevel?(level: number): void;
    onThinking?(): void;
  },
): Listener | null {
  // With ears on the server the mic records and the server writes it down: this works in every browser.
  if (ears && canRecord()) return listenRecorded(lang, on);
  const Ctor = recognitionCtor();
  if (!Ctor) return null;
  let rec: Recognition;
  try {
    rec = new Ctor();
  } catch {
    return null;
  }
  rec.lang = BCP[lang];
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;

  let heard = '';
  let error: ListenError | null = null;
  let cancelled = false;
  let ended = false;
  let quiet = 0;

  rec.onresult = (e) => {
    let text = '';
    for (let i = 0; i < e.results.length; i++) text += e.results[i][0]?.transcript ?? '';
    heard = text.trim();
    if (!cancelled) on.onText(heard);
    // A short quiet with no new words means she is done.
    clearTimeout(quiet);
    if (heard) {
      quiet = window.setTimeout(() => {
        try {
          rec.stop();
        } catch {
          /* already stopped */
        }
      }, SILENCE_MS);
    }
  };
  rec.onerror = (e) => {
    if (e.error === 'aborted') return;
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') error = 'denied';
    else if (e.error === 'no-speech') error = 'nospeech';
    else error = 'failed';
  };
  rec.onend = () => {
    if (ended) return;
    ended = true;
    clearTimeout(quiet);
    if (cancelled) return;
    if (heard) on.onDone(heard);
    else on.onError(error ?? 'nospeech');
  };

  try {
    rec.start();
  } catch {
    return null;
  }
  return {
    stop() {
      try {
        rec.stop();
      } catch {
        /* already stopped */
      }
    },
    cancel() {
      cancelled = true;
      try {
        rec.abort();
      } catch {
        /* already stopped */
      }
    },
  };
}

/** Records until she stops speaking, then asks the server for the words. */
function listenRecorded(
  lang: Lang,
  on: { onDone(text: string, audio?:Blob): void; onError(error: ListenError): void; onLevel?(level: number): void; onThinking?(): void },
): Listener {
  let cancelled = false;
  let finished = false;
  let stream: MediaStream | null = null;
  let rec: MediaRecorder | null = null;
  let audio: AudioContext | null = null;
  let timer = 0;
  const chunks: Blob[] = [];

  const release = () => {
    clearInterval(timer);
    stream?.getTracks().forEach((t) => t.stop());
    void audio?.close().catch(() => undefined);
    stream = null;
    audio = null;
  };
  const fail = (e: ListenError) => {
    if (finished || cancelled) return;
    finished = true;
    release();
    on.onError(e);
  };
  const finish = () => {
    if (rec && rec.state !== 'inactive') rec.stop();
  };

  void (async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (err) {
      const name = (err as DOMException)?.name;
      return fail(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'failed');
    }
    if (cancelled) return release();
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream);
    } catch {
      return fail('failed');
    }
    rec = recorder;
    let spoke = false;
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    recorder.onstop = async () => {
      const type = recorder.mimeType || 'audio/webm';
      release();
      if (cancelled || finished) return;
      if (!spoke || !chunks.length) return fail('nospeech');
      on.onThinking?.();
      try {
        const clip=new Blob(chunks,{type});
        const res = await fetch(`/api/listen?lang=${lang}`, {
          method: 'POST',
          headers: { 'content-type': type },
          body: clip,
          signal: AbortSignal.timeout(25000),
        });
        if (cancelled || finished) return;
        if (res.status !== 200) return fail('failed');
        const text = String(((await res.json()) as { text?: string }).text ?? '').trim();
        if (cancelled || finished) return;
        if (!text) return fail('nospeech');
        finished = true;
        on.onDone(text,clip);
      } catch {
        fail('failed');
      }
    };

    // Loudness drives the wave and decides when she has stopped speaking.
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    audio = ctx;
    void ctx.resume().catch(() => undefined);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const buf = new Uint8Array(analyser.fftSize);
    const started = performance.now();
    let lastLoud = started;
    let floor = 0.01;
    const tick = () => {
      if (cancelled || finished || recorder.state === 'inactive') return;
      analyser.getByteTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += ((v - 128) / 128) ** 2;
      const rms = Math.sqrt(sum / buf.length);
      const now = performance.now();
      // The room's own noise sets the bar she has to clear.
      if (!spoke && now - started < 400) floor = Math.max(floor, rms * 1.5);
      if (rms > Math.max(0.02, floor * 1.8)) {
        spoke = true;
        lastLoud = now;
      }
      on.onLevel?.(Math.min(1, rms * 6));
      if (spoke && now - lastLoud > SILENCE_MS) return finish();
      if (!spoke && now - started > 8000) return finish();
      if (now - started > 45000) return finish();
    };
    recorder.start(250);
    // A timer, not animation frames: frames stop when the tab is not in front.
    timer = window.setInterval(tick, 50);
  })();

  return {
    stop: finish,
    cancel() {
      cancelled = true;
      try {
        if (rec && rec.state !== 'inactive') rec.stop();
      } catch {
        /* already stopped */
      }
      release();
    },
  };
}

// ---- reading aloud ----

const synth = (): SpeechSynthesis | null =>
  typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;

// Voices load late in Chrome; asking early makes them ready by the first reply.
try {
  synth()?.getVoices();
  synth()?.addEventListener?.('voiceschanged', () => synth()?.getVoices());
} catch {
  /* no speech synthesis */
}

function voiceFor(lang: Lang): SpeechSynthesisVoice | null {
  const voices = synth()?.getVoices() ?? [];
  const norm = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace('_', '-');
  return (
    voices.find((v) => norm(v) === BCP[lang].toLowerCase()) ??
    voices.find((v) => norm(v).startsWith(lang)) ??
    null
  );
}

type SpeakOn = { onStart?(): void; onEnd?(): void };

/** The device's own voice. Stays silent, and returns false, when it has no voice for the language. */
function speakLocal(text: string, lang: Lang, on?: SpeakOn): boolean {
  const s = synth();
  if (!s) return false;
  const voice = voiceFor(lang);

  try {
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if(voice)u.voice = voice;
    u.lang = voice?.lang??BCP[lang];
    u.rate = 0.95;
    u.onstart = () => on?.onStart?.();
    u.onend = () => on?.onEnd?.();
    u.onerror = () => on?.onEnd?.();
    s.speak(u);
    return true;
  } catch {
    return false;
  }
}

// One audio element for every reply. Phones only let a page play sound from an element that was
// started inside a tap, so it is started once, silently, on her first touch and reused after that.
const SILENCE =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
let voiceEl: HTMLAudioElement | null = null;
let unlocked = false;
let cueCtx: AudioContext | null = null;

function voiceElement(): HTMLAudioElement {
  if (!voiceEl) {
    voiceEl = new Audio();
    voiceEl.preload = 'auto';
    voiceEl.setAttribute('playsinline', '');
  }
  return voiceEl;
}

/** Call inside a tap or key press: makes later replies allowed to play, on phones too. */
export function unlockAudio(): void {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx && !cueCtx) cueCtx = new Ctx();
    void cueCtx?.resume().catch(() => undefined);
  } catch {
    /* no web audio */
  }
  if (unlocked || player) return;
  try {
    const el = voiceElement();
    el.src = SILENCE;
    el.muted = false;
    const p = el.play();
    void p
      ?.then(() => {
        if(!player && el.src===SILENCE)el.pause();
        el.muted = false;
        unlocked = true;
      })
      .catch(() => {
        el.muted = false;
      });
  } catch {
    /* stays locked until the next tap */
  }
}

if (typeof window !== 'undefined') {
  for (const type of ['pointerdown', 'touchend', 'keydown'] as const) {
    window.addEventListener(type, unlockAudio, { capture: true, passive: true });
  }
}

/** A soft sound and, on phones, a short buzz, so she knows the mic opened or closed. */
export function cue(kind: 'start' | 'stop'): void {
  try {
    navigator.vibrate?.(kind === 'start' ? 12 : [8, 40, 8]);
  } catch {
    /* no vibration here */
  }
  try {
    const ctx = cueCtx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    // Up for "listening", down for "done".
    osc.frequency.setValueAtTime(kind === 'start' ? 520 : 660, now);
    osc.frequency.exponentialRampToValueAtTime(kind === 'start' ? 780 : 440, now + 0.11);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  } catch {
    /* silent is fine */
  }
}

let player: HTMLAudioElement | null = null;
let playerUrl: string | null = null;
let asking: AbortController | null = null;
let ticket = 0;

function stopPlayer(): void {
  asking?.abort();
  asking = null;
  if (player) {
    player.onended = null;
    player.onerror = null;
    player.pause();
    player = null;
  }
  if (playerUrl) {
    if(playerUrl.startsWith('blob:'))URL.revokeObjectURL(playerUrl);
    playerUrl = null;
  }
}

const clips = new Map<string, Blob>();

/** The controller's signal, aborted after `ms` too. AbortSignal.any is missing on older iPhones,
 *  where calling it threw and every reply silently fell back to the device voice. */
function withTimeout(ctrl: AbortController, ms: number): AbortSignal {
  const timer = setTimeout(() => ctrl.abort(), ms);
  ctrl.signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  return ctrl.signal;
}
export function clearClips() { clips.clear(); }

/** Reads `text` aloud: the server's voice first, the device's voice when the server has none. */
export function playback(){
  return player && !player.paused && Number.isFinite(player.duration) ? {duration:player.duration,progress:player.currentTime/player.duration} : null;
}
export async function speak(text: string, lang: Lang, on?: SpeakOn, voice?: 'male' | 'female', original?:Blob): Promise<void> {
  if (!text.trim()) return;
  hush();
  const mine = ++ticket;
  if (!original && text.length > 400) {
    const prefix = text.slice(0, 400);
    const boundary = prefix.lastIndexOf('\n') >= 180 ? prefix.lastIndexOf('\n') : prefix.lastIndexOf(' ');
    if (boundary > 0) {
      const rest = text.slice(boundary).trim();
      text = text.slice(0, boundary);
      const callbacks = on;
      on = {
        onStart: callbacks?.onStart,
        onEnd: () => {
          if (mine === ticket && rest) void speak(rest, lang, callbacks, voice);
          else if (mine === ticket) callbacks?.onEnd?.();
        },
      };
    }
  }
  const ctrl = new AbortController();
  asking = ctrl;
  const key = JSON.stringify([lang, text, voice]);
  let blob = original ?? clips.get(key);
  const bundled=!original && voice!=='male' && (lang==='hi'||lang==='en') && text===fill(PERSONAL[lang].intro,{name:PERSONAL[lang].female});
  if (!blob&&!bundled) try {
    const res = await fetch('/api/speak', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text, lang, voice }),
      signal: withTimeout(ctrl, 15000),
    });
    if (res.status === 200 && (res.headers.get('content-type') ?? '').startsWith('audio/')) blob = await res.blob();
  } catch {
    /* no server voice: the device's voice may still read it */
  }
  if (mine !== ticket) return; // she spoke or typed while the voice was loading
  asking = null;
  if (bundled || (blob && blob.size > 0)) {
    if (blob && !original && blob.size <= 1_500_000) {
      clips.set(key, blob);
      if (clips.size > 12) clips.delete(clips.keys().next().value!);
    }
    let failed=false;
    const fallback=()=>{
      if(mine!==ticket||failed)return;
      failed=true;
      stopPlayer();
      if(!speakLocal(text,lang,on))on?.onEnd?.();
    };
    try {
      playerUrl = bundled ? '/audio/hello-'+lang+'.mp3' : URL.createObjectURL(blob!);
      const audio = voiceElement();
      audio.muted = false;
      audio.src = playerUrl;
      player = audio;
      const done = () => {
        if (mine!==ticket || player !== audio) return;
        stopPlayer();
        on?.onEnd?.();
      };
      audio.onended = done;
      audio.onerror = fallback;
      await audio.play();
      if (player === audio) on?.onStart?.();
      return;
    } catch {
      fallback();
      return;
    }
  }
  if (mine === ticket && !speakLocal(text, lang, on)) on?.onEnd?.();
}

/** Stops reading at once. */
export function hush(): void {
  ticket++;
  stopPlayer();
  try {
    const s = synth();
    if (s && (s.speaking || s.pending)) s.cancel();
  } catch {
    /* nothing to stop */
  }
}

// ---- how loud she is, for the wave ----

export type Meter = { level(): number; close(): void };

/** Opens the microphone only to measure loudness (0 to 1). Null when it is refused or missing. */
export async function openMeter(): Promise<Meter | null> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctor();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const buf = new Uint8Array(analyser.fftSize);
    return {
      level() {
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) {
          const v = (buf[i] - 128) / 128;
          sum += v * v;
        }
        return Math.min(1, Math.sqrt(sum / buf.length) * 4);
      },
      close() {
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close().catch(() => undefined);
      },
    };
  } catch {
    return null;
  }
}
