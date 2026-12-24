const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const db=new DatabaseSync(process.env.DB_FILE||'foodloop.db');
db.exec('PRAGMA foreign_keys=ON;'+fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8'));
const q=(s,...a)=>db.prepare(s).all(...a), one=(s,...a)=>db.prepare(s).get(...a), run=(s,...a)=>db.prepare(s).run(...a);
const fail=(status,message)=>{throw Object.assign(new Error(message),{status})};
const text=(v,label,max=100)=>(typeof v==='string'&&v.trim()&&v.trim().length<=max)?v.trim():fail(400,`${label} is required (up to ${max} characters).`);
const int=(v,label,min,max)=>(Number.isInteger(+v)&&v!==''&&+v>=min&&+v<=max)?+v:fail(400,`${label} must be a whole number from ${min} to ${max}.`);
const hash=(p,salt=crypto.randomBytes(16).toString('hex'))=>salt+':'+crypto.scryptSync(p,salt,32).toString('hex');
const check=(p,h)=>crypto.timingSafeEqual(Buffer.from(hash(p,h.split(':')[0])),Buffer.from(h));
function register(b){
  const email=text(b.email,'Email').toLowerCase(), role=b.role==='partner'?'partner':'customer';
  if(!/^\S+@\S+\.\S+$/.test(email))fail(400,'Enter a valid email address.');
  if(typeof b.password!=='string'||b.password.length<8||b.password.length>100)fail(400,'Password needs 8 to 100 characters.');
  const name=text(b.name,'Name'), city=text(b.city,'City'), business=role==='partner'?text(b.business,'Business name'):null;
  if(one('SELECT 1 FROM users WHERE email=?',email))fail(409,'That email is already registered.');
  const id=Number(run('INSERT INTO users(name,email,hash,role,city) VALUES(?,?,?,?,?)',name,email,hash(b.password),role,city).lastInsertRowid);
  if(business)run('INSERT INTO partners VALUES(?,?)',id,business);
  return id;
}
function listing(b){
  if(!one('SELECT 1 FROM categories WHERE name=?',String(b.category)))fail(400,'Choose a category.');
  const image=String(b.image||'').trim();
  if(image&&!/^https:\/\/\S{1,500}$/.test(image))fail(400,'Image must be an https:// link.');
  return [text(b.title,'Title'),text(b.description,'Description',500),b.category,text(b.city,'City'),
    int(b.price,'Price',0,100000),int(b.quantity,'Quantity',0,1000),Date.now()+int(b.hours,'Hours available',1,168)*36e5,image];
}
if(process.env.SEED!=='false'&&!one('SELECT 1 FROM users')){
  const rows=[['Green Bowl Kitchen','Hyderabad',[['Veg biryani box','Today’s lunch batch with raita.','Meals',80,8],['Fruit crate','Ripe bananas, papaya and guava.','Produce',60,5]]],
    ['Morning Crust Bakery','Bengaluru',[['Bread and bun bag','Baked this morning, mixed loaves and buns.','Bakery',70,10],['Mithai box','Assorted sweets from today’s counter.','Sweets',120,4]]]];
  rows.forEach(([business,city,items],i)=>{
    const id=register({name:business,business,city,role:'partner',email:`partner${i+1}@example.com`,password:crypto.randomBytes(12).toString('hex')});
    for(const [title,description,category,price,quantity] of items)
      run('INSERT INTO listings(partner_id,title,description,category,city,price,quantity,expires,image) VALUES(?,?,?,?,?,?,?,?,?)',id,...listing({title,description,category,city,price,quantity,hours:168}));
  });
}
const L='SELECT l.*,p.business FROM listings l JOIN partners p ON p.user_id=l.partner_id WHERE l.deleted=0';
const hits=new Map();
async function api(req,res,url){
  const m=req.method, p=url.pathname.slice(5).split('/'), id=+p[1];
  let b={};
  if(m!=='GET'){
    if(!String(req.headers['content-type']).startsWith('application/json'))fail(415,'Send JSON.');
    let raw='';for await(const c of req){raw+=c;if(raw.length>10000)fail(413,'Request too large.')}
    try{b=JSON.parse(raw||'{}')||{}}catch{fail(400,'Invalid JSON.')}
  }
  const token=/(?:^|; )sid=([a-f0-9]+)/.exec(req.headers.cookie||'')?.[1];
  const user=token&&one('SELECT u.id,u.name,u.email,u.role,u.city,p.business FROM sessions s JOIN users u ON u.id=s.user_id LEFT JOIN partners p ON p.user_id=u.id WHERE token=? AND expires>?',token,Date.now());
  const need=role=>{if(!user)fail(401,'Log in to continue.');if(role&&user.role!==role)fail(403,`Only ${role} accounts can do this.`)};
  const cookie=(v,age)=>res.setHeader('Set-Cookie',`sid=${v}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${process.env.NODE_ENV==='production'?'; Secure':''}`);
  if(m==='POST'&&(p[0]==='register'||p[0]==='login')){
    const ip=req.socket.remoteAddress, now=Date.now(), h=(hits.get(ip)||[]).filter(t=>now-t<60000);
    if(h.length>=30)fail(429,'Too many attempts. Wait a minute.');hits.set(ip,[...h,now]);
    let uid;
    if(p[0]==='register')uid=register(b);else{
      const u=one('SELECT * FROM users WHERE email=?',String(b.email).trim().toLowerCase());
      if(!u||!check(String(b.password).slice(0,100),u.hash))fail(401,'Email or password is incorrect.');uid=u.id;
    }
    const t=crypto.randomBytes(32).toString('hex');
    run('INSERT INTO sessions VALUES(?,?,?)',t,uid,now+6048e5);cookie(t,604800);return {ok:true};
  }
  if(p[0]==='logout'&&m==='POST'){run('DELETE FROM sessions WHERE token=?',token||'');cookie('',0);return {ok:true}}
  if(p[0]==='me'){
    if(m==='GET')return user||null;
    need();const name=text(b.name,'Name'),city=text(b.city,'City');
    run('UPDATE users SET name=?,city=? WHERE id=?',name,city,user.id);return {ok:true};
  }
  if(p[0]==='listings'){
    if(m==='GET'&&p[1])return one(L+' AND l.id=?',id)||fail(404,'Listing not found.');
    if(m==='GET'){
      const s=k=>url.searchParams.get(k)||'';
      return q(L+` AND quantity>0 AND expires>? AND instr(lower(title||' '||description||' '||business),lower(?))>0
        AND (?='' OR category=?) AND instr(lower(l.city),lower(?))>0 ORDER BY expires`,Date.now(),s('q'),s('category'),s('category'),s('city'));
    }
    need('partner');
    if(m==='POST'){run('INSERT INTO listings(partner_id,title,description,category,city,price,quantity,expires,image) VALUES(?,?,?,?,?,?,?,?,?)',user.id,...listing(b));return {ok:true}}
    if(!one('SELECT 1 FROM listings WHERE id=? AND partner_id=? AND deleted=0',id,user.id))fail(404,'Listing not found.');
    if(m==='PUT')run('UPDATE listings SET title=?,description=?,category=?,city=?,price=?,quantity=?,expires=?,image=? WHERE id=?',...listing(b),id);
    else if(m==='DELETE')run('UPDATE listings SET deleted=1 WHERE id=?',id);else fail(405,'Not allowed.');
    return {ok:true};
  }
  if(p[0]==='mine'){need('partner');return q(L+' AND partner_id=? ORDER BY l.id DESC',user.id)}
  if(p[0]==='orders'){
    need();
    if(m==='GET')return q(`SELECT o.*,l.title,p.business,u.name customer FROM orders o JOIN listings l ON l.id=o.listing_id
      JOIN partners p ON p.user_id=l.partner_id JOIN users u ON u.id=o.user_id WHERE ${user.role==='partner'?'l.partner_id':'o.user_id'}=? ORDER BY o.id DESC`,user.id);
    if(m==='POST'){
      need('customer');const qty=int(b.qty,'Quantity',1,20), lid=int(b.listing_id,'Listing',1,1e9);
      if(!run('UPDATE listings SET quantity=quantity-? WHERE id=? AND deleted=0 AND quantity>=? AND expires>?',qty,lid,qty,Date.now()).changes)fail(409,'Not enough left, or this listing has expired.');
      run('INSERT INTO orders(user_id,listing_id,qty,total,created) SELECT ?,id,?,price*?,? FROM listings WHERE id=?',user.id,qty,qty,Date.now(),lid);return {ok:true};
    }
    const o=one('SELECT o.*,l.partner_id FROM orders o JOIN listings l ON l.id=o.listing_id WHERE o.id=?',id);
    if(!o||(user.role==='partner'?o.partner_id:o.user_id)!==user.id)fail(404,'Order not found.');
    const next=user.role==='partner'?{reserved:['ready','cancelled'],ready:['collected','cancelled']}:{reserved:['cancelled']};
    if(!next[o.status]?.includes(b.status))fail(409,'That status change is not allowed.');
    run('UPDATE orders SET status=? WHERE id=?',b.status,id);
    if(b.status==='cancelled')run('UPDATE listings SET quantity=quantity+? WHERE id=?',o.qty,o.listing_id);
    return {ok:true};
  }
  fail(404,'Not found.');
}
const files={'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/styles.css':['styles.css','text/css']};
http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');
  try{
    const url=new URL(req.url,'http://x');
    if(url.pathname.startsWith('/api/')){const out=await api(req,res,url);res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(out))}
    const f=files[url.pathname];if(!f)fail(404,'Not found.');
    res.setHeader('Content-Type',f[1]+'; charset=utf-8');res.end(fs.readFileSync(path.join(__dirname,'public',f[0])));
  }catch(e){
    if(!e.status)console.error(e);
    res.statusCode=e.status||500;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({error:e.status?e.message:'Something went wrong. Try again.'}));
  }
}).listen(process.env.PORT||3000,()=>console.log('FoodLoop on http://localhost:'+(process.env.PORT||3000)));
