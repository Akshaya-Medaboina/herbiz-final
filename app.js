import {PRODUCTS,CATEGORIES} from './products.js';
const $=s=>document.querySelector(s), app=$('#app'), modal=$('#modal');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const rs=n=>'₹'+n.toLocaleString('en-IN');
const api=async(url,body)=>{const r=await fetch(url,body&&{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d?.error||'Something went wrong.');return d;};
let user=null, cat='All', q='', sort='Featured', cart={};
try{cart=JSON.parse(localStorage.cart||'{}')}catch{}
const pic=p=>p.image?`<img class="pic" src="${p.image.startsWith('data:')?p.image:`images/${p.image}.jpg`}" alt="${esc(p.name)}">`:`<div class="pic">Photo coming soon</div>`;
const eye=t=>`<p class="eye">${t}</p>`;

const INFO={'Handmade Crafts':['✎','Pottery, weaving and art'],Clothing:['🏷','Block prints, linen and tailoring'],Jewellery:['✦','Silver, beads and oxidised finishes'],Food:['☕','Eggless bakes and millet treats'],Beauty:['♡','Neem, rose and botanical care'],'Home Decor':['⌂','Planters, baskets and shelves']};
const MAKERS=[['clothing','Clothing','Anjali Threads','Anjali Varma · Hyderabad',4.9,186],['mug','Handmade Crafts','Lakshmi Clay Studio','Lakshmi Devi · Vijayawada',4.8,97],['planter','Home Decor',"Sunita's Terracotta Co.",'Sunita Rao · Visakhapatnam',4.7,64],['jewellery','Jewellery','Kavya Silver Works','Kavya Reddy · Hyderabad',4.9,143]];

const home=()=>`<div class="wrap hero"><div>${eye('Built for women-led small businesses')}<h1>Her Business. <em>Her Dreams.</em> Her Growth.</h1>
<p>A digital space where women entrepreneurs turn their ideas into thriving businesses.</p>
<a class="btn" href="#marketplace">Explore Marketplace →</a> <a class="btn ghost" href="#register">Start Your Business</a>
<p>Joined by <b>4,800+ women makers</b> selling from home studios, kitchens and small shops.</p></div>
<div class="art"><img src="images/hero.jpg" alt="Two women looking at a phone"><div class="float top"><b>New order</b><br>Hand-thrown mug set · ₹1,450</div><div class="float low"><b>+38% profile views</b><br>this week for Anjali Threads</div></div></div>
<div class="wrap stats">${[['4,800+','women-led businesses listed'],['₹2.4 Cr+','sales made through the marketplace'],['120+','mentors and experts on call'],['38','cities across India']].map(([a,b])=>`<div><strong>${a}</strong>${b}</div>`).join('')}</div>
<div class="wrap sec">${eye('Featured businesses')}<div class="row"><h2>Makers you can shop for today</h2><a class="btn ghost" href="#marketplace">See all in the marketplace</a></div>
<div class="grid">${MAKERS.map(([i,c,n,o,r,v])=>`<article class="card"><img class="pic" src="images/${i}.jpg" alt="${n}"><div>${eye(c)}<h3>${n}</h3><p>${o}</p><p class="row"><b>★ ${r}</b><span>${v} reviews</span></p></div></article>`).join('')}</div></div>
<div class="wrap sec">${eye('Shop by category')}<h2>Find something made with care</h2><div class="cats">${CATEGORIES.map(c=>`<button class="card" data-go="${c}"><i>${INFO[c][0]}</i><b>${c}</b><span>${INFO[c][1]}</span></button>`).join('')}</div></div>`;

const market=()=>`<div class="wrap sec">${eye('Marketplace')}<h1>Shop women-made, all in one place</h1><p>Browse handmade crafts, clothing, jewellery, food, beauty and home décor from sellers across India.</p>
<div class="tools"><input id="q" type="search" placeholder="Search products, makers or cities" value="${esc(q)}"><select id="sort">${['Featured','Price: low to high','Price: high to low','Top rated'].map(s=>`<option ${s===sort?'selected':''}>${s}</option>`).join('')}</select></div>
<div class="chips">${['All',...CATEGORIES].map(c=>`<button data-cat="${c}" title="${c==='All'?'All Products':c}">${c}</button>`).join('')}</div><p id="count"></p><div class="grid" id="list"></div></div>`;

function list(){
  const items=PRODUCTS.filter(p=>(cat==='All'||p.category===cat)&&`${p.name} ${p.seller} ${p.city}`.toLowerCase().includes(q.toLowerCase()));
  if(sort!=='Featured') items.sort((a,b)=>sort==='Top rated'?(b.rating||0)-(a.rating||0):(sort.includes('low to')?a.price-b.price:b.price-a.price));
  document.querySelectorAll('[data-cat]').forEach(b=>b.classList.toggle('on',b.dataset.cat===cat));
  $('#count').textContent=`${items.length} product${items.length===1?'':'s'}`;
  $('#list').innerHTML=items.map(p=>`<article class="card">${p.badge?`<span class="badge">${p.badge}</span>`:''}<button class="heart" aria-label="Favourite" aria-pressed="false">♡</button>${pic(p)}
  <div>${eye(p.category)}<h3>${p.name}</h3><p>by ${p.seller} · ${p.city}</p><p>${p.description}</p><p class="row"><b>${rs(p.price)}</b><span>${p.rating?'★ '+p.rating:''}</span></p>
  <p class="row"><button class="btn soft" data-view="${p.id}">View Product</button><button class="btn" data-add="${p.id}">Add to Cart</button></p></div></article>`).join('')||'<p>No products match. Try another search or category.</p>';
}

const auth=reg=>user?`<div class="wrap sec"><h2>Hello, ${esc(user.name)}</h2><p>You are logged in as a ${user.role==='owner'?'business owner':'customer'}.</p><a class="btn" href="#marketplace">Browse marketplace</a> ${user.role==='owner'?'<a class="btn" href="#register">Add a product</a>':'To sell, log out and create a business owner account.'} <button class="btn ghost" id="logout">Log out</button></div>`:
`<div class="wrap auth"><div class="side"><h2>Welcome back to your business.</h2><p>Check new enquiries, update your listings and pick up where you left off.</p></div>
<form id="auth" data-reg="${reg?1:''}" novalidate>${eye(reg?'Register':'Login')}<h2>${reg?'Create your account':'Good to see you'}</h2><p>${reg?'Join HerBiz.':'Log in to your HerBiz account.'}</p>
<div class="demo"><button type="button" data-demo="owner">Demo: business owner</button><button type="button" data-demo="customer">Demo: customer</button></div><p class="or">or use your email</p>
${reg?'<label>Name<input name="name" autocomplete="name"></label><label>I am a<select name="role"><option value="owner">Business owner</option><option value="customer">Customer</option></select></label>':''}
<label>Email<input name="email" type="email" placeholder="you@example.com" autocomplete="email"></label><label>Password<input name="password" type="password" placeholder="Your password" autocomplete="${reg?'new':'current'}-password"></label>
<p class="err" role="alert"></p><button class="btn wide">${reg?'Create account':'Log in'}</button>
<p>${reg?'Already registered? <a href="#login">Log in</a>':'New to HerBiz? <a href="#register">Create an account</a>'}</p></form></div>`;

const BASE=PRODUCTS.length;
const loadListings=async()=>{try{const l=await api('/api/listings');PRODUCTS.splice(BASE,Infinity,...l);}catch{}};
const sell=()=>{const mine=PRODUCTS.filter(p=>p.mine);return `<div class="wrap sec">${eye('Sell on HerBiz')}<h2>Add a product</h2>
${user.email?`<form id="sell" class="sell"><label>Photo<input name="photo" type="file" accept="image/*" required></label><label>Product name<input name="name" maxlength="80" required></label>
<label>Business name<input name="seller" maxlength="60" required></label><label>City<input name="city" maxlength="40" required></label>
<label>Category<select name="category">${CATEGORIES.map(c=>`<option>${c}</option>`).join('')}</select></label><label>Price (₹)<input name="price" type="number" min="1" required></label>
<label>Description<textarea name="description" rows="3" maxlength="300" required></textarea></label><p class="err" role="alert"></p><button class="btn">Publish product</button></form>
<h3>Your products (${mine.length})</h3>${mine.map(p=>`<p class="row"><span>${p.name} · ${rs(p.price)}</span><button data-del="${p.id}">Delete</button></p>`).join('')||'<p>No products yet.</p>'}`
:'<p>Demo accounts cannot publish. Log out, then create a business owner account.</p>'}<p><button class="btn ghost" id="logout">Log out</button></p></div>`;};
// Shrinks the photo so it uploads quickly
const shrink=async file=>{const img=await createImageBitmap(file), k=Math.min(1,700/Math.max(img.width,img.height)), c=document.createElement('canvas');
  c.width=img.width*k;c.height=img.height*k;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.75);};
document.addEventListener('submit',async e=>{
  if(e.target.id!=='sell')return;e.preventDefault();
  const f=e.target, err=f.querySelector('.err'), btn=f.querySelector('button'), v=Object.fromEntries(new FormData(f));
  btn.disabled=true;err.textContent='';
  try{let image;try{image=await shrink(v.photo);}catch{throw Error('That photo could not be read. Use a JPG or PNG.');}
    delete v.photo;await api('/api/listings',{...v,image});await loadListings();cat='All';q='';location.hash='marketplace';}
  catch(x){err.textContent=x.message;btn.disabled=false;}
});

const wrap=(title,body)=>`<div class="wrap sec"><h1>${title}</h1>${body}</div>`;
const cards=list=>`<div class="grid">${list.map(([t,x])=>`<article class="card"><div><h3>${t}</h3><p>${x}</p></div></article>`).join('')}</div>`;
const PAGES={
  resources:()=>wrap('Resources','<p>Simple guides for starting and growing your business.</p>'+cards([
    ['Register your business','Look into Udyam registration on the official government portal. Check whether you need GST, and FSSAI if you sell food.'],
    ['Price your product','Add materials, your time, packaging and delivery, then add your profit.'],
    ['Take good photos','Use daylight and a plain background. Show the front, a close-up and the size.'],
    ['Market your work','Tell the story behind each product, post regularly and reply to buyers quickly.']])),
  community:()=>wrap('Community','<p>Ideas for learning and growing together with other women entrepreneurs.</p>'+cards([
    ['Share your journey','Tell others how you started and what you learned from your first sale.'],
    ['Find a mentor','Ask an experienced business owner about pricing, packaging or finding buyers.'],
    ['Collaborate','Team up with another maker for a gift box or a shared stall.']])+'<p><a class="btn" href="#register">Join HerBiz</a></p>'),
  about:()=>wrap('About HerBiz','<p>HerBiz is a digital space where women entrepreneurs turn their ideas into thriving businesses. Makers can show their products, and buyers can discover handmade crafts, clothing, jewellery, food, beauty and home décor.</p><p>This is a prototype. Some listings and figures are sample data.</p><a class="btn" href="#marketplace">Explore Marketplace</a>'),
  dashboard:()=>user?.role==='owner'?sell():wrap('Dashboard','<p>Log in as a business owner to manage your products.</p><a class="btn" href="#login">Login</a>')
};

function render(){
  let page=location.hash.slice(1)||'home';
  if(page==='assistant'){openChat();return;}
  app.innerHTML=Object.hasOwn(PAGES,page)?PAGES[page]():page==='home'?home():page==='marketplace'?market():page==='register'&&user?.role==='owner'?sell():page==='login'||page==='register'?auth(page==='register'):`<div class="wrap sec"><h2>${page[0].toUpperCase()+page.slice(1).replace(/[^a-z]/g,'')}</h2><p>This page has not been rebuilt yet.</p><a class="btn" href="#home">Back to Home</a></div>`;
  if(page==='marketplace') list();
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+page));
  $('#loginLink').textContent=user?'Account':'Login';
  $('nav').classList.remove('open');scrollTo(0,0);
}
const count=()=>{try{localStorage.cart=JSON.stringify(cart)}catch{}$('#cartBtn').textContent=`Cart (${Object.values(cart).reduce((a,b)=>a+b,0)})`;};
function show(html){modal.innerHTML=html+'<button class="btn ghost" data-close>Close</button>';if(!modal.open)modal.showModal();}
function showCart(){const rows=PRODUCTS.filter(p=>cart[p.id]);
  show(`<h3>Your cart</h3>${rows.map(p=>`<p class="row"><span>${p.name} × ${cart[p.id]}</span><b>${rs(p.price*cart[p.id])}</b><button data-remove="${p.id}">Remove</button></p>`).join('')||'<p>Your cart is empty.</p>'}<p><b>Total: ${rs(rows.reduce((t,p)=>t+p.price*cart[p.id],0))}</b></p><p>Online payment is not available yet.</p>`);}

document.addEventListener('click',async e=>{
  const t=e.target.closest('button');if(!t)return;const d=t.dataset;
  if(d.cat){cat=d.cat;list();}
  if(d.go){cat=d.go;q='';location.hash='marketplace';}
  if(d.add){cart[d.add]=(cart[d.add]||0)+1;count();t.textContent='Added ✓';}
  if(d.view){const p=PRODUCTS.find(p=>p.id==d.view);show(`${pic(p)}<h3>${p.name}</h3><p>by ${p.seller} · ${p.city}</p><p>${p.description}</p><p><b>${rs(p.price)}</b></p><button class="btn" data-add="${p.id}">Add to Cart</button> `);}
  if(d.del){await api('/api/listings/delete',{id:+d.del});await loadListings();render();}
  if(d.remove){delete cart[d.remove];count();showCart();}
  if('close' in d)modal.close();
  if(t.id==='cartBtn')showCart();
  if(t.id==='menu')$('nav').classList.toggle('open');
  if(t.className==='heart'){const on=t.textContent==='♡';t.textContent=on?'♥':'♡';t.setAttribute('aria-pressed',on);}
  if(d.demo){try{user=await api('/api/demo',{role:d.demo});await loadListings();render();}catch(x){$('.err').textContent=x.message;}}
  if(t.id==='logout'){await api('/api/logout',{});user=null;await loadListings();render();}
});
document.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;list();}if(e.target.id==='sort'){sort=e.target.value;list();}});
document.addEventListener('submit',async e=>{
  if(e.target.id!=='auth')return;e.preventDefault();
  const f=e.target, v=Object.fromEntries(new FormData(f)), reg=f.dataset.reg, err=f.querySelector('.err');
  err.textContent=reg&&v.name.trim().length<2?'Enter your name.':!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())?'Enter a valid email.':!v.password?'Enter your password.':reg&&v.password.length<8?'Use at least 8 characters.':'';
  if(err.textContent)return;
  try{user=await api(reg?'/api/register':'/api/login',v);await loadListings();render();}catch(x){err.textContent=x.message;}
});

const chat=$('#chat'), log=$('#log'), input=chat.querySelector('input'), history=[];
const say=(text,who)=>{const p=document.createElement('p');p.className=who;p.textContent=text;log.append(p);log.scrollTop=log.scrollHeight;return p;};
function openChat(){chat.hidden=false;input.focus();}
say('Namaste! I can help you find products, explain how to buy, or get started selling on HerBiz.','bot');
$('#chatBtn').onclick=()=>chat.hidden?openChat():chat.hidden=true;
chat.querySelector('h3 button').onclick=()=>chat.hidden=true;
document.addEventListener('click',e=>{if(e.target.closest('a[href="#assistant"]')){e.preventDefault();openChat();}});
chat.querySelector('form').onsubmit=async e=>{
  e.preventDefault();const text=input.value.trim(), send=chat.querySelector('form button');if(!text||send.disabled)return;
  input.value='';say(text,'me');send.disabled=true;const wait=say('Typing…','bot');
  try{const {reply}=await api('/api/chat',{messages:[...history,{role:'user',content:text}]});
    history.push({role:'user',content:text},{role:'assistant',content:reply.slice(0,2000)||'…'});history.splice(0,history.length-10);wait.textContent=reply;}
  catch(x){wait.textContent=x.message;}
  send.disabled=false;log.scrollTop=log.scrollHeight;
};
addEventListener('hashchange',render);count();
api('/api/me').then(u=>user=u).catch(()=>{}).then(loadListings).finally(render);
