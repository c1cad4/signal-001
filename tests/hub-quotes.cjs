const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');const mod={exports:{}};vm.runInNewContext(fs.readFileSync(require.resolve('../hub-quotes.js'),'utf8'),{module:mod});
const {TOKENS,endpoint,llamaEndpoint,parsePairs,parseGecko,parseLlama,usable}=mod.exports;
const now=Date.now();
const a=TOKENS.robotcyb.mint,b=TOKENS.cicadafarm.mint;
const pair=(mint,price,liquidity,chainId='solana')=>({chainId,baseToken:{address:mint},priceUsd:price,liquidity:{usd:liquidity}});
assert.ok(endpoint.includes(a+','+b));
assert.deepEqual(JSON.parse(JSON.stringify(parsePairs([pair(a,'0.000002',7),pair(a,'0.000003',100),pair(b,'0.0000123',80),pair(a,99,999,'ethereum'),pair(b,'0',999)],now))),{robotcyb:{price:0.000003,at:now,source:'DEX Screener'},cicadafarm:{price:0.0000123,at:now,source:'DEX Screener'}});
assert.deepEqual(JSON.parse(JSON.stringify(parsePairs([pair(a,'0.1',2),pair(b,null,8),{...pair('other',9,20),quoteToken:{address:b}}],now))),{robotcyb:{price:.1,at:now,source:'DEX Screener'}});
assert.equal(usable({price:1,at:now-1800001},now),false);
assert.equal(usable({price:1,at:now+1},now),false);
assert.equal(usable({price:0,at:now,source:'DEX Screener'},now),false);
assert.equal(usable({price:1,at:now,source:'DEX Screener'},now),true);
assert.throws(()=>parsePairs({},now));
assert.deepEqual(JSON.parse(JSON.stringify(parseGecko({data:{attributes:{token_prices:{[a]:'0.003',[b]:null,foreign:1}}}},now))),{robotcyb:{price:.003,at:now,source:'GeckoTerminal'}});
assert.throws(()=>parseGecko({},now));
const stamp=Math.floor(now/1000);
const ref=(price,timestamp=stamp,confidence=.9)=>({price,timestamp,confidence});
assert.ok(llamaEndpoint.includes('solana:'+a+',solana:'+b));
assert.deepEqual(JSON.parse(JSON.stringify(parseLlama({coins:{['solana:'+a]:ref(.00012),['solana:'+b]:ref(.0002,stamp-1801),['ethereum:'+a]:ref(1)}},now))),{robotcyb:{price:.00012,at:stamp*1000,source:'DefiLlama'}});
assert.deepEqual(JSON.parse(JSON.stringify(parseLlama({coins:{['solana:'+a]:ref(1,stamp+60),['solana:'+b]:ref(1,stamp,.4)}},now))),{});
assert.equal(usable({price:1,at:now,source:'unknown'},now),false);
assert.throws(()=>parseLlama({},now));
const hub=fs.readFileSync(require.resolve('../hub.html'),'utf8'),universe=fs.readFileSync(require.resolve('../universe-ui.js'),'utf8');
for(const content of [hub,universe]){
 assert.doesNotMatch(content,/t\.me\/robotcyb_bot\/(?:terminal|eye)(?=["'])/);
 assert.match(content,/t\.me\/robotcyb_bob_bot/);
}
assert.ok(hub.includes(a)&&hub.includes(b));
assert.ok(hub.includes('id="quote-refresh"')&&hub.includes('hub-quotes.js')&&hub.includes('id="signal-action"'));
console.log('PASS: exact token mints, independent quotes, liquidity ranking, stale/future rejection, navigation and BOB');

// Exercise the real front-end fetch, storage and render path, not only parsers.
(async()=>{
 let clock=now,phase=0,interval,click;
 class ClockDate extends Date {static now(){return clock}}
 const cards=Object.fromEntries(['robotcyb','cicadafarm'].map(id=>[id,{'[data-price]':{},'[data-quote-status]':{}}]));
 const button={addEventListener:(event,fn)=>{if(event==='click')click=fn}},info={},calls=[];
 const doc={documentElement:{lang:'en'},hidden:false,getElementById:id=>({market:{},'quote-refresh':button,'quote-info':info})[id],
   querySelector:s=>({querySelector:k=>cards[s.includes('robotcyb')?'robotcyb':'cicadafarm'][k]}),addEventListener(){}};
 let saved='{}';
 const root={document:doc,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},addEventListener(){},setInterval:fn=>interval=fn,
   fetch:async url=>{
    calls.push(url);
    if(url.includes('dexscreener')){
     if(phase)return {ok:false,status:429,headers:{get:()=> '120'}};
     return {ok:true,json:async()=>[pair(a,'0.00012',5)]};
    }
    if(url.includes('geckoterminal'))return {ok:true,json:async()=>({data:{attributes:{token_prices:phase?{[a]:'0.00013'}:{}}}})};
    return {ok:true,json:async()=>({coins:phase?{}:{['solana:'+b]:{price:.0002,timestamp:Math.floor(clock/1000),confidence:.9}}})};
   }};
 vm.runInNewContext(fs.readFileSync(require.resolve('../hub-quotes.js'),'utf8'),{window:root,Date:ClockDate,AbortSignal,Intl});
 const drain=()=>new Promise(resolve=>setImmediate(resolve));
 await drain();assert.equal(calls.length,3);assert.equal(JSON.parse(saved).cicadafarm.source,'DefiLlama');
 assert.match(cards.cicadafarm['[data-quote-status]'].textContent,/Reference price.*DefiLlama/);
 phase=1;clock+=61000;interval();await drain();
 assert.equal(JSON.parse(saved).robotcyb.price,.00013);assert.equal(JSON.parse(saved).cicadafarm.price,.0002);
 assert.match(cards.cicadafarm['[data-quote-status]'].textContent,/Last known price/);
 clock+=61000;interval();await drain();
 assert.equal(calls.filter(url=>url.includes('dexscreener')).length,2);
 assert.ok(click);assert.match(info.textContent,/temporarily unavailable/);
 console.log('PASS: full browser refresh path, fallback per mint, last known value, provider cooldown');
})().catch(error=>{console.error(error);process.exitCode=1});
