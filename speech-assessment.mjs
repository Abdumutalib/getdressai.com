import {courses} from './curriculum.mjs';
const locales={ar:'ar-SA',en:'en-US',ru:'ru-RU',tr:'tr-TR',es:'es-ES',fr:'fr-FR',de:'de-DE',zh:'zh-CN',ja:'ja-JP',ko:'ko-KR',it:'it-IT',pt:'pt-BR',hi:'hi-IN'};
const lessons=new Map(courses.flatMap(c=>c.lessons.filter(l=>l.phrases).map(l=>[l.id,{language:c.language,phrases:l.phrases}])));
export function createAssessment(db,env=process.env,request=globalThis.fetch){
  const key=env.SPEECH_ASSESSMENT_KEY,region=env.SPEECH_ASSESSMENT_REGION;
  const cap=Number(env.SPEECH_ASSESSMENT_DAILY_REQUESTS || 0);
  const enabled=Boolean(key && /^[a-z0-9]{3,25}$/.test(region || '') && Number.isSafeInteger(cap) && cap>0);
  db.exec('CREATE TABLE IF NOT EXISTS assessment_usage(day TEXT PRIMARY KEY,count INTEGER NOT NULL)');
  const reserve=db.prepare('INSERT INTO assessment_usage VALUES(?,1) ON CONFLICT(day) DO UPDATE SET count=count+1 WHERE count<? RETURNING count');
  async function assess(user,id,index,wav){
    if(!enabled)return {status:503,error:'speech_unavailable'};
    if(!user)return {status:401,error:'login'};
    const lesson=lessons.get(id),phrase=lesson && Number.isInteger(index) && lesson.phrases[index]?.text;
    if(!phrase || wav.length<3244 || wav.length>480044 || wav.toString('ascii',0,4)!=='RIFF' || wav.toString('ascii',8,16)!=='WAVEfmt ' ||
      wav.readUInt32LE(4)!==wav.length-8 || wav.readUInt32LE(16)!==16 || wav.readUInt16LE(20)!==1 || wav.readUInt16LE(22)!==1 ||
      wav.readUInt32LE(24)!==16000 || wav.readUInt32LE(28)!==32000 || wav.readUInt16LE(32)!==2 || wav.readUInt16LE(34)!==16 ||
      wav.toString('ascii',36,40)!=='data' || wav.readUInt32LE(40)!==wav.length-44 || wav.length%2)return {status:400,error:'recording'};
    if(!reserve.get(new Date().toISOString().slice(0,10),cap))return {status:429,error:'budget'};
    try{
      const params=new URLSearchParams({language:locales[lesson.language],format:'detailed'});
      const response=await request('https://'+region+'.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?'+params,{
        method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),headers:{
          'Ocp-Apim-Subscription-Key':key,Accept:'application/json','Content-Type':'audio/wav; codecs=audio/pcm; samplerate=16000',
          'Pronunciation-Assessment':Buffer.from(JSON.stringify({ReferenceText:phrase,GradingSystem:'HundredMark',Granularity:'Word',Dimension:'Comprehensive',EnableMiscue:true})).toString('base64')
        },body:wav});
      if(!response.ok)return {status:503,error:'speech_provider'};
      const result=await response.json(),best=result.NBest?.[0];
      const metrics=best?.PronunciationAssessment || best;
      if(result.RecognitionStatus!=='Success' || !metrics || !Number.isFinite(metrics.PronScore))return {status:422,error:'recording'};
      const scores={};
      for(const [id,key] of Object.entries({score:'PronScore',accuracy:'AccuracyScore',fluency:'FluencyScore',completeness:'CompletenessScore'})){
        const n=metrics[key];if(Number.isFinite(n) && n>=0 && n<=100)scores[id]=n;
      }
      if(scores.score===undefined)return {status:422,error:'recording'};
      return {status:200,scores,words:(best.Words || []).slice(0,100).map(w=>({text:String(w.Word || ''),score:w.PronunciationAssessment?.AccuracyScore ?? w.AccuracyScore})).filter(w=>w.text && Number.isFinite(w.score))};
    }catch{return {status:503,error:'speech_provider'};}
  }
  return {enabled,assess};
}
