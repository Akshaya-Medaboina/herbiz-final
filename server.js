import express from 'express';
import Anthropic from '@anthropic-ai/sdk';
import {randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {PRODUCTS,CATEGORIES} from './public/products.js';

const app=express(), sessions=new Map(), hits=new Map();
const users=existsSync('users.json')?JSON.parse(readFileSync('users.json')):[];
const productFile='products.json';
const ownerProducts=existsSync(productFile)?JSON.parse(readFileSync(productFile)) : [];
mkdirSync('public/uploads',{recursive:true});
app.set('trust proxy',1); // real visitor IP behind a hosting proxy
app.use(express.json({limit:'4mb'}));
app.use(express.static('public'));

const hash=(pw,salt)=>scryptSync(pw,salt,64);
const start=(res,u)=>{const t=randomBytes(32).toString('hex');sessions.set(t,{name:u.name,email:u.email,role:u.role});
  res.cookie('sid',t,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production'}).json(sessions.get(t));};
const sid=req=>/(?:^|; )sid=([a-f0-9]+)/.exec(req.headers.cookie||'')?.[1];
const fail=(res,m,c=400)=>res.status(c).json({error:m});

app.post('/api/register',(req,res)=>{
  const name=String(req.body.name||'').trim(), email=String(req.body.email||'').trim().toLowerCase(), password=String(req.body.password||'');
  if(name.length<2) return fail(res,'Enter your name.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(res,'Enter a valid email.');
  if(password.length<8||password.length>100) return fail(res,'Password must be 8 to 100 characters.');
  if(users.some(u=>u.email===email)) return fail(res,'That email already has an account.',409);
  const salt=randomBytes(16).toString('hex');
  const u={name,email,role:req.body.role==='owner'?'owner':'customer',salt,hash:hash(password,salt).toString('hex')};
  users.push(u);writeFileSync('users.json',JSON.stringify(users));start(res,u);
});
app.post('/api/login',(req,res)=>{
  const u=users.find(u=>u.email===String(req.body.email||'').trim().toLowerCase());
  if(!u||!timingSafeEqual(hash(String(req.body.password||''),u.salt),Buffer.from(u.hash,'hex'))) return fail(res,'Wrong email or password.',401);
  start(res,u);
});
app.post('/api/demo',(req,res)=>start(res,req.body.role==='owner'?{name:'Demo Owner',role:'owner'}:{name:'Demo Customer',role:'customer'}));
app.get('/api/products',(req,res)=>{const session=sessions.get(sid(req));res.json([...PRODUCTS,...ownerProducts.map(({ownerEmail,...p})=>({...p,...(session?.email===ownerEmail?{ownerEmail}: {})}))]);});
app.post('/api/products',(req,res)=>{
  const session=sessions.get(sid(req));
  if(!session) return fail(res,'Please log in first.',401);
  if(session.role!=='owner') return fail(res,'Only business owners can upload products.',403);
  const {name,category,price,description,city,imageData,imageType}=req.body||{};
  const cleanName=String(name||'').trim(), cleanDescription=String(description||'').trim(), cleanCity=String(city||'').trim();
  const amount=Number(price);
  if(cleanName.length<2||cleanName.length>80) return fail(res,'Product name must be 2 to 80 characters.');
  if(!CATEGORIES.includes(category)) return fail(res,'Choose a valid category.');
  if(!Number.isFinite(amount)||amount<=0||amount>10000000) return fail(res,'Enter a valid price.');
  if(cleanDescription.length<10||cleanDescription.length>600) return fail(res,'Description must be 10 to 600 characters.');
  if(cleanCity.length<2||cleanCity.length>60) return fail(res,'Enter your city.');
  let image='';
  if(imageData){
    if(!['image/jpeg','image/png','image/webp'].includes(imageType)) return fail(res,'Use a JPG, PNG or WebP image.');
    const match=/^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(imageData);
    if(!match) return fail(res,'The uploaded image is invalid.');
    const bytes=Buffer.from(match[1],'base64');
    if(!bytes.length||bytes.length>2*1024*1024) return fail(res,'Image must be 2 MB or smaller.');
    const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[imageType];
    const filename=`product-${randomBytes(12).toString('hex')}.${ext}`;
    writeFileSync(`public/uploads/${filename}`,bytes); image=`uploads/${filename}`;
  }
  const product={id:`owner-${randomBytes(8).toString('hex')}`,name:cleanName,category,price:Math.round(amount*100)/100,seller:session.name,city:cleanCity,image,description:cleanDescription,ownerEmail:session.email};
  ownerProducts.push(product);writeFileSync(productFile,JSON.stringify(ownerProducts,null,2));res.status(201).json(product);
});
app.get('/api/me',(req,res)=>res.json(sessions.get(sid(req))||null));
app.post('/api/logout',(req,res)=>{sessions.delete(sid(req));res.clearCookie('sid').json({});});

const SYSTEM=`You are the HerBiz assistant. HerBiz is a marketplace for women-led small businesses in India.
Site pages: Home, Marketplace (search, sort, category chips: All, ${CATEGORIES.join(', ')}), Login and registration.
Buying: open Marketplace, choose a category, View Product, Add to Cart, then open the Cart button. Online payment and ordering are not available yet.
Selling: register as a business owner, open the Owner Dashboard and use Upload Product to list an item.
Never invent products, policies, fees or contacts. Say when you don't know. Politely decline unrelated topics. Reply briefly in plain text.
Listings (sample:true means an example, not a real item): ${JSON.stringify(PRODUCTS)}`;

// Free helper: fixed answers matched by keywords
const ANSWERS=[
  [/price|pricing|cost|charge/i,'To price a product, add materials, your time, packaging and delivery, then add your profit.'],
  [/photo|image|picture/i,'Take photos in daylight with a plain background. Show the front, a close-up and the size.'],
  [/descri|caption/i,'Say what it is, what it is made of, its size, how to care for it and why it is special.'],
  [/sell|upload|add|list|start|business/i,'Log in as a business owner, open the Owner Dashboard and choose Upload Product to add a listing.'],
  [/buy|cart|order|pay/i,'Open Marketplace, pick a product and click Add to Cart. Online payment is not available yet.'],
  [/login|log in|register|account|password/i,'Click Login, then Create an account. Passwords need at least 8 characters.'],
  [/hi\b|hello|namaste|help/i,'Namaste! Ask me about selling, pricing, photos, descriptions or buying.']];
const freeReply=text=>ANSWERS.find(([k])=>k.test(String(text||'')))?.[1]||'I can answer questions about selling, pricing, photos, descriptions, buying and accounts.';

app.post('/api/chat',async(req,res)=>{
  if(!process.env.ANTHROPIC_API_KEY) return res.json({reply:freeReply(req.body.messages?.at?.(-1)?.content)});
  const now=Date.now(), recent=(hits.get(req.ip)||[]).filter(t=>now-t<60000);
  if(recent.length>=15) return fail(res,'Too many messages. Please wait a minute.',429);
  hits.set(req.ip,[...recent,now]);
  const m=Array.isArray(req.body.messages)?req.body.messages.slice(-11):[];
  if(!m.length||m.some((x,i)=>x?.role!==(i%2?'assistant':'user')||typeof x.content!=='string'||!x.content.trim()||x.content.length>2000)||m.at(-1).role!=='user') return fail(res,'Invalid message.');
  try{
    const r=await new Anthropic().messages.create({model:process.env.CLAUDE_MODEL||'claude-haiku-5-5',max_tokens:1000,system:SYSTEM,messages:m.map(({role,content})=>({role,content}))});
    res.json({reply:r.content.filter(b=>b.type==='text').map(b=>b.text).join('\n')});
  }catch(e){console.error(e.status,e.message);fail(res,'The assistant is unavailable right now. Please try again.',502);}
});
app.listen(process.env.PORT||3000,()=>console.log(`HerBiz: http://localhost:${process.env.PORT||3000}`));
