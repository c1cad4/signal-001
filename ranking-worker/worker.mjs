/** Independent verified daily signal service. No bot token, no webhook, no gameplay notes. */
const enc=new TextEncoder(),hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
const fromHex=s=>Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16));
const PROD_KEY='e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d';
const ORIGIN='https://c1cad4.github.io';
function unbase64(s){if(!/^[A-Za-z0-9_-]+={0,2}$/.test(s)||s.length>100)throw Error('signature');return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').replace(/=+$/,'').padEnd(Math.ceil(s.replace(/=+$/,'').length/4)*4,'=')),x=>x.charCodeAt(0))}
export async function verifyInitData(data,botId,now=Date.now(),publicKey=PROD_KEY){
 if(typeof data!=='string'||data.length>12000||!/^\d{5,16}$/.test(String(botId)))throw Error('auth');
 const p=new URLSearchParams(data),keys=[...p.keys()];if(keys.length!==new Set(keys).size||keys.some(k=>!/^\w+$/.test(k)))throw Error('auth');
 const stamp=p.get('auth_date');if(!/^\d{1,12}$/.test(stamp||''))throw Error('auth');const age=Math.floor(now/1000)-Number(stamp);if(age< -30||age>3600)throw Error('expired');
 const sig=unbase64(p.get('signature')||'');if(sig.length!==64)throw Error('auth');
 const lines=[...p.entries()].filter(([k])=>k!=='hash'&&k!=='signature').sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>k+'='+v);
 const key=await crypto.subtle.importKey('raw',fromHex(publicKey),{name:'Ed25519'},false,['verify']);
 if(!await crypto.subtle.verify('Ed25519',key,sig,enc.encode(botId+':WebAppData\n'+lines.join('\n'))))throw Error('auth');
 const user=JSON.parse(p.get('user')||'null');if(!Number.isSafeInteger(user?.id)||user.id<1)throw Error('auth');return user.id;
}
async function mac(secret,message){if(typeof secret!=='string'||secret.length<32)throw Error('config');const k=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(message)))}
export function utcDay(now=Date.now()){return new Date(now).toISOString().slice(0,10)}
export async function playerKey(secret,id){return hex(await mac(secret,'rank-id:'+id))}
export async function challenge(secret,player,day){const b=await mac(secret,'signal:'+player+':'+day),type=b[0]%3,a=3+b[1]%12,k=2+b[2]%7;return type===0?{type,sequence:[a,a+k,a+2*k,a+3*k],answer:a+4*k}:type===1?{type,sequence:[a,a*2,a*4,a*8],answer:a*16}:{type,sequence:[a,k,a+k,a+2*k],answer:2*a+3*k}}
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Authorization,Content-Type','Vary':'Origin','X-Content-Type-Options':'nosniff'}});
async function auth(req,env){const h=req.headers.get('Authorization')||'';if(!h.startsWith('tma '))throw Error('auth');let id=await verifyInitData(h.slice(4),env.BOT_ID);return playerKey(env.RANK_SECRET,id)}
const SQL={status:'SELECT attempts,solved FROM daily_signal WHERE player=? AND day=?',record:`INSERT INTO daily_signal(player,day,attempts,solved) VALUES (?1,?2,1,?3)
ON CONFLICT(player,day) DO UPDATE SET attempts=daily_signal.attempts+1, solved=MAX(daily_signal.solved,excluded.solved)
WHERE daily_signal.attempts<8 AND daily_signal.solved=0 RETURNING attempts,solved`,leaders:`SELECT player,COUNT(*) AS points FROM daily_signal WHERE day>=? AND day<=? AND solved=1 GROUP BY player ORDER BY points DESC,player ASC LIMIT 50`,erase:'DELETE FROM daily_signal WHERE player=?'};
export async function handler(req,env){
 const url=new URL(req.url),origin=req.headers.get('Origin');
 if(origin&&origin!==ORIGIN)return reply({error:'origin'},403);
 if(req.method==='OPTIONS')return reply({},200);
 if(url.pathname==='/health'&&req.method==='GET')return reply({ok:!!env.RANK_DB&&!!env.BOT_ID&&typeof env.RANK_SECRET==='string'&&env.RANK_SECRET.length>=32,version:1});
 if(!env.RANK_DB||!env.BOT_ID||typeof env.RANK_SECRET!=='string'||env.RANK_SECRET.length<32)return reply({error:'unavailable'},503);
 const day=utcDay();
 if(url.pathname==='/leaders'&&req.method==='GET'){
  try{const month=day.slice(0,7)+'-01';const rows=(await env.RANK_DB.prepare(SQL.leaders).bind(month,day).all()).results||[];return reply({season:day.slice(0,7),leaders:rows.map((r,i)=>({rank:i+1,alias:'CYB-'+r.player.slice(0,12).toUpperCase(),points:r.points}))})}catch{return reply({error:'unavailable'},503)}
 }
 let player;try{player=await auth(req,env)}catch{return reply({error:'auth'},401)}
 try{
  if(url.pathname==='/challenge'&&req.method==='GET'){
   const q=await challenge(env.RANK_SECRET,player,day),status=await env.RANK_DB.prepare(SQL.status).bind(player,day).first();
   return reply({day,type:q.type,sequence:q.sequence,attempts:status?.attempts||0,solved:!!status?.solved,alias:'CYB-'+player.slice(0,12).toUpperCase()})
  }
  if(url.pathname==='/solve'&&req.method==='POST'){
   const raw=await req.text();if(raw.length>256)return reply({error:'invalid'},400);let body;try{body=JSON.parse(raw)}catch{return reply({error:'invalid'},400)}
   if(body?.day!==day||!Number.isInteger(body.answer)||Math.abs(body.answer)>10000)return reply({error:'invalid'},400);
   const q=await challenge(env.RANK_SECRET,player,day),correct=body.answer===q.answer;
   const result=await env.RANK_DB.prepare(SQL.record).bind(player,day,correct?1:0).first();
   if(!result){const status=await env.RANK_DB.prepare(SQL.status).bind(player,day).first();return reply({solved:!!status?.solved,attempts:status?.attempts||0,remaining:Math.max(0,8-(status?.attempts||0)),already:true})}
   return reply({solved:!!result.solved,attempts:result.attempts,remaining:Math.max(0,8-result.attempts)})
  }
  if(url.pathname==='/erase'&&req.method==='POST'){await env.RANK_DB.prepare(SQL.erase).bind(player).run();return reply({ok:true})}
  return reply({error:'not-found'},404)
 }catch{return reply({error:'unavailable'},503)}
}
export default {fetch:handler};
