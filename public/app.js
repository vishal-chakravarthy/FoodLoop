const $=s=>document.querySelector(s), cats=['Meals','Bakery','Produce','Sweets'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
let me=null;
async function api(path,method='GET',body){
  const r=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json'},body:body&&JSON.stringify(body)});
  const d=await r.json();if(!r.ok)throw Error(d.error);return d;
}
function say(t){$('#msg')?.remove();document.body.insertAdjacentHTML('beforeend',`<div id="msg" role="status">${esc(t)}</div>`);setTimeout(()=>$('#msg')?.remove(),4000)}
const field=(n,label,v='',type='text',extra='required')=>`<label>${label}<input name="${n}" type="${type}" value="${esc(v)}" ${extra}></label>`;
const pic=l=>l.image?`<img src="${esc(l.image)}" alt="${esc(l.title)}">`:`<div class="ph" aria-hidden="true">${['🍛','🥖','🥬','🍬'][cats.indexOf(l.category)]}</div>`;
const left=t=>{const m=Math.max(0,Math.floor((t-Date.now())/6e4)),d=Math.floor(m/1440),h=Math.floor(m/60)%24;return d?`${d}d ${h}h left`:`${h}h ${m%60}m left`};
const card=l=>`<a class="card" href="#food/${l.id}">${pic(l)}<span class="timer" data-end="${l.expires}">${left(l.expires)}</span><h3>${esc(l.title)}</h3><div>${esc(l.business)}, ${esc(l.city)}</div><div class="stub"><span class="price">₹${l.price}</span><span>${l.quantity} left</span></div></a>`;
setInterval(()=>document.querySelectorAll('[data-end]').forEach(e=>e.textContent=left(+e.dataset.end)),30000);
const grid=list=>list.length?`<div class="grid">${list.map(card).join('')}</div>`:'<p>No food matches right now. Try another search or check back soon.</p>';
function onSubmit(sel,fn){$(sel)?.addEventListener('submit',async e=>{e.preventDefault();try{await fn(Object.fromEntries(new FormData(e.target)))}catch(x){say(x.message)}})}
function listingForm(l={}){
  const hours=l.expires?Math.max(1,Math.min(168,Math.ceil((l.expires-Date.now())/36e5))):6;
  return `<form id="lf">${field('title','Title',l.title)}<label>Description<textarea name="description" required>${esc(l.description)}</textarea></label>
  <label>Category<select name="category">${cats.map(c=>`<option ${c===l.category?'selected':''}>${c}</option>`).join('')}</select></label>
  ${field('city','Pickup city',l.city??me.city)}${field('price','Price (₹)',l.price,'number')}${field('quantity','Quantity',l.quantity,'number')}
  ${field('hours','Available for (hours)',hours,'number')}${field('image','Image link (optional)',l.image,'url','')}<button>${l.id?'Save changes':'Publish listing'}</button></form>`;
}
const pages={
  home:async()=>{const all=await api('listings'),f=all[0];
    return `<section class="hero"><div><h1>Rescue dinner before the clock runs out</h1><p>Surplus food from nearby kitchens and bakeries, at a smaller price. Reserve it, pick it up, close the loop.</p><a class="btn" href="#explore">Find food</a> ${f?`<button class="alt" data-surprise="${all.map(l=>l.id)}">Surprise me</button>`:''} <p><a href="#register">Have food to spare? Become a partner</a></p></div>
    <div class="loop"><div class="ring" aria-hidden="true"><span>🍛</span><span>🥖</span><span>🥬</span><span>🍬</span></div>${f?`<a class="core" href="#food/${f.id}"><b>${esc(f.title)}</b><span class="price">₹${f.price}</span><span data-end="${f.expires}">${left(f.expires)}</span></a>`:''}</div></section>
    <h2>What are you hungry for?</h2><div class="cats">${cats.map((c,i)=>`<a href="#explore/${c}"><span aria-hidden="true">${['🍛','🥖','🥬','🍬'][i]}</span>${c}</a>`).join('')}</div>
    <h2>Available now</h2>${grid(all.slice(0,4))}
    <h2>Three steps to a rescued meal</h2><ol class="steps"><li><b>Find</b> something good nearby.</li><li><b>Reserve</b> your portion.</li><li><b>Collect</b> it and pay at pickup.</li></ol>`},
  explore:async c=>{const k=cats.includes(c)?c:'';return `<h1>Explore food</h1><form class="row" id="search"><input name="q" placeholder="Search food or business" aria-label="Search"><input name="city" placeholder="City" aria-label="City"><select name="category" aria-label="Category"><option value="">All categories</option>${cats.map(x=>`<option ${x===k?'selected':''}>${x}</option>`).join('')}</select><button>Search</button></form><div id="results">${grid(await api('listings?category='+k))}</div>`},
  food:async id=>{const l=await api('listings/'+id),open=l.quantity>0&&l.expires>Date.now();
    return `<div class="grid"><div>${pic(l)}</div><div><h1>${esc(l.title)}</h1><p>${esc(l.description)}</p><p>${esc(l.business)}, ${esc(l.city)}. Pick up by ${new Date(l.expires).toLocaleString()}.</p><p class="price">₹${l.price}</p>
    ${!open?'<p>This listing is no longer available.</p>':!me?'<a class="btn" href="#login">Log in to reserve</a>':me.role==='customer'?`<form id="res">${field('qty',`Quantity (${l.quantity} left)`,1,'number',`min="1" max="${l.quantity}"`)}<button>Reserve</button></form><p>Pay at pickup.</p>`:'<p>Use a customer account to reserve.</p>'}</div></div>`},
  how:async()=>'<h1>How it works</h1><ol><li>Partners list surplus food with a price and pickup window.</li><li>Customers reserve a portion.</li><li>Collect it and pay at pickup.</li></ol><h2>About FoodLoop</h2><p>FoodLoop helps food businesses sell what would otherwise be thrown away, and helps people eat well for less.</p>',
  faq:async()=>'<h1>Questions</h1><details><summary>How do I pay?</summary><p>Pay the partner when you collect.</p></details><details><summary>Can I cancel?</summary><p>Yes, until the partner marks your order ready.</p></details>',
  login:async()=>`<h1>Log in</h1><form id="auth">${field('email','Email','','email')}${field('password','Password','','password')}<button>Log in</button></form><p><a href="#register">Create an account</a></p>`,
  register:async()=>`<h1>Create your account</h1><form id="auth">${field('name','Your name')}${field('email','Email','','email')}${field('password','Password (8+ characters)','','password','required minlength="8"')}${field('city','City')}<label>I want to<select name="role"><option value="customer">Reserve food</option><option value="partner">List food as a partner</option></select></label>${field('business','Business or provider name (partners)','','text','')}<button>Create account</button></form>`,
  dashboard:async()=>{const orders=await api('orders'),partner=me.role==='partner',mine=partner?await api('mine'):[];
    const live=orders.filter(o=>o.status!=='cancelled'),btn=(o,s,t)=>`<button data-order="${o.id}" data-status="${s}">${t}</button> `;
    return `<h1>${partner?'Partner dashboard':'My reservations'}</h1><div class="grid"><div class="card">Reservations<div class="price">${live.length}</div></div><div class="card">${partner?'Sales value':'Total value'}<div class="price">₹${live.reduce((a,o)=>a+o.total,0)}</div></div><div class="card">Portions<div class="price">${live.reduce((a,o)=>a+o.qty,0)}</div></div></div>
    <h2>Orders</h2>${orders.map(o=>`<div class="card"><b>${esc(o.title)}</b> × ${o.qty}, ₹${o.total}. ${esc(partner?o.customer:o.business)}. Status: ${o.status}<div>${partner&&o.status==='reserved'?btn(o,'ready','Mark ready'):''}${partner&&o.status==='ready'?btn(o,'collected','Mark collected'):''}${o.status==='reserved'||(partner&&o.status==='ready')?btn(o,'cancelled','Cancel order'):''}</div></div>`).join('')||'<p>No orders yet.</p>'}
    ${partner?`<h2>Your listings</h2>${mine.map(l=>`<p>${esc(l.title)} (${l.quantity} left${l.expires<Date.now()?', expired':''}) <a href="#edit/${l.id}">Edit</a> <button data-del="${l.id}">Delete</button></p>`).join('')||'<p>No listings yet.</p>'}<h2>Add food</h2>${listingForm()}`:''}`},
  edit:async id=>`<h1>Edit listing</h1>${listingForm(await api('listings/'+id))}`,
  profile:async()=>`<h1>Your profile</h1><p>${esc(me.email)} (${me.role})</p><form id="prof">${field('name','Name',me.name)}${field('city','City',me.city)}<button>Save changes</button></form><p><button id="out">Log out</button></p>`
};
async function render(){
  let [name,id]=(location.hash.slice(1)||'home').split('/');
  try{
    me=await api('me');
    if(!Object.hasOwn(pages,name))name='home';
    if(['dashboard','edit','profile'].includes(name)&&!me)return location.hash='login';
    $('#nav').innerHTML=`<a href="#explore">Explore</a><a href="#how">How it works</a>${me?'<a href="#dashboard">Dashboard</a><a href="#profile">Profile</a>':'<a href="#login">Log in</a><a href="#register">Sign up</a>'}`;
    $('#app').innerHTML=await pages[name](id);
    onSubmit('#search',async d=>$('#results').innerHTML=grid(await api('listings?'+new URLSearchParams(d))));
    onSubmit('#auth',async d=>{await api(name,'POST',d);location.hash='dashboard'});
    onSubmit('#res',async d=>{await api('orders','POST',{...d,listing_id:id});say('Reserved');location.hash='dashboard'});
    onSubmit('#lf',async d=>{await api(name==='edit'?'listings/'+id:'listings',name==='edit'?'PUT':'POST',d);say('Listing saved');name==='edit'?location.hash='dashboard':render()});
    onSubmit('#prof',async d=>{await api('me','PUT',d);say('Profile saved')});
  }catch(e){$('#app').innerHTML=`<p>${esc(e.message)}</p>`}
}
document.addEventListener('click',async e=>{
  const t=e.target,{order,status,del,surprise}=t.dataset;
  if(surprise){const ids=surprise.split(',');location.hash='food/'+ids[Math.floor(Math.random()*ids.length)];return}
  try{
    if(order)await api('orders/'+order,'PUT',{status});
    else if(del){if(!confirm('Delete this listing?'))return;await api('listings/'+del,'DELETE')}
    else if(t.id==='out'){await api('logout','POST');location.hash='home'}
    else return;
    render();
  }catch(x){say(x.message)}
});
addEventListener('hashchange',render);render();
