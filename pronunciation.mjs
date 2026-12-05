import {createHash} from 'node:crypto';
import {courses,languages} from './curriculum.mjs';
import {wordCards} from './words.mjs';

const model = 'eleven_multilingual_v2';
const supported = new Set('ar en ru tr es fr de zh ja ko it pt hi'.split(' '));
const maxAudioBytes = 2_000_000;
const examples = new Map(courses.flatMap(course => course.lessons.map(lesson => [
  lesson.id, {language:course.language, texts:lesson.listening || lesson.phrases?.map(phrase=>phrase.text) || (lesson.passage ? [lesson.passage] : lesson.examples || [])}
])));
for(const {id} of languages){
  for(const card of wordCards(id,'en')){
    if(!examples.has(card.lesson))examples.set(card.lesson,{language:id,texts:[]});
    examples.get(card.lesson).texts[card.index]=card.text;
  }
}

export function createPronunciation(db, env = process.env, request = globalThis.fetch) {
  const apiKey = env.ELEVENLABS_API_KEY?.trim();
  const voice = env.ELEVENLABS_VOICE_ID?.trim();
  const limit = Number(env.ELEVENLABS_DAILY_CHAR_LIMIT ?? 3000);
  const enabled = Boolean(apiKey && /^[a-zA-Z0-9]{10,64}$/.test(voice || '') && Number.isSafeInteger(limit) && limit>0);
  db.exec(`CREATE TABLE IF NOT EXISTS pronunciation_audio(id TEXT PRIMARY KEY, audio BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS pronunciation_usage(day TEXT PRIMARY KEY, characters INTEGER NOT NULL);`);
  const read = db.prepare('SELECT audio FROM pronunciation_audio WHERE id=?');
  const save = db.prepare('INSERT OR IGNORE INTO pronunciation_audio VALUES(?,?)');
  const reserve = db.prepare(`INSERT INTO pronunciation_usage VALUES(?,?)
    ON CONFLICT(day) DO UPDATE SET characters=characters+excluded.characters
    WHERE characters+excluded.characters<=? RETURNING characters`);
  const pending = new Map();

  async function generate(id, language, text) {
    const cost = [...text].length;
    const day = new Date().toISOString().slice(0,10);
    if(cost>limit || !reserve.get(day,cost,limit)) return {status:429,error:'speech_budget'};
    try {
      const response = await request('https://api.elevenlabs.io/v1/text-to-speech/'+voice+'?output_format=mp3_22050_32',{
        method:'POST', redirect:'error', signal:AbortSignal.timeout(12000),
        headers:{'xi-api-key':apiKey,'Content-Type':'application/json',Accept:'audio/mpeg'},
        body:JSON.stringify({text,model_id:model,language_code:language})
      });
      if(!response.ok || !response.headers.get('content-type')?.startsWith('audio/mpeg') || !response.body) {
        await response.body?.cancel();
        return {status:503,error:'speech_provider'};
      }
      const reader=response.body.getReader(), chunks=[];
      let bytes=0;
      for(;;){
        const {value,done}=await reader.read();
        if(done) break;
        bytes+=value.byteLength;
        if(bytes>maxAudioBytes){await reader.cancel();return {status:503,error:'speech_provider'};}
        chunks.push(value);
      }
      if(!bytes) return {status:503,error:'speech_provider'};
      const audio=Buffer.concat(chunks,bytes);
      save.run(id,audio);
      return {status:200,audio};
    } catch {
      return {status:503,error:'speech_provider'};
    }
  }

  return async (lesson, index) => {
    const entry=examples.get(lesson);
    const text=entry && Number.isSafeInteger(index) && index>=0 ? entry.texts[index] : undefined;
    if(!text) return {status:400,error:'speech_sample'};
    if(!enabled || !supported.has(entry.language)) return {status:503,error:'speech_unavailable'};
    const id=createHash('sha256').update(JSON.stringify([model,voice,entry.language,text])).digest('hex');
    const cached=read.get(id);
    if(cached) return {status:200,audio:Buffer.from(cached.audio)};
    if(!pending.has(id)){
      pending.set(id,generate(id,entry.language,text).finally(()=>pending.delete(id)));
    }
    return pending.get(id);
  };
}


