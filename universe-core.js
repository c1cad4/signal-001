/* Universe 2.0: local, deterministic mission and collection state. */
(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.CybUniverse=v})(globalThis,()=>{
'use strict';
const KEY='cyb_universe_v2';
const day=(now=new Date())=>now.toISOString().slice(0,10);
const unique=(v,n)=>[...new Set((Array.isArray(v)?v:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<n))];
const count=(v)=>({worlds:unique(v?.opened,10).length,main:Object.entries(v?.mainState||{}).filter(([id,o])=>/^q[0-9]-[0-3]$/.test(id)&&o?.done===true).length,particles:unique(v?.found,80).length,cores:unique(v?.collected??v?.recovered,40).length,echoes:new Set((v?.history||[]).filter(h=>/^m(?:[0-9]|[1-7][0-9])$/.test(h.id)).map(h=>h.id)).size});
const kinds=['SCANNER','HUNTER','PHANTOM','MIRROR','GUARDIAN','OVERMIND'];
function inventory(v){return kinds.map((kind,k)=>{let all=Array.from({length:40},(_,i)=>i).filter(i=>(i+Math.floor(i/4))%Math.min(6,2+Math.floor(i/4))===k),collected=unique(v?.collected??v?.recovered,40);return {kind,total:all.length,owned:all.filter(i=>collected.includes(i)).length}})}
function secrets(v){const c=count(v),h=v?.history||[];return [{id:'echo',unlocked:Array.from({length:10},(_,i)=>i).some(l=>new Set(h.filter(x=>x.level===l&&/^m\d+$/.test(x.id)).map(x=>x.id)).size===8)},{id:'core',unlocked:c.cores===40},{id:'archive',unlocked:c.main===40&&c.echoes===80},{id:'humanity',unlocked:!!v?.completed&&c.worlds===10}]}
function stage(v){let n=count(v).worlds;return n===10?4:n>=7?3:n>=4?2:n>=1?1:0}
function dailyPuzzle(date){const n=Number(date.replaceAll('-','')),type=n%3,a=2+n%7,b=2+n%5;switch(type){case 0:return {type,sequence:[a,a+b,a+2*b,a+3*b],answer:a+4*b};case 1:return {type,sequence:[a,a*2,a*4,a*8],answer:a*16};default:return {type,sequence:[a,b,a+b,a+2*b],answer:2*a+3*b}}}
// Last type is Fibonacci: a,b,a+b,a+2b,2a+3b.
function readState(storage){try{let v=JSON.parse(storage.getItem(KEY)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch{return {}}}
function writeState(storage,v){storage.setItem(KEY,JSON.stringify(v))}
function dailyState(storage,v,seed,now=new Date()){
 const date=day(now),counts=count(v),db=readState(storage),id=String(seed||'new');
 const old=db.daily,valid=old?.date===date&&old?.seed===id&&old.baseline&&['main','particles','cores','echoes'].every(k=>Number.isInteger(old.baseline[k])&&old.baseline[k]>=0);
 // A reset or different expedition never inherits progress from the old run.
 const baseline=valid&&['main','particles','cores','echoes'].every(k=>counts[k]>=old.baseline[k])?old.baseline:counts;
 const d={date,seed:id,baseline,solved:db.puzzleDate===date};
 const missions=[['main',1],['particles',2],['cores',1],['echoes',1]].map(([k,wanted])=>{const max={main:40,particles:80,cores:40,echoes:80}[k],target=Math.max(0,Math.min(wanted,max-baseline[k]));return {id:k,progress:Math.min(target,Math.max(0,counts[k]-baseline[k])),target,available:target>0}});
 db.daily={date,seed:id,baseline};writeState(storage,db);
 return {date,missions,puzzle:dailyPuzzle(date),solved:d.solved,tally:Array.isArray(db.solvedDays)?new Set(db.solvedDays.filter(x=>typeof x==='string')).size:0};
}
function submit(storage,date,value,now=new Date()){if(date!==day(now)||!/^-?\d+$/.test(String(value).trim())||Number(value)!==dailyPuzzle(date).answer)return false;const db=readState(storage);db.puzzleDate=date;db.solvedDays=[...new Set([...(Array.isArray(db.solvedDays)?db.solvedDays:[]),date])].slice(-366);writeState(storage,db);return true}
return {KEY,day,count,inventory,secrets,stage,dailyPuzzle,dailyState,submit};
});
