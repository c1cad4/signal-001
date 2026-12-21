const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');const mod={exports:{}};vm.runInNewContext(fs.readFileSync(require.resolve('../hub-quotes.js'),'utf8'),{module:mod});
const {TOKENS,endpoint,parsePairs,parseGecko,usable}=mod.exports;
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
const hub=fs.readFileSync(require.resolve('../hub.html'),'utf8'),universe=fs.readFileSync(require.resolve('../universe-ui.js'),'utf8');
for(const content of [hub,universe]){
 assert.doesNotMatch(content,/t\.me\/robotcyb_bot\/(?:terminal|eye)(?=["'])/);
 assert.match(content,/t\.me\/robotcyb_bob_bot/);
}
assert.ok(hub.includes(a)&&hub.includes(b));
assert.ok(hub.includes('id="quote-refresh"')&&hub.includes('hub-quotes.js')&&hub.includes('id="signal-action"'));
console.log('PASS: exact token mints, independent quotes, liquidity ranking, stale/future rejection, navigation and BOB');
