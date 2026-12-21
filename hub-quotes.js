(function(root){
'use strict';
const TOKENS=Object.freeze({
 robotcyb:{mint:'8WZiguAp8NyFnwm8Z97k6sCbSRCWaW1YYXKeCTpupump'},
 cicadafarm:{mint:'9QLCEL7Xo9VTwgBeAYU1PWX7JJ8joKxQCYw3msjUpump'}
});
const ids=Object.keys(TOKENS),endpoint='https://api.dexscreener.com/tokens/v1/solana/'+ids.map(id=>TOKENS[id].mint).join(',');
const interval=60000,maxAge=1800000;
const positive=v=>(typeof v==='number'||typeof v==='string'&&v.trim()!=='')&&Number.isFinite(Number(v))&&Number(v)>0?Number(v):null;
function parsePairs(payload,now){
 if(!Array.isArray(payload))throw Error('Invalid market response');
 const result={};
 for(const id of ids){
  const mint=TOKENS[id].mint;
  const valid=payload.filter(p=>p?.chainId==='solana'&&p.baseToken?.address===mint&&positive(p.priceUsd)!==null&&positive(p.liquidity?.usd)!==null);
  valid.sort((a,b)=>Number(b.liquidity.usd)-Number(a.liquidity.usd));
  if(valid.length)result[id]={price:Number(valid[0].priceUsd),at:now};
 }
 return result;
}
function usable(q,now){
 return !!q&&typeof q.price==='number'&&positive(q.price)!==null&&Number.isSafeInteger(q.at)&&q.at<=now&&now-q.at<=maxAge;
}
const dict={
 ru:{waiting:'Запрашиваем цену…',fresh:'Получено',archive:'Последняя известная цена',missing:'Цена недоступна',note:'Автообновление раз в минуту при открытом хабе. Время получения данных, не последней сделки.',limited:'Источник временно недоступен. Повторим позже.'},
 en:{waiting:'Fetching price…',fresh:'Received',archive:'Last known price',missing:'Price unavailable',note:'Refreshes every minute while open. Time received, not last trade.',limited:'Source temporarily unavailable. Retrying later.'},
 zh:{waiting:'正在查询价格…',fresh:'获取于',archive:'最后已知价格',missing:'暂无价格',note:'页面打开时每分钟刷新。显示获取时间，并非最后成交时间。',limited:'数据源暂不可用，稍后重试。'}
};
if(typeof module==='object'&&module.exports){module.exports={TOKENS,endpoint,parsePairs,usable};return}
const doc=root.document;
if(!doc?.getElementById('market'))return;
const button=doc.getElementById('quote-refresh'),info=doc.getElementById('quote-info');
const key='cyb_hub_quotes_v1';
let quotes={},latest={},busy=false,failed=false,retryAt=0,lastAttempt=0;
try{const prior=JSON.parse(root.localStorage.getItem(key)||'{}');for(const id of ids)if(usable(prior?.[id],Date.now()))quotes[id]=prior[id]}catch{}
function render(){
 const lang=doc.documentElement.lang,w=dict[lang]||dict.en,now=Date.now();
 for(const id of ids){
  const card=doc.querySelector('[data-token="'+id+'"]'),q=quotes[id],ok=usable(q,now),fresh=ok&&latest[id]===q.at&&now-q.at<=interval*2;
  card.querySelector('[data-price]').textContent=ok?new Intl.NumberFormat(lang,{style:'currency',currency:'USD',maximumSignificantDigits:7}).format(q.price):'—';
  card.querySelector('[data-quote-status]').textContent=ok?(fresh?w.fresh:w.archive)+' · '+new Date(q.at).toLocaleTimeString(lang,{hour:'2-digit',minute:'2-digit'}):busy?w.waiting:w.missing;
 }
 button.disabled=busy||now<retryAt;info.textContent=w.note+(failed?' '+w.limited:'');
}
async function refresh(){
 const now=Date.now();
 if(busy||now<retryAt||doc.hidden)return;
 busy=true;lastAttempt=now;render();
 try{
  const response=await root.fetch(endpoint,{signal:AbortSignal.timeout(8500),cache:'no-store',credentials:'omit'});
  if(!response.ok){
   if(response.status===429){const h=response.headers.get('Retry-After'),sec=Number(h);retryAt=Date.now()+Math.max(interval,h&&Number.isFinite(sec)?sec*1000:Date.parse(h)-Date.now()||0)}
   throw Error('Market unavailable');
  }
  const found=parsePairs(await response.json(),Date.now());
  latest={};for(const id of ids)if(found[id]){quotes[id]=found[id];latest[id]=found[id].at}
  failed=Object.keys(found).length!==ids.length;
  try{root.localStorage.setItem(key,JSON.stringify(quotes))}catch{}
 }catch{latest={};failed=true;retryAt=Math.max(retryAt,Date.now()+interval)}
 finally{busy=false;render()}
}
button.addEventListener('click',refresh);
root.addEventListener('hub-language',render);
doc.addEventListener('visibilitychange',()=>{render();if(!doc.hidden&&Date.now()-lastAttempt>=interval)refresh()});
root.setInterval(()=>{render();if(!doc.hidden&&Date.now()-lastAttempt>=interval)refresh()},15000);
render();refresh();
})(typeof window==='undefined'?globalThis:window);
