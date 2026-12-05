import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHmac} from 'node:crypto';
import {courses,languages} from './curriculum.mjs';
import {explanationLanguages} from './locale.mjs';
import {localizeCourse} from './localized-curriculum.mjs';
import {dialogueLines} from './dialogues.mjs';
import {practiceCopy} from './practice-copy.mjs';
import {freshState,practiceCards,topics,updatePractice,suggestedTopic,streak} from './practice-state.mjs';
import {targetRoute} from './language-route.mjs';
import {createTutor} from './tutor.mjs';
import {createBilling} from './billing.mjs';
import {createAssessment} from './speech-assessment.mjs';
import {placementQuestions,assessPlacement} from './placement.mjs';

test('all course and explanation pairs supply dialogue, vocabulary and topic materials',()=>{
  for(const {id} of languages) for(const locale of Object.keys(explanationLanguages)){
    const cards=practiceCards(courses.filter(c=>c.language===id).map(c=>localizeCourse(c,locale)));
    for(const topic of topics){
      const deck=cards.filter(c=>c.topic===topic);
      assert.equal(deck.length,4);
      assert.ok(deck.every(c=>c.text && c.meaning));
      for(const lang of [id,locale])assert.equal(dialogueLines(lang,topic).filter(Boolean).length,2);
    }
    assert.ok(Object.keys(practiceCopy.en).every(k=>practiceCopy[locale][k]));
  }
});
test('switching targets retains mode, topic, shared languages and equivalent lesson',()=>{
  const url=new URL(targetRoute('/practice','?language=zh&topic=cafe&mode=sentence&ui=ru&from=en','ja'),'https://example.test');
  assert.equal(url.pathname,'/practice');assert.equal(url.searchParams.get('from'),'en');
  assert.equal(url.searchParams.get('mode'),'sentence');assert.equal(url.searchParams.get('topic'),'cafe');
  assert.equal(targetRoute('/courses','?lesson=zh-greetings','ja',{ja:'ja-greetings'}),'/courses?lesson=ja-greetings&language=ja');
  assert.equal(targetRoute('/courses','?lesson=letters','en'),'/courses?language=en');
  assert.equal(targetRoute('/studio','?language=en','fr'),'/studio?language=fr');
});
test('six-question placement exercises have valid grading and no public answer keys in every pair',()=>{
  for(const {id} of languages)for(const locale of Object.keys(explanationLanguages)){
    const questions=placementQuestions(id,locale);
    assert.equal(questions.length,6);
    assert.ok(questions.every(q=>!('answer' in q) && q.prompt && q.options.length>1));
    assert.equal(assessPlacement(id,locale,questions.map(()=>99)),null);
    assert.equal(assessPlacement(id,locale,questions.map(()=>0)).total,6);
  }
});
test('review scheduling, notebook, streak and adaptive path remain isolated and replay-safe',()=>{
  const allowed=new Set(['a']),now=new Date(2026,4,5,12).getTime();
  const event={id:'evt-00001',type:'recall',card:'a',known:true};
  const state=updatePractice(freshState(),event,allowed,now);
  assert.equal(state.cards.a.due,now+86400000);
  assert.deepEqual(updatePractice(state,event,allowed,now+5000),state);
  assert.throws(()=>updatePractice(state,{...event,id:'evt-00002',card:'b'},allowed));
  const next=updatePractice(state,{id:'evt-00003',type:'profile',goal:'work',level:'intermediate'},allowed);
  assert.equal(suggestedTopic(next),'work');
  const item={id:'evt-00004',type:'session',mode:'sentence',topic:'work',seconds:20,items:4,score:1};
  const weak=updatePractice(next,item,allowed,now);
  assert.equal(suggestedTopic(weak),'work');
  const after=updatePractice(weak,{...item,id:'evt-00005',score:4},allowed,now+86400000);
  assert.equal(suggestedTopic(after),'schedule');
  assert.equal(streak(after.sessions,new Date(now+86400000)),2);
  assert.equal(freshState().sessions.length,0);
});
test('tutor contract, target and explanation, disabled service, authentication, image and daily budget',async()=>{
  const db=new DatabaseSync(':memory:');
  try{
    const payload={mode:'debate',language:'ja',explanation:'ru',level:'advanced',topic:'work',turns:[{role:'user',text:'こんにちは'}]};
    const turn={reply:'こんにちは',translation:'Здравствуйте',feedback:'Верно'};
    const calls=[];
    const service=createTutor(db,{OPENAI_API_KEY:'test',TUTOR_DAILY_REQUESTS:2},async(url,options)=>{
      calls.push(JSON.parse(options.body));return Response.json({output:[{content:[{type:'output_text',text:JSON.stringify(turn)}]}]});
    });
    assert.equal((await createTutor(db,{}).reply(null,payload)).status,503);
    assert.equal((await service.reply(null,payload)).status,401);
    assert.equal((await service.reply({id:1},{...payload,mode:'photo'})).status,400);
    assert.deepEqual((await service.reply({id:1},payload)).turn,turn);
    assert.match(calls[0].instructions,/Target language: ja/);assert.match(calls[0].instructions,/Feedback language: ru/);
    assert.equal(calls[0].store,false);
    await service.reply({id:1},{...payload,mode:'photo',image:'data:image/jpeg;base64,/9j/AAAA'});
    assert.equal(calls[1].input.at(-1).content[1].type,'input_image');
    assert.equal((await service.reply({id:2},payload)).status,429);
  }finally{db.close();}
});
test('subscription is granted only after a signed notification and a paid provider invoice',async()=>{
  const db=new DatabaseSync(':memory:');
  try{
    db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY);INSERT INTO users VALUES(1);CREATE TABLE plans(id TEXT,cents INTEGER);INSERT INTO plans VALUES('PREMIUM',999)");
    const env={BILLING_ENABLED:'1',STRIPE_SECRET_KEY:'test',STRIPE_WEBHOOK_SECRET:'test-secret',APP_ORIGIN:'https://example.test'};
    const user={id:1,email:'a@example.test'};
    let order,paid=false;
    const service=createBilling(db,env,async(url,options)=>{
      if(url.includes('/checkout/')){
        order=new URLSearchParams(options.body).get('client_reference_id');
        return Response.json({url:'https://checkout.stripe.com/c/test'});
      }
      return Response.json({metadata:{order},customer:'cus_test',status:'active',latest_invoice:{status:paid?'paid':'open'},items:{data:[{quantity:1,current_period_end:Math.floor(Date.now()/1000)+3600,price:{currency:'usd',unit_amount:999,recurring:{interval:'month'}}}]}});
    });
    assert.equal((await service.checkout(user,'PREMIUM')).status,200);assert.equal(service.plan(user),'FREE');
    const submit=async id=>{
      const raw=Buffer.from(JSON.stringify({id,type:'invoice.paid',data:{object:{subscription:'sub_test'}}}));
      const stamp=Math.floor(Date.now()/1000);
      const sig=createHmac('sha256','test-secret').update(stamp+'.').update(raw).digest('hex');
      assert.equal((await service.webhook(raw,'invalid')).status,400);
      return service.webhook(raw,'t='+stamp+',v1='+sig);
    };
    assert.equal((await submit('evt_one')).status,200);assert.equal(service.plan(user),'FREE');
    paid=true;assert.equal((await submit('evt_two')).status,200);assert.equal(service.plan(user),'PREMIUM');
    await submit('evt_two');assert.equal(db.prepare('SELECT COUNT(*) n FROM billing_events').get().n,2);
  }finally{db.close();}
});
test('speech assessment accepts bounded PCM for a catalog phrase and returns measured provider scores',async()=>{
  const db=new DatabaseSync(':memory:');
  try{
    const wav=Buffer.alloc(3244);wav.write('RIFF');wav.writeUInt32LE(3236,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);
    wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(16000,24);wav.writeUInt32LE(32000,28);wav.writeUInt16LE(2,32);
    wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(3200,40);
    let reference;
    const service=createAssessment(db,{SPEECH_ASSESSMENT_KEY:'test',SPEECH_ASSESSMENT_REGION:'eastus',SPEECH_ASSESSMENT_DAILY_REQUESTS:1},async(url,opts)=>{
      reference=JSON.parse(Buffer.from(opts.headers['Pronunciation-Assessment'],'base64'));
      return Response.json({RecognitionStatus:'Success',NBest:[{PronScore:82,AccuracyScore:81,Words:[{Word:'hello',AccuracyScore:81}]}]});
    });
    assert.equal((await service.assess(null,'en-greetings',0,wav)).status,401);
    assert.equal((await service.assess({id:1},'en-greetings',0,Buffer.alloc(44))).status,400);
    const r=await service.assess({id:1},'en-greetings',0,wav);
    assert.equal(r.status,200);assert.equal(r.scores.score,82);assert.equal(reference.ReferenceText,'Hello');
    assert.equal((await service.assess({id:1},'en-greetings',0,wav)).status,429);
  }finally{db.close();}
});
