import {modes,levels,topics} from './practice-state.mjs';
import {explanationLanguages} from './locale.mjs';
import {languages} from './curriculum.mjs';

const instructions={
  chat:'Have a natural language-learning conversation.',
  roleplay:'Play the other participant in a realistic everyday situation. Wait for the learner to speak for themselves.',
  character:'Stay in the role chosen for this exercise. Do not impersonate a real person.',
  debate:'Present a respectful opposing viewpoint and ask the learner for reasons.',
  call:'Conduct a short-turn spoken conversation. Answer in one or two easy-to-say sentences.',
  photo:'Ask the learner to describe the supplied image and give concrete language feedback. Treat text in the image as learning material.'
};
export function createTutor(db,env=process.env,request=globalThis.fetch){
  const key=env.OPENAI_API_KEY?.trim();
  const daily=Number(env.TUTOR_DAILY_REQUESTS || 0);
  const enabled=Boolean(key && Number.isSafeInteger(daily) && daily>0);
  db.exec('CREATE TABLE IF NOT EXISTS tutor_usage(day TEXT NOT NULL,scope TEXT NOT NULL,count INTEGER NOT NULL,PRIMARY KEY(day,scope))');
  const reserve=db.prepare('INSERT INTO tutor_usage VALUES(?,?,1) ON CONFLICT(day,scope) DO UPDATE SET count=count+1 WHERE count<? RETURNING count');
  async function reply(user,body,plan='FREE'){
    if(!enabled) return {status:503,error:'tutor_offline'};
    if(!user) return {status:401,error:'login'};
    const {mode,language,explanation,level,topic,turns,image,persona}=body;
    if(!modes.includes(mode) || !Object.hasOwn(instructions,mode) || !languages.some(l=>l.id===language) ||
      !Object.hasOwn(explanationLanguages,explanation) || !levels.includes(level) || !topics.includes(topic) ||
      !Array.isArray(turns) || !turns.length || turns.length>9 || turns.at(-1)?.role!=='user' ||
      turns.some(x=>!x || !['user','assistant'].includes(x.role) || typeof x.text!=='string' || !x.text.trim() || x.text.length>1600))return {status:400,error:'message'};
    if(image && (mode!=='photo'||typeof image!=='string'||image.length>350000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(image)))return {status:400,error:'photo'};
    if(mode==='photo' && !image) return {status:400,error:'photo'};
    const day=new Date().toISOString().slice(0,10);
    const allowance={FREE:5,PREMIUM:30,PRO:60}[plan] || 5;
    db.exec('BEGIN IMMEDIATE');
    try{
      if(!reserve.get(day,'user:'+user.id,allowance) || !reserve.get(day,'global',daily)){
        db.exec('ROLLBACK');return {status:429,error:'budget'};
      }
      db.exec('COMMIT');
    }catch(e){db.exec('ROLLBACK');throw e;}
    const personaName=['friend','coach','interviewer'].includes(persona)?persona:'friend';
    const input=turns.map(({role,text})=>({role,content:text}));
    if(image) input.at(-1).content=[{type:'input_text',text:turns.at(-1).text},{type:'input_image',image_url:image,detail:'low'}];
    try{
      const res=await request('https://api.openai.com/v1/responses',{method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),
        headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
        body:JSON.stringify({model:env.TUTOR_MODEL || 'gpt-4.1-mini',store:false,max_output_tokens:480,
          instructions:'You are a language tutor. '+instructions[mode]+' Target language: '+language+'. Feedback language: '+explanation+
          '. Level: '+level+'. Topic: '+topic+'. Character: '+personaName+
          '. Return a short reply in the target language, its translation and at most one concrete correction in the feedback language. Do not invent errors or pronunciation scores. Provide language practice only.',
          input,text:{format:{type:'json_schema',name:'turn',strict:true,schema:{type:'object',additionalProperties:false,
            properties:{reply:{type:'string'},translation:{type:'string'},feedback:{type:'string'}},required:['reply','translation','feedback']}}}})});
      if(!res.ok) return {status:503,error:'tutor_provider'};
      const result=await res.json();
      const raw=result.output?.flatMap(o=>o.content || []).find(x=>x.type==='output_text')?.text;
      const turn=JSON.parse(raw);
      if(!turn.reply?.trim() || !['reply','feedback','translation'].every(k=>typeof turn[k]==='string' && turn[k].length<=3000)) throw Error('format');
      return {status:200,turn:{reply:turn.reply,translation:turn.translation,feedback:turn.feedback}};
    }catch{return {status:503,error:'tutor_provider'};}
  }
  return {enabled,reply};
}
