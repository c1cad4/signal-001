(function(root){
'use strict';
const TOKENS=Object.freeze({
 robotcyb:{mint:'8WZiguAp8NyFnwm8Z97k6sCbSRCWaW1YYXKeCTpupump'},
 cicadafarm:{mint:'9QLCEL7Xo9VTwgBeAYU1PWX7JJ8joKxQCYw3msjUpump'}
});
const ids=Object.keys(TOKENS),endpoint='https://api.dexscreener.com/tokens/v1/solana/'+ids.map(id=>TOKENS[id].mint).join(',');
const geckoEndpoint='https://api.geckoterminal.com/api/v2/simple/networks/solana/token_price/'+ids.map(id=>TOKENS[id].mint).join(',');
const llamaEndpoint='https://coins.llama.fi/prices/current/'+ids.map(id=>'solana:'+TOKENS[id].mint).join(',');
const interval=60000,maxAge=1800000;
const positive=v=>(typeof v==='number'||typeof v==='string'&&v.trim()!=='')&&Number.isFinite(Number(v))&&Number(v)>0?Number(v):null;
function parsePairs(payload,now){
 if(!Array.isArray(payload))throw Error('Invalid market response');
 const result={};
 for(const id of ids){
  const mint=TOKENS[id].mint;
  const valid=payload.filter(p=>p?.chainId==='solana'&&p.baseToken?.address===mint&&positive(p.priceUsd)!==null&&positive(p.liquidity?.usd)!==null);
  valid.sort((a,b)=>Number(b.liquidity.usd)-Number(a.liquidity.usd));
  if(valid.length)result[id]={price:Number(valid[0].priceUsd),at:now,source:"DEX Screener"};
 }
 return result;
}
function parseGecko(payload,now){
 const prices=payload?.data?.attributes?.token_prices;
 if(!prices||typeof prices!=='object'||Array.isArray(prices))throw Error('Invalid GeckoTerminal response');
 const result={};
 for(const id of ids){const price=positive(prices[TOKENS[id].mint]);if(price!==null)result[id]={price,at:now,source:'GeckoTerminal'}}
 return result;
}
// Reference quote by exact mint; never pretend this is a specific trading pool.
function parseLlama(payload,now){
 const coins=payload?.coins;
 if(!coins||typeof coins!=='object'||Array.isArray(coins))throw Error('Invalid DefiLlama response');
 const result={};
 for(const id of ids){
  const q=coins['solana:'+TOKENS[id].mint],at=q?.timestamp*1000;
  if(!Number.isSafeInteger(at)||at>now||now-at>maxAge||positive(q?.price)===null||
    typeof q?.confidence!=='number'||q.confidence<0.7||q.confidence>1)continue;
  result[id]={price:Number(q.price),at,source:'DefiLlama'};
 }
 return result;
}
function usable(q,now){
 return !!q&&['DEX Screener','GeckoTerminal','DefiLlama'].includes(q.source)&&typeof q.price==='number'&&positive(q.price)!==null&&Number.isSafeInteger(q.at)&&q.at<=now&&now-q.at<=maxAge;
}
const dict={
 ru:{waiting:'Запрашиваем цену…',fresh:'Получено',reference:'Справочная цена',archive:'Последняя известная цена',missing:'Цена недоступна',note:'Автообновление раз в минуту при открытом хабе. DEX/Gecko: время получения; DefiLlama: время справочной цены, не последней сделки.',limited:'Источник временно недоступен. Повторим позже.'},
 en:{waiting:'Fetching price…',fresh:'Received',reference:'Reference price',archive:'Last known price',missing:'Price unavailable',note:'Refreshes every minute while open. DEX/Gecko: retrieval time. DefiLlama: reference source time, not last trade.',limited:'Source temporarily unavailable. Retrying later.'},
 zh:{waiting:'正在查询价格…',fresh:'获取于',reference:'参考价格',archive:'最后已知价格',missing:'暂无价格',note:'页面打开时每分钟刷新。DEX/Gecko 显示获取时间，DefiLlama 显示参考价格时间，而非最后成交时间。',limited:'数据源暂不可用，稍后重试。'}
};
if(typeof module==='object'&&module.exports){module.exports={TOKENS,endpoint,geckoEndpoint,llamaEndpoint,parsePairs,parseGecko,parseLlama,usable};return}
const doc=root.document;
if(!doc?.getElementById('market'))return;
const button=doc.getElementById('quote-refresh'),info=doc.getElementById('quote-info');
const key='cyb_hub_quotes_v1';
let quotes={},latest={},busy=false,failed=false,retryAt=0,lastAttempt=0;const cooldown={dex:0,gecko:0,llama:0};
try{const prior=JSON.parse(root.localStorage.getItem(key)||'{}');for(const id of ids)if(usable(prior?.[id],Date.now()))quotes[id]=prior[id]}catch{}
function render(){
 const lang=doc.documentElement.lang,w=dict[lang]||dict.en,now=Date.now();
 for(const id of ids){
  const card=doc.querySelector('[data-token="'+id+'"]'),q=quotes[id],ok=usable(q,now),fresh=ok&&latest[id]===q.at&&now-q.at<=interval*2;
  card.querySelector('[data-price]').textContent=ok?new Intl.NumberFormat(lang,{style:'currency',currency:'USD',maximumSignificantDigits:7}).format(q.price):'—';
  card.querySelector('[data-quote-status]').textContent=ok?(fresh?(q.source==='DefiLlama'?w.reference:w.fresh):w.archive)+' · '+new Date(q.at).toLocaleTimeString(lang,{hour:'2-digit',minute:'2-digit'})+' · '+q.source:busy?w.waiting:w.missing;
 }
 button.disabled=busy||now<retryAt;info.textContent=w.note+(failed?' '+w.limited:'');
}
async function source(name,url,parse){
 const now=Date.now();if(now<cooldown[name])return {};
 try{
  const response=await root.fetch(url,{signal:AbortSignal.timeout(8500),cache:'no-store',credentials:'omit'});
  if(!response.ok){
   if(response.status===429){const h=response.headers.get('Retry-After'),sec=Number(h);cooldown[name]=Date.now()+Math.max(interval,h&&Number.isFinite(sec)?sec*1000:Date.parse(h)-Date.now()||0)}
   throw Error('Market unavailable');
  }
  return parse(await response.json(),Date.now());
 }catch{cooldown[name]=Math.max(cooldown[name],Date.now()+interval);return {}}
}
async function refresh(){
 const now=Date.now();
 if(busy||now<retryAt||doc.hidden)return;
 busy=true;lastAttempt=now;render();
 try{
  const found=await source('dex',endpoint,parsePairs);
  if(ids.some(id=>!found[id])){
   const alternate=await source('gecko',geckoEndpoint,parseGecko);
   for(const id of ids)if(!found[id]&&alternate[id])found[id]=alternate[id];
  }
  if(ids.some(id=>!found[id])){
   const alternate=await source('llama',llamaEndpoint,parseLlama);
   for(const id of ids)if(!found[id]&&alternate[id])found[id]=alternate[id];
  }
  latest={};for(const id of ids)if(found[id]){quotes[id]=found[id];latest[id]=found[id].at}
  failed=Object.keys(found).length!==ids.length;
  if(failed)retryAt=Date.now()+interval;
  try{root.localStorage.setItem(key,JSON.stringify(quotes))}catch{}
 }finally{busy=false;render()}
}
button.addEventListener('click',refresh);
root.addEventListener('hub-language',render);
doc.addEventListener('visibilitychange',()=>{render();if(!doc.hidden&&Date.now()-lastAttempt>=interval)refresh()});
root.setInterval(()=>{render();if(!doc.hidden&&Date.now()-lastAttempt>=interval)refresh()},15000);
render();refresh();
})(typeof window==='undefined'?globalThis:window);
