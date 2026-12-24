const {spawn}=require('node:child_process'),assert=require('node:assert');
const s=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'3999',DB_FILE:':memory:',SEED:'true'}});
function client(){let c='';return async(p,m='GET',b)=>{const r=await fetch('http://localhost:3999/api/'+p,{method:m,headers:{'Content-Type':'application/json',cookie:c},body:b&&JSON.stringify(b)});c=r.headers.get('set-cookie')?.split(';')[0]??c;return [r.status,await r.json()]}}
s.stdout.once('data',async()=>{try{
  const a=client(),p=client(),x=client(),base={password:'test-pass-123',city:'Pune'};
  assert.equal((await a('register','POST',{...base,name:'A',email:'a@t.co'}))[0],200);
  assert.equal((await p('register','POST',{...base,name:'P',email:'p@t.co',role:'partner',business:'P Foods'}))[0],200);
  assert.equal((await x('register','POST',{...base,name:'X',email:'x@t.co',role:'partner',business:'X'}))[0],200);
  assert.equal((await a('login','POST',{email:'a@t.co',password:'wrong'}))[0],401);
  assert.equal((await a('login','POST',{email:'a@t.co',password:base.password}))[0],200);
  const item={title:'Idli pack',description:'Fresh',category:'Meals',city:'Pune',price:40,quantity:3,hours:2};
  assert.equal((await a('listings','POST',item))[0],403);
  assert.equal((await p('listings','POST',item))[0],200);
  const [,[l]]=await a('listings?q=idli&city=pune&category=Meals');assert.equal(l.title,'Idli pack');
  assert.equal((await x('listings/'+l.id,'PUT',item))[0],404);
  assert.equal((await p('listings/'+l.id,'PUT',{...item,price:45}))[0],200);
  assert.equal((await a('orders','POST',{listing_id:l.id,qty:9}))[0],409);
  assert.equal((await a('orders','POST',{listing_id:l.id,qty:2}))[0],200);
  const [,[o]]=await a('orders');assert.equal(o.total,90);
  assert.equal((await x('orders/'+o.id,'PUT',{status:'ready'}))[0],404);
  assert.equal((await a('orders/'+o.id,'PUT',{status:'cancelled'}))[0],200);
  assert.equal((await a('listings/'+l.id))[1].quantity,3);
  assert.equal((await p('listings/'+l.id,'DELETE',{}))[0],200);
  assert.equal((await a('listings/'+l.id))[0],404);
  console.log('All API tests passed');
}catch(e){console.error(e);process.exitCode=1}finally{s.kill()}});
