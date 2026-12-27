import {createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import {BANKS,LEVELS,QUESTION_COUNTS,completedEquation} from '../../src/questions.js';

const COOKIE='mehin_telegram_device';
// Keep a rolling fallback for installations without a shared Cloudflare KV binding.
const TTL=400*24*60*60;
const BOT_USERNAME='Meh1a3_bot';
const headers={'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'};
const json=(body,status=200,extra={})=>new Response(JSON.stringify(body),{status,headers:{...headers,...extra}});
const env=name=>globalThis.Netlify?.env?.get(name)??process.env[name];
const hash=value=>createHash('sha256').update(value).digest();
const equal=(a,b)=>typeof a==='string'&&a.length<=128&&timingSafeEqual(hash(a),hash(b));
const keyFor=token=>hash('mehin-device-v1\0'+token);
const cookieHeader=(value,age=TTL)=>COOKIE+'='+value+'; Max-Age='+age+'; Path=/; Secure; HttpOnly; SameSite=Strict';
async function encodeDevice(chatId,key){
 const iv=randomBytes(12),cryptoKey=await globalThis.crypto.subtle.importKey('raw',key,{name:'AES-GCM'},false,['encrypt']);
 const payload=Buffer.from(JSON.stringify({chatId:String(chatId),expires:Date.now()+TTL*1000}));
 const bytes=Buffer.from(await globalThis.crypto.subtle.encrypt({name:'AES-GCM',iv,tagLength:128},cryptoKey,payload));
 return Buffer.concat([iv,bytes]).toString('base64url');
}
async function deviceChat(req,key){
 try{
  const cookie=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='));
  if(!cookie||cookie.length>512)return null;
  const bytes=Buffer.from(cookie.slice(COOKIE.length+1),'base64url');
  if(bytes.length<29)return null;
  const cryptoKey=await globalThis.crypto.subtle.importKey('raw',key,{name:'AES-GCM'},false,['decrypt']);
  const plaintext=await globalThis.crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12),tagLength:128},cryptoKey,bytes.subarray(12));
  const data=JSON.parse(Buffer.from(plaintext).toString());
  return data.expires>Date.now()&&/^\d{1,20}$/.test(data.chatId)?data.chatId:null;
 }catch{return null}
}
async function telegram(token,method,body){
 const res=await fetch('https://api.telegram.org/bot'+token+'/'+method,{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)
 });
 const payload=await res.json();
 if(!res.ok||!payload.ok)throw new Error('Telegram request failed');
 return payload.result;
}
function createPairCode(token){
 const nonce=randomBytes(8).toString('base64url');
 const issued=Math.floor(Date.now()/1000);
 const payload=nonce+'_'+issued;
 const signature=createHmac('sha256',token).update(payload).digest().subarray(0,12).toString('base64url');
 return payload+'_'+signature;
}
function validPairCode(token,value){
 if(typeof value!=='string'||value.length>64)return false;
 const match=value.match(/^([A-Za-z0-9_-]{11})_(\d{10})_([A-Za-z0-9_-]{16})$/);
 if(!match)return false;
 const issued=Number(match[2]),now=Math.floor(Date.now()/1000);
 if(issued>now+30||now-issued>600)return false;
 const expected=createHmac('sha256',token).update(match[1]+'_'+match[2]).digest().subarray(0,12).toString('base64url');
 const left=Buffer.from(match[3]),right=Buffer.from(expected);
 return left.length===right.length&&timingSafeEqual(left,right);
}
function validatedResults(data){
 const level=LEVELS.find(l=>l.id===data.level);
 if(!level||!QUESTION_COUNTS.includes(data.count)||!Array.isArray(data.answers)||data.answers.length!==data.count)return null;
 const ids=new Set(),bank=BANKS[level.id],answers=[];
 for(const item of data.answers){
  if(!item||typeof item.id!=='string'||item.id.length>150||ids.has(item.id)||typeof item.choice!=='string'||item.choice.length>3)return null;
  const q=bank.find(q=>q.id===item.id);
  if(!q)return null;
  const allowed=q.kind==='operator'?level.ops:q.kind==='relation'?['<','=','>']:null;
  if(allowed?!allowed.includes(item.choice):!/^\d{1,2}$/.test(item.choice)||Number(item.choice)>level.limit)return null;
  ids.add(item.id);answers.push({q,choice:item.choice,correct:q.answer===item.choice});
 }
 return {level,answers};
}
export function reportText(data){
 const validated=validatedResults(data);
 if(!validated)return null;
 const {level,answers}=validated,total=answers.length,correct=answers.filter(a=>a.correct).length;
 const date=new Intl.DateTimeFormat('az-AZ',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Baku'}).format(new Date());
 const lines=['📚 Mehin.app — İmtahan nəticəsi',date,'','Səviyyə: '+level.title,'Sual sayı: '+total,'✅ Düzgün: '+correct,'❌ Səhv: '+(total-correct),'Nəticə: '+Math.round(correct/total*100)+'%',''];
 if(correct===total)lines.push('🌟 Bütün cavablar düzgündür. Təbriklər!');
 else{
  lines.push('Səhv cavablandırılan misallar:');
  answers.forEach((a,i)=>{
   if(a.correct)return;
   lines.push('',(i+1)+'. '+a.q.equation.join(' '),'❌ Seçdiyi: '+completedEquation(a.q,a.choice),'✅ Düzgün: '+completedEquation(a.q));
  });
 }
 return lines.join('\n');
}
async function sharedRecipient(req,key,store){
 try{
  const stored=await store?.get('telegram-recipient');
  if(typeof stored==='string'&&/^\d{1,20}$/.test(stored))return stored;
  const local=await deviceChat(req,key);
  if(local&&store)await store.put('telegram-recipient',local);
  return local;
 }catch{return deviceChat(req,key)}
}
export async function handleTelegram(req, token=env('TELEGRAM_BOT_TOKEN'), store=null){
 const configured=typeof token==='string'&&/^\d+:[A-Za-z0-9_-]{20,}$/.test(token);
 if(req.method==='GET'){
  const key=configured?keyFor(token):null,chatId=key?await sharedRecipient(req,key,store):null;
  return json({configured,paired:!!chatId},200,chatId?{'Set-Cookie':cookieHeader(await encodeDevice(chatId,key))}:{});
 }
 if(req.method!=='POST')return json({error:'method'},405);
 if(req.headers.get('origin')!==new URL(req.url).origin)return json({error:'origin'},403);
 if(!configured)return json({error:'not_configured'},503);
 const length=Number(req.headers.get('content-length')||0);
 if(length>16000)return json({error:'invalid'},413);
 let body;
 try{const raw=await req.text();if(raw.length>16000)return json({error:'invalid'},413);body=JSON.parse(raw);}catch{return json({error:'invalid'},400)}
 if(!body||typeof body!=='object')return json({error:'invalid'},400);
 const key=keyFor(token),chatId=await deviceChat(req,key);
 if(body.action==='pair_request'){
  if(store){try{const existing=await store.get('telegram-recipient');if(existing)return json({error:'already_paired'},409);}catch{return json({error:'storage_unavailable'},503)}}
  const code=createPairCode(token);
  return json({url:'https://t.me/'+BOT_USERNAME+'?start='+code,code,expiresIn:600});
 }
 if(body.action==='disconnect'){
  if(store)return json({error:'disconnect_disabled'},403);
  if(!chatId)return json({error:'not_paired'},401);
  return json({paired:false},200,{'Set-Cookie':cookieHeader('',0)});
 }
 if(body.action==='pair_verify'){
  if(store){try{const existing=await store.get('telegram-recipient');if(existing)return json({error:'already_paired'},409);}catch{return json({error:'storage_unavailable'},503)}}
  if(!validPairCode(token,body.code))return json({error:'expired_code'},403);
  try{
   // The bot sees the parent's signed, short-lived /start link.
   // Only that private Telegram chat is eligible to receive this device's results.
   const updates=await telegram(token,'getUpdates',{limit:100,timeout:0,allowed_updates:['message']});
   const matching=[...updates].reverse().find(u=>{
    const m=u.message;
    return m?.chat?.type==='private'&&m.from?.id===m.chat?.id&&m.text==='/start '+body.code;
   });
   if(!matching)return json({error:'start_missing'},400);
   const recipient=String(matching.message.chat.id);
   await telegram(token,'sendMessage',{chat_id:recipient,text:'✅ Mehin.app Telegram-a qoşuldu. Bu cihazdan tamamlanan imtahanların nəticələri və səhv misallar buraya göndəriləcək.'});
   if(store)await store.put('telegram-recipient',recipient);
  return json({paired:true},200,{'Set-Cookie':cookieHeader(await encodeDevice(recipient,key))});
  }catch{return json({error:'telegram_unavailable'},502)}
 }
 if(body.action==='report'){
  const recipient=await sharedRecipient(req,key,store);
  if(!recipient)return json({error:'not_paired'},401);
  const message=reportText(body);
  if(!message||message.length>4096)return json({error:'invalid_report'},400);
  try{await telegram(token,'sendMessage',{chat_id:recipient,text:message});return json({sent:true});}
  catch{return json({error:'telegram_unavailable'},502)}
 }
 return json({error:'invalid'},400);
}
export default function handler(req){return handleTelegram(req)}
export const config={rateLimit:{action:'rate_limit',aggregateBy:'ip',windowSize:60,windowLimit:30}};
