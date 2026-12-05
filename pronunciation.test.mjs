import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createPronunciation} from './pronunciation.mjs';

const config={ELEVENLABS_API_KEY:'test-key',ELEVENLABS_VOICE_ID:'JBFqnCBsd6RMkjVDRZzb',ELEVENLABS_DAILY_CHAR_LIMIT:'7'};
const mp3=()=>new Response(Buffer.from([0x49,0x44,0x33]),{headers:{'Content-Type':'audio/mpeg'}});

test('Pronunciation sends only the catalog phrase and caches repeat and concurrent requests',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  const sent=[];
  const play=createPronunciation(db,config,async (url,options)=>{
    sent.push({url,headers:options.headers,body:JSON.parse(options.body)});
    return mp3();
  });
  assert.equal((await play('en-greetings',-1)).status,400);
  assert.equal((await play('en-greetings','0')).status,400);
  const [first,second]=await Promise.all([play('en-greetings',0),play('en-greetings',0)]);
  assert.equal(first.status,200);
  assert.deepEqual(first.audio,second.audio);
  assert.deepEqual((await play('en-greetings',0)).audio,first.audio);
  assert.equal((await play('en-greetings',2)).status,429);
  assert.equal(sent.length,1);
  assert.match(sent[0].url,/^https:\/\/api\.elevenlabs\.io\/v1\/text-to-speech\//);
  assert.deepEqual(sent[0].body,{text:'Hello',model_id:'eleven_multilingual_v2',language_code:'en'});
  assert.equal(sent[0].headers['xi-api-key'],'test-key');
});
test('word pronunciation sends the indexed target word in the target language',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  const play=createPronunciation(db,config,async (_url,opts)=>{
    const body=JSON.parse(opts.body);
    assert.deepEqual([body.language_code,body.text],['zh','账单']);
    return mp3();
  });
  assert.equal((await play('zh-vocab-cafe',2)).status,200);
  assert.equal((await play('zh-vocab-cafe',3)).status,400);
});
test('Unavailable setup and malformed provider audio do not return playable responses',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  const unconfigured=createPronunciation(db,{},()=>assert.fail('unexpected network request'));
  assert.equal((await unconfigured('ar-reading-a1',0)).error,'speech_unavailable');
  const failed=createPronunciation(db,config,async ()=>new Response('bad audio'));
  assert.equal((await failed('en-greetings',0)).error,'speech_provider');
});
test('Scenario listening clip uses the same catalog sentence as its quiz index',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  const play=createPronunciation(db,{...config,ELEVENLABS_DAILY_CHAR_LIMIT:'1000'},async (_url,options)=>{
    const body=JSON.parse(options.body);
    assert.equal(body.language_code,'ja');
    assert.equal(body.text,'カードで払えますか？');
    return mp3();
  });
  assert.equal((await play('ja-scenario-cafe-listening',3)).status,200);
  assert.equal((await play('ja-scenario-cafe-listening',4)).status,400);
});
