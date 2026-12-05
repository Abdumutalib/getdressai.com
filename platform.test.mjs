import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import {alphabet,lessons,grade,languages,courses} from './curriculum.mjs';
const base='http://127.0.0.1:44173';
let dir, module, env;
before(async()=>{
  dir=await mkdtemp(join(tmpdir(),'quran-test-'));
  env={...process.env,DB_PATH:join(dir,'db.sqlite')};
  process.env.DB_PATH=env.DB_PATH;
  module=await import('./server.mjs');
});
after(async()=>{
  module?.closeDatabase();
  if(dir)await rm(dir,{recursive:true,force:true});
});
async function fetch(url, options={}) {
  const req=Readable.from(options.body ? [Buffer.from(options.body)] : []);
  Object.assign(req,{url:new URL(url).pathname+new URL(url).search,method:options.method || 'GET',headers:{host:new URL(url).host,...options.headers},socket:{remoteAddress:'127.0.0.1'}});
  const headers=new Headers();
  let status, body;
  await module.handler(req,{
    setHeader(key,value){headers.set(key,value);},
    writeHead(code,values){status=code;for(const [key,value] of Object.entries(values))headers.set(key,value);},
    end(value){body=value;}
  });
  return new Response(body,{headers,status});
}
async function post(path,data,cookie='',origin=base){
  return fetch(base+'/api/'+path,{method:'POST',headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify(data)});
}
function session(res){return res.headers.get('set-cookie').split(';')[0];}
test('course-specific practice persists per account across logins and language switches',async()=>{
  const creds={email:'trainer@example.test',password:'a-trainer-test-password'};
  const cookie=session(await post('register',creds));
  const event={type:'bookmark',id:'bookmark-test',card:'zh-scenario-cafe-phrases:0',saved:true};
  assert.equal((await post('practice',{language:'zh',event})).status,401);
  assert.equal((await post('practice',{language:'ja',event},cookie)).status,400);
  assert.equal((await post('practice',{language:'zh',event},cookie)).status,200);
  const second=session(await post('login',creds));
  const get=async lang=>(await (await fetch(base+'/api/practice?language='+lang,{headers:{cookie:second}})).json()).state;
  assert.equal((await get('zh')).cards[event.card].saved,true);
  assert.deepEqual((await get('ja')).cards,{});
  assert.equal((await (await fetch(base+'/api/practice?language=zh')).json()).state.cards[event.card],undefined);
});
test('Curriculum has 28 distinct letters and rejects invalid submissions',()=>{
  assert.equal(new Set(alphabet.map(a=>a.letter)).size,28);
  assert.equal(grade(lessons[0],[-1,2,0]),null);
  assert.equal(grade(lessons[0],[1,2,0]).score,3);
});
test('All six app routes serve HTML and security headers',async()=>{
  for(const route of ['/','/courses','/studio','/dashboard','/plans','/admin']){
    const res=await fetch(base+route);
    assert.equal(res.status,200);
    assert.equal(res.headers.get('x-content-type-options'),'nosniff');
    assert.match(await res.text(),/Дунё тили AI/);
  }
});
test('Public catalog omits answers and guest quiz works',async()=>{
  const catalog=await (await fetch(base+'/api/catalog')).json();
  assert.equal(catalog.courses[0].lessons[0].questions[0].answer,undefined);
  assert.equal((await (await post('grade',{lesson:'letters',answers:[1,2,0]})).json()).score,3);
  assert.equal((await post('grade',{lesson:'letters',answers:[99,2,0]})).status,400);
});
test('Registration, login, progress, role boundaries, price and logout',async()=>{
  const creds={email:'learner@example.test',password:'a-long-test-password'};
  assert.equal((await post('register',creds,'','https://other.example')).status,403);
  const register=await post('register',creds);
  assert.equal(register.status,200);
  assert.match(register.headers.get('set-cookie'),/HttpOnly/);
  const cookie=session(register);
  assert.equal((await post('register',creds)).status,409);
  assert.equal((await post('login',{...creds,password:'a-different-password'})).status,401);
  assert.equal((await post('admin/price',{plan:'PRO',cents:1099},cookie)).status,403);
  assert.equal((await post('goal',{goal:15},cookie)).status,200);
  await post('grade',{lesson:'letters',answers:[1,2,0]},cookie);
  await post('grade',{lesson:'letters',answers:[0,0,2]},cookie);
  const me=await (await fetch(base+'/api/me',{headers:{cookie}})).json();
  assert.equal(me.user.goal,15);
  assert.equal(me.progress[0].score,3);
  assert.equal(spawnSync(process.execPath,['server.mjs','--promote',creds.email],{env}).status,0);
  assert.equal((await post('admin/price',{plan:'PRO',cents:1099},cookie)).status,200);
  const catalog=await (await fetch(base+'/api/catalog')).json();
  assert.equal(catalog.plans.find(p=>p.id==='PRO').cents,1099);
  assert.equal((await post('logout',{},cookie)).status,200);
  assert.equal((await (await fetch(base+'/api/me',{headers:{cookie}})).json()).user,null);
  assert.equal((await post('login',creds)).status,200);
});




test('Every advertised language opens an actual course and grades its own quiz',async()=>{
  assert.equal(languages.length,13);
  const catalog=await (await fetch(base+'/api/catalog')).json();
  const ids=new Set(lessons.map(lesson=>lesson.id));
  assert.equal(ids.size,lessons.length);
  assert.deepEqual(catalog.languages,languages);
  for(const language of languages){
    const course=courses.find(item=>item.language===language.id);
    const lesson=course.lessons[0];
    const answers=lesson.questions.map(question=>question.answer);
    const response=await post('grade',{lesson:lesson.id,answers});
    assert.equal(response.status,200,language.id);
    assert.equal((await response.json()).score,answers.length,language.id);
  }
});
test('Every lesson has valid questions and passes via the API with all correct answers',async()=>{
  assert.equal(lessons.length,783);
  for(const lesson of lessons){
    for(const [index,question] of lesson.questions.entries()){
      assert.ok(question.options[question.answer],lesson.id);
      assert.equal(new Set(question.options).size,question.options.length,lesson.id);
      if(lesson.id.match(/-(introductions|travel|clarification)$/)){
        assert.equal(question.options[question.answer],lesson.phrases[index].text,lesson.id);
      }
    }
    const answers=lesson.questions.map(question=>question.answer);
    const response=await post('grade',{lesson:lesson.id,answers});
    assert.equal(response.status,200,lesson.id);
    assert.equal((await response.json()).score,answers.length,lesson.id);
  }
});
test('Review scheduling, early retries, incorrect answers and user isolation',async()=>{
  const registration=await post('register',{email:'review@example.test',password:'another-long-password'});
  const cookie=session(registration);
  const lesson=lessons.find(lesson=>lesson.id==='en-travel');
  const answers=lesson.questions.map(q=>q.answer);
  const quiz=answers=>post('grade',{lesson:lesson.id,answers},cookie);
  const getProgress=async cookie=>(await (await fetch(base+'/api/me',{headers:{cookie}})).json()).progress;
  assert.equal((await quiz(answers)).status,200);
  const first=(await getProgress(cookie))[0];
  assert.ok(first.due>Date.now()+23*3600000);
  await quiz(answers);
  assert.equal((await getProgress(cookie))[0].due,first.due);
  await quiz(answers.map((answer,i)=>(answer+1)%lesson.questions[i].options.length));
  const afterError=(await getProgress(cookie))[0];
  assert.equal(afterError.score,answers.length);
  assert.ok(afterError.due<=Date.now());
  const another=session(await post('register',{email:'separate@example.test',password:'another-long-password'}));
  assert.deepEqual(await getProgress(another),[]);
});

test('Every language ends with a grammar, reading, writing and cumulative assessment',()=>{
  for(const language of languages){
    const sequence=courses.find(course=>course.id===language.id+'-foundation').lessons;
    const [grammar,reading,final]=sequence.slice(-3);
    assert.ok(grammar.phrases.length>=3,language.id);
    assert.equal(grammar.questions[0].options[grammar.questions[0].answer],grammar.phrases[0].text);
    assert.ok(reading.passage && reading.writingPrompt,language.id);
    assert.equal(final.passage,reading.passage);
    assert.ok(final.questions.length>grammar.questions.length+reading.questions.length,language.id);
    assert.match(final.id,/-foundation-final$/);
  }
});
test('Writing drafts belong to the signed-in learner and a writing lesson',async()=>{
  const lesson='en-time-final';
  const cookie=session(await post('register',{email:'writer@example.test',password:'another-long-password'}));
  const second=session(await post('register',{email:'other-writer@example.test',password:'another-long-password'}));
  const url=base+'/api/draft?lesson='+lesson;
  assert.equal((await fetch(url)).status,401);
  assert.equal((await post('draft',{lesson:'en-greetings',draft:'text'},cookie)).status,400);
  assert.equal((await post('draft',{lesson,draft:'x'.repeat(1401)},cookie)).status,400);
  assert.equal((await post('draft',{lesson,draft:'I work on Monday.'},cookie)).status,200);
  assert.equal((await (await fetch(url,{headers:{cookie}})).json()).draft,'I work on Monday.');
  assert.equal((await (await fetch(url,{headers:{cookie:second}})).json()).draft,'');
  await post('draft',{lesson,draft:'I study on Tuesday.'},cookie);
  assert.equal((await (await fetch(url,{headers:{cookie}})).json()).draft,'I study on Tuesday.');
});
test('Pronunciation endpoint validates lesson and sample without calling the provider',async()=>{
  assert.equal((await post('pronunciation',{lesson:'ar-reading-a1',index:0},'','https://other.example')).status,403);
  assert.equal((await post('pronunciation',{lesson:'unknown',index:0,text:'arbitrary text'})).status,400);
  assert.equal((await post('pronunciation',{lesson:'en-greetings',index:500})).status,400);
});

test('Each time module tests the matching translations across past and future',()=>{
  for(const {id} of languages){
    const module=courses.find(course=>course.id===id+'-time-practice');
    const [past,future,final]=module.lessons;
    const examples=[...past.phrases,...future.phrases];
    assert.ok(final.writingPrompt,id);
    assert.equal(final.questions.length,examples.length,id);
    for(const lesson of [past,future,final]){
      const phrases=lesson.phrases || examples;
      lesson.questions.forEach((question,index)=>{
        assert.equal(question.prompt,phrases[index].meaning,id);
        assert.equal(question.options[question.answer],phrases[index].text,id);
      });
    }
  }
});

test('Each language adds exactly 50 scenario lessons in ten five-skill modules',async()=>{
  const catalog=await (await fetch(base+'/api/catalog')).json();
  for(const {id} of languages){
    const modules=catalog.courses.filter(course=>course.language===id && course.id.includes('-scenario-'));
    assert.equal(modules.length,10,id);
    assert.equal(modules.flatMap(course=>course.lessons).length,50,id);
    for(const {lessons:[phrases,listening,reading,writing,review]} of modules){
      assert.equal(phrases.phrases.length,4);
      assert.equal(new Set(phrases.phrases.map(item=>item.text)).size,4);
      assert.deepEqual(listening.listening,phrases.phrases.map(item=>item.text));
      assert.deepEqual(listening.questions.map(q=>q.audioIndex).sort(),[0,1,2,3]);
      assert.ok(listening.questions.every(question=>question.optionLanguage==='uz-Cyrl' && !('answer' in question)));
      const listeningSource=lessons.find(item=>item.id===listening.id);
      for(const question of listeningSource.questions){
        assert.equal(question.options[question.answer],phrases.phrases[question.audioIndex].meaning);
      }
      assert.ok(reading.passage.includes(phrases.phrases[0].text));
      assert.ok(writing.writingPrompt);
      assert.ok(review.questions.some(question=>question.cue));
    }
  }
});

test('Browser language aliases and saved preference choose explanation language',async()=>{
  const {selectLocale}=await import('./locale.mjs');
  assert.equal(selectLocale(null,['en-US','zh-CN']),'en');
  assert.equal(selectLocale('ru',['en-US']),'ru');
  assert.equal(selectLocale(null,['nl-NL','pt-BR']),'pt');
  assert.equal(selectLocale(null,['nl-NL']),'en');
  assert.equal(selectLocale(null,['uz-Cyrl-UZ']),'uz');
  assert.equal(selectLocale(null,['uz-Latn-UZ']),'uz-Latn');
  assert.equal(selectLocale(null,['uz_Latn']),'uz-Latn');
});
test('Every localized course has complete instructions and exactly the choices accepted by grading',async()=>{
  const {explanationLanguages}=await import('./locale.mjs');
  const {learningCopy}=await import('./learning-copy.mjs');
  const original=new Map(lessons.map(lesson=>[lesson.id,lesson]));
  for(const locale of Object.keys(explanationLanguages)){
    for(const key of Object.keys(learningCopy.en)) assert.ok(learningCopy[locale][key],locale+' '+key);
    for(const language of languages){
      const response=await fetch(base+'/api/catalog?locale='+locale+'&language='+language.id);
      assert.equal(response.status,200);
      const catalog=await response.json();
      assert.equal(catalog.locale,locale);
      assert.ok(catalog.courses.length);
      for(const course of catalog.courses){
        assert.equal(course.language,language.id);
        assert.ok(course.title && course.description);
        for(const lesson of course.lessons){
          const source=original.get(lesson.id);
          assert.ok(lesson.title && lesson.intro,lesson.id);
          assert.deepEqual(lesson.listening,source.listening);
          assert.equal(lesson.passage,source.passage);
          assert.deepEqual(lesson.phrases?.map(p=>p.text),source.phrases?.map(p=>p.text));
          for(const phrase of lesson.phrases || []) assert.ok(phrase.meaning);
          assert.equal(lesson.questions.length,source.questions.length);
          for(const [i,q] of lesson.questions.entries()){
            assert.ok(q.prompt && !q.prompt.includes('undefined'),lesson.id);
            assert.equal(Object.hasOwn(q,'answer'),false);
            assert.equal(q.options.length,source.questions[i].options.length,lesson.id);
            assert.equal(new Set(q.options).size,q.options.length,lesson.id);
            assert.ok(q.options.every(o=>typeof o==='string' && o.length));
            if(!q.optionLanguage) assert.deepEqual(q.options,source.questions[i].options,lesson.id);
          }
        }
      }
    }
  }
});
test('English Chinese course starts at greetings and its reading quiz accepts every displayed option',async()=>{
  const get=async query=>(await fetch(base+'/api/catalog?locale=en-US&'+query)).json();
  const list=await get('view=languages');
  const auto=await fetch(base+'/api/catalog?view=languages',{headers:{'accept-language':'ja;q=0.2,en-US;q=0.9,ru;q=0'}});
  assert.equal((await auto.json()).locale,'en');
  const absent=await fetch(base+'/api/catalog?view=languages');
  assert.equal((await absent.json()).locale,'uz');
  assert.equal(list.languages.length,13);
  assert.deepEqual(list.courses,[]);
  const {courses}=await get('lesson=zh-greetings');
  assert.ok(courses.every(c=>c.language==='zh'));
  const first=courses[0].lessons[0];
  assert.equal(first.title,'Greetings and courtesy');
  assert.deepEqual(first.phrases[0],{text:'你好',meaning:'Hello'});
  const reading=courses.find(c=>c.id==='zh-scenario-cafe').lessons[2];
  assert.equal(reading.questions[0].prompt,'How does the customer want their tea?');
  assert.equal(reading.questions[0].options[0],'Without sugar');
  for(const [i,q] of reading.questions.entries()){
    const source=lessons.find(l=>l.id===reading.id);
    for(const [j] of q.options.entries()){
      const answers=source.questions.map(q=>q.answer);
      answers[i]=j;
      const response=await post('grade',{lesson:reading.id,answers});
      assert.equal(response.status,200);
      assert.equal((await response.json()).results[i],j===source.questions[i].answer);
    }
  }
  for(const query of ['language=missing','lesson=unknown'])
    assert.equal((await fetch(base+'/api/catalog?'+query)).status,404);
});
test('Active language persists for its account and rejects unavailable languages',async()=>{
  const credentials={email:'languages@example.test',password:'a-long-test-password'};
  const cookie=session(await post('register',credentials));
  assert.equal((await post('target',{language:'zh'})).status,401);
  assert.equal((await post('target',{language:'zh'},cookie)).status,200);
  assert.equal((await post('target',{language:'missing'},cookie)).status,400);
  const second=session(await post('login',credentials));
  const me=async cookie=>(await (await fetch(base+'/api/me',{headers:{cookie}})).json()).user;
  assert.equal((await me(second)).target_language,'zh');
  const other=session(await post('register',{...credentials,email:'lang2@example.test'}));
  assert.equal((await me(other)).target_language,null);
});
test('All explanation languages localize scenario courses without changing target speech or quiz grading',async()=>{
  const {explanationLanguages}=await import('./locale.mjs');
  const {localizeScenario}=await import('./scenarios.mjs');
  const scenarios=courses.filter(course=>course.id.includes('-scenario-'));
  for(const locale of Object.keys(explanationLanguages)){
    for(const course of scenarios){
      const local=localizeScenario(course,locale);
      assert.equal(local.language,course.language);
      for(const [index,lesson] of local.lessons.entries()){
        const original=course.lessons[index];
        assert.equal(lesson.id,original.id);
        assert.deepEqual(lesson.listening,original.listening);
        assert.deepEqual(lesson.phrases?.map(phrase=>phrase.text),original.phrases?.map(phrase=>phrase.text));
        assert.deepEqual(lesson.questions.map(q=>q.answer),original.questions.map(q=>q.answer));
        assert.ok(lesson.questions.every(q=>q.options.every(value=>typeof value==='string' && value)));
      }
    }
  }
  const english=await (await fetch(base+'/api/catalog?locale=en-US')).json();
  const chinese=english.courses.find(course=>course.id==='zh-scenario-cafe');
  const [phrase,listening]=chinese.lessons;
  assert.equal(chinese.title,'At a café');
  assert.equal(phrase.phrases[0].meaning,"I'd like to order tea.");
  assert.equal(phrase.phrases[0].text,'我想点一杯茶。');
  assert.equal(listening.questions[0].optionLanguage,'en');
  assert.equal(listening.listening[2],'可以把账单拿来吗？');
  assert.ok(!('answer' in listening.questions[0]));
  const source=lessons.find(item=>item.id===listening.id);
  assert.equal((await (await post('grade',{lesson:source.id,answers:source.questions.map(q=>q.answer)})).json()).score,4);
});
