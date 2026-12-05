import {createHmac,randomUUID,timingSafeEqual} from 'node:crypto';

export function validSignature(raw,header,secret,now=Date.now()){
  if(!secret || typeof header!=='string') return false;
  const parts=header.split(',').map(v=>v.trim());
  const stamp=parts.find(v=>v.startsWith('t='))?.slice(2);
  if(!/^\d{1,12}$/.test(stamp || '') || Math.abs(now/1000-Number(stamp))>300)return false;
  const expected=createHmac('sha256',secret).update(stamp+'.').update(raw).digest();
  return parts.filter(p=>p.startsWith('v1=')).some(p=>{
    const hex=p.slice(3);
    return /^[0-9a-f]{64}$/i.test(hex) && timingSafeEqual(Buffer.from(hex,'hex'),expected);
  });
}
export function createBilling(db,env=process.env,request=globalThis.fetch){
  const secret=env.STRIPE_SECRET_KEY, signing=env.STRIPE_WEBHOOK_SECRET;
  const origin=env.APP_ORIGIN;
  const enabled=Boolean(env.BILLING_ENABLED==='1' && /^https:\/\//.test(origin || '') && secret && signing);
  db.exec(`CREATE TABLE IF NOT EXISTS billing_orders(id TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),plan TEXT NOT NULL,cents INTEGER NOT NULL,created INTEGER NOT NULL,subscription TEXT UNIQUE,customer TEXT,status TEXT NOT NULL DEFAULT 'pending',until_ms INTEGER NOT NULL DEFAULT 0);
  CREATE INDEX IF NOT EXISTS billing_user ON billing_orders(user_id,created);
  CREATE TABLE IF NOT EXISTS billing_events(id TEXT PRIMARY KEY,received INTEGER NOT NULL);`);
  const active=db.prepare("SELECT * FROM billing_orders WHERE user_id=? AND status='active' AND until_ms>? ORDER BY until_ms DESC LIMIT 1");
  const byId=db.prepare('SELECT * FROM billing_orders WHERE id=?');
  const plan=user=>user?active.get(user.id,Date.now())?.plan || 'FREE':'FREE';
  async function stripe(path,form,id){
    const headers={Authorization:'Bearer '+secret};
    if(form)headers['Content-Type']='application/x-www-form-urlencoded';
    if(id)headers['Idempotency-Key']=id;
    const res=await request('https://api.stripe.com/v1/'+path,{method:form?'POST':'GET',headers,body:form?new URLSearchParams(form):undefined,redirect:'error',signal:AbortSignal.timeout(12000)});
    if(!res.ok)throw Error('stripe');
    return res.json();
  }
  async function checkout(user,requested){
    if(!user)return {status:401,error:'login'};
    if(!enabled)return {status:503,error:'billing'};
    if(!['PREMIUM','PRO'].includes(requested))return {status:400,error:'plan'};
    const now=Date.now();
    if(active.get(user.id,now)) return portal(user);
    const {cents}=db.prepare('SELECT cents FROM plans WHERE id=?').get(requested);
    if(!cents)return {status:400,error:'price'};
    // A repeated checkout reopens the same provider session throughout its lifetime.
    let order=db.prepare("SELECT * FROM billing_orders WHERE user_id=? AND status='pending' AND created>? ORDER BY created DESC LIMIT 1").get(user.id,now-31*60000);
    if(order && (order.plan!==requested || order.cents!==cents))return {status:409,error:'pending_checkout'};
    if(!order){
      const id=randomUUID();
      db.prepare('INSERT INTO billing_orders(id,user_id,plan,cents,created) VALUES(?,?,?,?,?)').run(id,user.id,requested,cents,now);
      order=byId.get(id);
    }
    try{
      const session=await stripe('checkout/sessions',{mode:'subscription',customer_email:user.email,client_reference_id:order.id,
        'subscription_data[metadata][order]':order.id,'line_items[0][quantity]':'1','line_items[0][price_data][currency]':'usd',
        'line_items[0][price_data][recurring][interval]':'month','line_items[0][price_data][unit_amount]':String(cents),
        'line_items[0][price_data][product_data][name]':'Dunyo Tili AI '+requested,
        expires_at:String(Math.floor(order.created/1000)+31*60),success_url:origin+'/plans',cancel_url:origin+'/plans'},'checkout-'+order.id);
      if(new URL(session.url).origin!=='https://checkout.stripe.com')throw Error('url');
      return {status:200,url:session.url};
    }catch{return {status:503,error:'billing_provider'};}
  }
  async function portal(user){
    if(!enabled || !user)return {status:user?503:401,error:user?'billing':'login'};
    const order=db.prepare('SELECT customer FROM billing_orders WHERE user_id=? AND customer IS NOT NULL ORDER BY created DESC LIMIT 1').get(user.id);
    if(!order)return {status:400,error:'plan'};
    try{
      const session=await stripe('billing_portal/sessions',{customer:order.customer,return_url:origin+'/plans'});
      if(new URL(session.url).origin!=='https://billing.stripe.com')throw Error('url');
      return {status:200,url:session.url};
    }catch{return {status:503,error:'billing_provider'};}
  }
  async function webhook(raw,signature){
    if(!enabled || !validSignature(raw,signature,signing))return {status:400};
    let event;
    try{event=JSON.parse(raw);}catch{return {status:400};}
    if(typeof event?.id!=='string' || !event.data?.object)return {status:400};
    const seen=db.prepare('SELECT 1 FROM billing_events WHERE id=?');
    if(seen.get(event.id))return {status:200};
    const object=event.data.object;
    let sub;
    if(event.type==='checkout.session.completed' || event.type==='checkout.session.async_payment_succeeded')sub=object.subscription;
    else if(['invoice.paid','invoice.payment_failed'].includes(event.type))sub=object.subscription || object.parent?.subscription_details?.subscription;
    else if(['customer.subscription.updated','customer.subscription.deleted'].includes(event.type))sub=object.id;
    if(typeof sub!=='string' || !/^sub_[a-zA-Z0-9]+$/.test(sub))return {status:200};
    try{
      // Re-read the canonical provider state when a signed event arrives out of order.
      const subscription=await stripe('subscriptions/'+sub+'?expand%5B%5D=latest_invoice');
      const order=byId.get(subscription.metadata?.order || '');
      if(!order || (order.subscription && order.subscription!==sub))return {status:200};
      const items=subscription.items?.data || [],item=items[0];
      const price=item?.price;
      if(items.length!==1 || price?.unit_amount!==order.cents || price.currency!=='usd' || price.recurring?.interval!=='month' || item.quantity!==1)return {status:200};
      const until=1000*(item.current_period_end || subscription.current_period_end || 0);
      const paid=subscription.status==='active' && subscription.latest_invoice?.status==='paid' && until>Date.now();
      db.exec('BEGIN IMMEDIATE');
      try{
        if(!seen.get(event.id)){
          db.prepare('UPDATE billing_orders SET customer=?,subscription=?,status=?,until_ms=? WHERE id=?').run(subscription.customer,sub,paid?'active':subscription.status==='active'?'unpaid':subscription.status,until,order.id);
          db.prepare('INSERT INTO billing_events VALUES(?,?)').run(event.id,Date.now());
        }
        db.exec('COMMIT');
      }catch(e){db.exec('ROLLBACK');throw e;}
      return {status:200};
    }catch{return {status:503};}
  }
  return {enabled,plan,checkout,portal,webhook};
}
