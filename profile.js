/* RobotCYB profile v1.8 — same-origin local save and voluntary Telegram backup. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CybProfile=api})(typeof globalThis==='object'?globalThis:this,()=>{
'use strict';
const SAVE='cyb16', SEED='cyb14seed', PREVIOUS='cyb16_restore_previous', MANIFEST='signal001_backup_v1', MAX=300000, CHUNK=3000;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const ids=(v,max)=>Array.isArray(v)?[...new Set(v.filter(x=>int(x,0,max-1)))]:[];
const validId=x=>typeof x==='string'&&(/^(q[0-9]-[0-3]|m(?:[0-9]|[1-7][0-9]))$/).test(x);
function validSave(v){
 if(!object(v)||!int(v.level,0,9)||!Number.isFinite(v.pos)||v.pos<0||v.pos>200000||!Array.isArray(v.history)||v.history.length>120||!object(v.mainState))return false;
 if(!v.history.every(h=>object(h)&&validId(h.id)&&int(h.level,0,9)&&(!('choice'in h)||int(h.choice,0,3))&&(!h.outcome||object(h.outcome))))return false;
 if(new Set(v.history.map(h=>h.id)).size!==v.history.length)return false;
 if(!Object.entries(v.mainState).every(([k,s])=>/^q[0-9]-[0-3]$/.test(k)&&object(s)&&(!('choice'in s)||int(s.choice,0,1))))return false;
 for(const [k,max] of [['found',80],['opened',10],['collected',1000],['recovered',1000],['neutralized',1000]])if(v[k]!==undefined&&(!Array.isArray(v[k])||v[k].some(x=>!int(x,0,max-1))))return false;
 for(const k of ['seen','visited'])if(v[k]!==undefined&&(!Array.isArray(v[k])||v[k].length>300||v[k].some(x=>typeof x!=='string'||x.length>100)))return false;
 return (!v.drops||object(v.drops))&&(!v.reflections||object(v.reflections))&&(!v.difficulty||['easy','normal','expert'].includes(v.difficulty))&&(!('checkpoint'in v)||Number.isFinite(v.checkpoint))&&(!('altitude'in v)||Number.isFinite(v.altitude));
}
function read(storage){try{const raw=storage.getItem(SAVE);if(!raw||raw.length>MAX)return null;const v=JSON.parse(raw);return validSave(v)?v:null}catch{return null}}
function summary(v){
 const h=Array.isArray(v?.history)?v.history:[];
 const main=Object.entries(v?.mainState||{}).filter(([k,s])=>/^q[0-9]-[0-3]$/.test(k)&&s?.done===true).length;
 const particles=ids(v?.found,80).length, messages=ids(v?.opened,10).length, cores=ids(v?.collected??v?.recovered,1000).length, echoes=new Set(h.filter(x=>/^m\d+$/.test(x.id)).map(x=>x.id)).size;
 const has=!!v&&(!!v.completed||v.level>0||main>0||particles>0||cores>0||echoes>0||(v.visited||[]).some(x=>x==='intro0'));
 const earned=[particles>=1,main>=1,cores>=1,echoes>=1,messages>=1,particles===80,main===40,messages===10&&v?.completed===true];
 return {has,episode:Math.min(10,(v?.level||0)+1),main,particles,messages,cores,echoes,complete:v?.completed===true,earned};
}
function pack(storage){
 const v=read(storage),seed=Number(storage.getItem(SEED));
 if(!v||!summary(v).has||!int(seed,1,1000000000))throw Error('no-save');
 // Reflection text is deliberately never sent to Telegram. Only gameplay state.
 const {reflections,...state}=v;
 const raw=JSON.stringify({version:1,seed,state});
 if(raw.length>MAX)throw Error('too-large');return raw;
}
function unpack(raw){
 if(typeof raw!=='string'||raw.length>MAX)throw Error('invalid');
 const b=JSON.parse(raw);if(!object(b)||b.version!==1||!int(b.seed,1,1000000000)||!validSave(b.state)||Object.hasOwn(b.state,'reflections'))throw Error('invalid');
 return b;
}
function restore(storage,b){
 const previous={raw:storage.getItem(SAVE),seed:storage.getItem(SEED)};
 storage.setItem(PREVIOUS,JSON.stringify(previous)); // fail before altering progress if storage full
 const local=read(storage),same=Number(previous.seed)===b.seed;
 try{storage.setItem(SEED,String(b.seed));storage.setItem(SAVE,JSON.stringify({...b.state,reflections:same?(local?.reflections||{}):{}}))}
 catch(e){try{previous.seed===null?storage.removeItem(SEED):storage.setItem(SEED,previous.seed);previous.raw===null?storage.removeItem(SAVE):storage.setItem(SAVE,previous.raw)}catch{}throw e}
}
function undo(storage){
 const prev=JSON.parse(storage.getItem(PREVIOUS)||'null');if(!object(prev))throw Error('no-save');
 const current={raw:storage.getItem(SAVE),seed:storage.getItem(SEED)};
 const write=b=>{b.seed===null?storage.removeItem(SEED):storage.setItem(SEED,b.seed);b.raw===null?storage.removeItem(SAVE):storage.setItem(SAVE,b.raw)};
 try{write(prev);storage.setItem(PREVIOUS,JSON.stringify(current))}catch(e){try{write(current)}catch{}throw e}
}
const checksum=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16)};
const key=(m,i)=>'s001_'+m.g+'_'+i;
function validateManifest(m){return object(m)&&m.v===1&&typeof m.g==='string'&&/^[a-z0-9]{8,40}$/.test(m.g)&&int(m.n,1,100)&&int(m.len,1,MAX)&&typeof m.hash==='string'&&/^[a-f0-9]{1,8}$/.test(m.hash)&&Number.isFinite(m.time)}
function rpc(c,method,...args){return new Promise((resolve,reject)=>{let timer=setTimeout(()=>reject(Error('timeout')),15000);try{c[method](...args,(err,val)=>{clearTimeout(timer);if(err)reject(Error('cloud'));else resolve(val)})}catch(e){clearTimeout(timer);reject(e)}})}
async function manifest(c){const raw=await rpc(c,'getItem',MANIFEST);if(!raw)return null;let m=JSON.parse(raw);if(!validateManifest(m))throw Error('invalid');return m}
async function remove(c,m){if(m)try{await rpc(c,'removeItems',Array.from({length:m.n},(_,i)=>key(m,i)))}catch{}}
async function backup(c,raw,expected=null){
 unpack(raw);const old=await manifest(c);if((old?.g||null)!==(expected?.g||null))throw Error('changed');
 const chunks=[];for(let i=0;i<raw.length;i+=CHUNK){let end=Math.min(raw.length,i+CHUNK);if(end<raw.length&&/[\uD800-\uDBFF]/.test(raw[end-1]))end--;chunks.push(raw.slice(i,end));i=end-CHUNK}
 const m={v:1,g:Date.now().toString(36)+Math.random().toString(36).slice(2,12),n:chunks.length,len:raw.length,hash:checksum(raw),time:Date.now()};
 if(!validateManifest(m))throw Error('too-large');
 let publishing=false;
 try{for(let i=0;i<chunks.length;i+=4){const results=await Promise.all(chunks.slice(i,i+4).map((part,j)=>rpc(c,'setItem',key(m,i+j),part)));if(results.some(x=>x!==true))throw Error('cloud')}
 const check=await manifest(c);if((check?.g||null)!==(old?.g||null))throw Error('changed');
 publishing=true;if(await rpc(c,'setItem',MANIFEST,JSON.stringify(m))!==true)throw Error('cloud');
 }catch(e){/* Never remove chunks on uncertain manifest write; a late success could point to them. */if(!publishing)await remove(c,m);throw e}
 await remove(c,old);return m;
}
async function download(c){
 const m=await manifest(c);if(!m)throw Error('no-cloud');
 const keys=Array.from({length:m.n},(_,i)=>key(m,i)),parts=await rpc(c,'getItems',keys);
 if(!object(parts)||keys.some(k=>typeof parts[k]!=='string'||!parts[k]))throw Error('invalid');
 const raw=keys.map(k=>parts[k]).join('');if(raw.length!==m.len||checksum(raw)!==m.hash)throw Error('invalid');
 return {m,b:unpack(raw)};
}
return {SAVE,SEED,PREVIOUS,MANIFEST,read,validSave,summary,pack,unpack,restore,undo,manifest,backup,download};
});
