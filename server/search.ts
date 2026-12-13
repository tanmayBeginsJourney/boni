import type { CardOf } from '../shared/types.js';

export async function searchLinks(card: CardOf<'links'>, timeout:number): Promise<void> {
  const key = process.env.BRAVE_SEARCH_API_KEY?.trim();
  if (!key || timeout<250 || card.query.length>180 || /@|\d{7}/.test(card.query)) return;
  try {
    const url = new URL('https://api.search.brave.com/res/v1/web/search');
    url.search = new URLSearchParams({q:card.query,count:'5',country:'IN',safesearch:'strict'}).toString();
    const response = await fetch(url,{headers:{Accept:'application/json','X-Subscription-Token':key},signal:AbortSignal.timeout(Math.min(timeout,2200))});
    if (!response.ok) return;
    const data = await response.json() as {web?:{results?:{title:string;url:string}[]}};
    const results = (data.web?.results ?? []).flatMap(r=>{
      try {
        const link=new URL(r.url);
        if (link.protocol!=='https:' || link.username || link.password || !r.title) return [];
        return [{title:r.title.replace(/<[^>]*>/g,'').slice(0,140),url:link.href}];
      } catch { return []; }
    }).slice(0,3);
    if (results.length) card.results=results;
  } catch {}
}
