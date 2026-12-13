// Telling English from an Indian language typed in Latin letters. Used by the server and the browser.
// Marker words of Indian languages typed in Latin letters: Hindi, Marathi, Gujarati, Punjabi.
export const ROMAN_INDIC = new Set(
  (
    'ka ke ki ko hai hain ho ne se tak par mein bane bana lage laga ghante ghanta daam dam hisab hisaab mahine mahina batao bata karo kar kiya diye diya banao dikhao kya kaun kiska kitna kitne aaj kal parso mera meri mere nahi nahin haan ji aur ya bhi wala wali abhi baki baaki paise paisa rupaye likho likh lo dena dene gayi gaya chahiye thoda zyada kam badhao badha ghatao tel aam masala achaar mehndi silai hoon hun main naam kaam bolo boliye batayiye bataiye kaunsa kaunsi kab kahan sakta sakti karta karti banana banata banate aap aapka aapki aapke unka unki iska iski isko mujhe tum ye yeh woh wo tha thi gaye hua hui bas phir lekin agle hafte din ' +
    'mala majha majhi maza mazi cha chi che aahe ahe aala aali ala ali zala zali paryant kaku kaka tai dile dila kela keli ani udya parva sathi pahije kiti kay ' +
    'chhe mane mara mari maru nu ni aapya apya aaje kale ben bhai joiye joie ketla ketlu ane mate ' +
    'da di ditte ditta mainu menu chahida chahidi kinne kinna hun te vich layi'
  ).split(' '),
);
// Function words only: loan words like order, jar, advance and payment are used in every language here.
export const ENGLISH = new Set(
  'the is are was were my me who what how when by for wants want paid made took this that owes owe please make show and of to in on with her his she he they has have had gave give still much many from it you your a an at will i we does did not can'.split(' '),
);

function counts(text: string): { indic: number; english: number } {
  const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
  return { indic: words.filter((w) => ROMAN_INDIC.has(w)).length, english: words.filter((w) => ENGLISH.has(w)).length };
}

/** Hindi (or a sister language) typed in Latin letters: "mera ek customer add karo". */
export function looksHinglish(text: string): boolean {
  const c = counts(text);
  return c.indic >= 2 && c.indic > c.english;
}

/** A plainly English sentence, not Hinglish with a few English words in it. */
export function looksEnglish(text: string): boolean {
  const c = counts(text);
  return c.english >= 3 && c.english > c.indic * 2;
}
