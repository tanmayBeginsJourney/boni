import { afterEach, expect, it, vi } from 'vitest';
import { EMPTY_STATE, type TurnRequest } from '../shared/types.js';
import { posterImage } from '../server/image.js';
import { runTurn, stateBlock } from '../server/agent.js';

const req: TurnRequest = { lang: 'en', via: 'voice', state: EMPTY_STATE, history: [], text: 'Save the measurements for Rita',
  today: '2026-12-13', now: '12:00', photo: { mime: 'image/jpeg', data: 'YWFhYWFhYWFhYWFh' } };

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it('uses Nano Banana 3 with a server-built creative prompt and no customer records', async () => {
  vi.stubEnv('OPENROUTER_API_KEY', 'test');
  vi.stubEnv('SAATHI_IMAGE_MODEL', '');
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ choices: [
    { message: { images: [{ image_url: { url: 'data:image/png;base64,YWFh' } }] } },
  ] }));
  vi.stubGlobal('fetch', fetch);
  expect(await posterImage({ item: 'Ladoo', style: 'festive' })).toEqual({ mime: 'image/png', data: 'YWFh' });
  const body = JSON.parse(String(fetch.mock.calls[0][1].body));
  expect(body.model).toBe('google/gemini-nano-banana-3');
  expect(body.messages[0].content[0].text).toContain('festive');
  expect(body.messages[0].content[0].text).toContain('Ladoo');
});

it('sends actual image blocks through the SDK and validates the model extraction through the tool', async () => {
  vi.stubEnv('ANTHROPIC_API_KEY', 'test');
  const sent: any[] = [];
  vi.stubGlobal('fetch', async (url: string | Request, init: RequestInit) => {
    sent.push(JSON.parse(String(init?.body ?? await (url as Request).text())));
    const first = sent.length === 1;
    return Response.json({ id:'msg_test', type:'message', model:'test', role:'assistant',
      usage:{ input_tokens: 40, output_tokens: 10 }, stop_reason:first ? 'tool_use' : 'end_turn',
      content:first ? [{ type:'tool_use', id:'call1', name:'customer_details',
        input:{ customer:'Rita', fields:[{ label:'Waist', value:'36 in' }] } }] : [{ type:'text', text:'Saved.' }] });
  });
  const out = await runTurn(req, () => {});
  expect(sent[0].messages.at(-1).content[1]).toMatchObject({type:'image', source:{data:req.photo?.data}});
  expect(out.state.customers?.[0].fields[0].value).toBe('36 in');
  expect(JSON.parse(stateBlock(out.state, req)).customers_with_saved_details).toEqual([{ name: 'Rita', saved: ['Waist'] }]);
  expect(stateBlock(out.state, req)).not.toContain('36 in');
});

it('does not post a payment from a photo if vision is unavailable', async () => {
  const out = await runTurn({ ...req, text:'Rita paid 200' }, () => {}, {forceDemo:true});
  expect(out.say).toContain('photo');
  expect(out.wrote).toBe(false);
});

it('retries text-only image generation on provider connection failure',async()=>{
  vi.stubEnv('OPENROUTER_API_KEY','test');
  vi.stubEnv('GEMINI_API_KEY','test');
  const fetch=vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(Response.json({
    candidates:[{content:{parts:[{inlineData:{mimeType:'image/png',data:'YWFh'}}]}}]
  }));
  vi.stubGlobal('fetch',fetch);
  expect(await posterImage({item:'Cake'})).toMatchObject({mime:'image/png'});
  expect(fetch).toHaveBeenCalledTimes(2);
});

it('returns safe live search links and leaves direct search available on failure',async()=>{
  const {searchLinks}=await import('../server/search.js');
  vi.stubEnv('BRAVE_SEARCH_API_KEY','test');
  const fetch=vi.fn().mockResolvedValueOnce(Response.json({web:{results:[
    {title:'Designs',url:'https://example.com/designs'},{title:'Invalid',url:'javascript:foo'}
  ]}})).mockRejectedValueOnce(Error());
  vi.stubGlobal('fetch',fetch);
  const card={kind:'links' as const,query:'Mehndi',youtube:'https://youtube.com',images:'https://google.com'};
  const found={...card};
  await searchLinks(found,1500);
  expect(found).toMatchObject({results:[{title:'Designs',url:'https://example.com/designs'}]});
  await searchLinks(card,1500);
  expect(card).not.toHaveProperty('results');
  await searchLinks({...card,query:'owner@example.org'},1500);
  expect(fetch).toHaveBeenCalledTimes(2);
});

it('suppresses a repeated tool payment within a single provider turn',async()=>{
  vi.stubEnv('ANTHROPIC_API_KEY','test');
  let calls=0;
  vi.stubGlobal('fetch',async()=>{
    calls++;
    return Response.json({id:'m1',type:'message',model:'test',role:'assistant',usage:{input_tokens:40,output_tokens:10},
      stop_reason:calls===1?'tool_use':'end_turn',
      content:calls===1?[{customer:'Rita',amount:100},{amount:100,customer:'Rita'}].map((input,i)=>({type:'tool_use',id:'id'+i,name:'record_payment',input})):[{type:'text',text:'Received ₹100.'}]});
  });
  vi.resetModules();
  const {runTurn}=await import('../server/agent.js');
  const result=await runTurn({...req,text:'Rita paid 100',photo:undefined,state:{...EMPTY_STATE,nextOrderId:2,orders:[
    {id:1,customer:'Rita',item:'Cake',total:400,paid:0,due:req.today,status:'open',qty:1}
  ]}},()=>{});
  expect(calls).toBe(2);
  expect(result.state.ledger).toHaveLength(1);
  expect(result.state.orders[0].paid).toBe(100);
});

it('discards an ungrounded claim of a completed write',async()=>{
  vi.stubEnv('ANTHROPIC_API_KEY','test');
  vi.stubGlobal('fetch',async()=>Response.json({id:'m1',type:'message',model:'test',role:'assistant',usage:{input_tokens:40,output_tokens:10},
    stop_reason:'end_turn',content:[{type:'text',text:'I recorded your payment.'}]}));
  vi.resetModules();
  const {runTurn}=await import('../server/agent.js');
  const result=await runTurn({...req,text:'Rita paid 100',photo:undefined},()=>{});
  expect(result.wrote).toBe(false);
  expect(result.say).not.toContain('recorded');
  expect(result.guardReplaced).toBe(true);
});

it('asks for a fresh picture each time: the same item twice sends two different prompts', async () => {
  vi.stubEnv('OPENROUTER_API_KEY', 'test');
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ choices: [
    { message: { images: [{ image_url: { url: 'data:image/png;base64,YWFh' } }] } },
  ] }));
  vi.stubGlobal('fetch', fetch);
  await posterImage({ item: 'aam ka achar' });
  await posterImage({ item: 'aam ka achar' });
  const text = (i: number) => JSON.parse(String(fetch.mock.calls[i][1].body)).messages[0].content[0].text;
  expect(text(0)).toContain('aam ka achar');
  expect(text(0)).not.toBe(text(1));
});

it('logs a failed image call clearly and returns null', async () => {
  vi.stubEnv('OPENROUTER_API_KEY', '');
  vi.stubEnv('GEMINI_API_KEY', 'test');
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{"error":{"message":"quota"}}', { status: 429 })));
  expect(await posterImage({ item: 'aam ka achar' })).toBeNull();
  expect(error.mock.calls.flat().join(' ')).toMatch(/poster image FAILED via gemini.*429/);
  error.mockRestore();
});
