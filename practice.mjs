import {dialogueLines} from './dialogues.mjs';
import {practiceCopy} from './practice-copy.mjs';
import {wordCards} from './words.mjs';
import {attachAssessment} from './speech-recorder.mjs';
import {freshState,goals,levels,modes,practiceCards,streak,suggestedTopic,topics,updatePractice} from './practice-state.mjs';

const normalized=(s,lang)=>s.normalize('NFKC').toLocaleLowerCase(lang).replace(/[\p{P}\p{Z}\p{S}]/gu,'');
const button=(name,label)=>'<button type="button" data-action="'+name+'">'+label+'</button>';
const options=(items,selected,label)=>items.map(id=>'<option value="'+id+'"'+(id===selected?' selected':'')+'>'+label(id)+'</option>').join('');
function dictation(control,field,language,status,t,done){
  const Recognition=window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!Recognition){control.hidden=true;return;}
  let recognition;
  control.onclick=()=>{
    if(recognition){recognition.stop();return;}
    recognition=new Recognition();
    recognition.lang=language;
    recognition.interimResults=false;
    recognition.onresult=e=>{field.value=e.results[0][0].transcript;field.dispatchEvent(new Event('input'));done?.();};
    recognition.onerror=()=>{status.textContent=t.microphone;};
    recognition.onend=()=>{recognition=null;control.textContent=t.speak;};
    try{recognition.start();control.textContent=t.stop;}catch{recognition=null;status.textContent=t.microphone;}
  };
  window.addEventListener('pagehide',()=>recognition?.abort(),{once:true});
}
async function photoData(file){
  if(!file || !['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>8_000_000) throw Error('JPEG / PNG / WebP · 8 MB');
  const bitmap=await createImageBitmap(file);
  try{
    const scale=Math.min(1,640/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
    const data=canvas.toDataURL('image/jpeg',0.65);
    if(data.length>350000) throw Error('JPEG · 250 KB');
    return data;
  }finally{bitmap.close();}
}

export async function practicePage({main,t,locale,explanation,courses,language,user,api,esc,storage,withLocale,languageLabel,pronunciationPlayer}){
  const phrases=practiceCards(courses),words=wordCards(language.id,explanation);
  const catalog=[...phrases,...words],allowed=new Set(catalog.map(c=>c.id));
  const key='training-v1:'+language.id;
  const initial=await api('practice?language='+language.id);
  let state=initial.state;
  function localState(){
    try{const data=JSON.parse(storage.get(key));if(data && Array.isArray(data.events) && Array.isArray(data.sessions) && data.cards) return data;}catch{}
    return null;
  }
  if(!user){
    state=localState() || freshState();
  }
  async function record(event){
    const entry={id:crypto.randomUUID(),...event};
    if(user) state=(await api('practice',{language:language.id,event:entry})).state;
    else{
      const save=()=>{
        state=updatePractice(localState() || state,entry,allowed);
        if(!storage.set(key,JSON.stringify(state)))throw Error(t.retry);
      };
      if(navigator.locks)await navigator.locks.request(key,save);else save();
    }
    refreshStats();
  }
  const query=new URLSearchParams(location.search);
  const mode=modes.includes(query.get('mode'))?query.get('mode'):'cards';
  const topic=topics.includes(query.get('topic'))?query.get('topic'):suggestedTopic(state);
  const topicCourse=id=>courses.find(c=>c.id===language.id+'-scenario-'+id);
  const topicTitle=id=>esc(topicCourse(id).title);
  const scoped=phrases.filter(c=>c.topic===topic);
  const topicWords=words.filter(c=>c.topic===topic);
  const timeFormatter=new Intl.DateTimeFormat(locale,{month:'short',day:'numeric'});
  function url(nextMode,nextTopic,deck=''){
    const params=new URLSearchParams({language:language.id,mode:nextMode,topic:nextTopic});
    if(deck) params.set('deck',deck);
    return withLocale('/practice?'+params);
  }
  // Canonicalise adaptive defaults so switching the target keeps the same activity.
  history.replaceState(null,'',url(mode,topic,query.get('deck') || ''));
  const review=catalog.filter(c=>state.cards[c.id]?.due>0 && state.cards[c.id].due<=Date.now());
  const saved=catalog.filter(c=>state.cards[c.id]?.saved);
  const deck=query.get('deck');
  const chosen=mode==='words'?topicWords:deck==='notebook'?saved:deck==='due'?review:scoped;
  const contentLang=language.id,dir=language.dir;
  const target=text=>'<span lang="'+contentLang+'" dir="'+dir+'">'+esc(text)+'</span>';
  const meaning=text=>'<span lang="'+explanation+'" dir="auto">'+esc(text)+'</span>';
  const link=(next,tag,label,deck='')=>'<a href="'+esc(url(next,tag,deck))+'">'+label+'</a>';
  main.innerHTML='<p><a href="'+esc(withLocale('/courses?language='+language.id))+'">'+t.back+'</a></p>'+
    '<h1>'+t.practice+' · '+esc(languageLabel(language))+'</h1>'+
    '<section class="practice-controls"><label>'+t.mode+'<select id="activity-mode">'+options(modes,mode,id=>t[id])+'</select></label>'+
    '<label>'+t.topic+'<select id="activity-topic">'+options(topics,topic,topicTitle)+'</select></label></section>'+
    '<section class="panel trainer"><h2>'+t[mode]+'</h2><div id="exercise"></div><p id="exercise-status" role="status"></p></section>'+
    '<details class="panel"><summary>'+t.guide+' · '+topicTitle(topic)+'</summary><dl class="phrases">'+[...topicWords,...scoped].map(c=>'<div><dt>'+target(c.text)+'</dt><dd>'+meaning(c.meaning)+'</dd></div>').join('')+'</dl></details>'+
    '<section class="panel"><h2>'+t.notebook+'</h2><div id="deck-links" class="row"></div></section>'+
    '<section class="panel"><h2>'+t.account+'</h2><div id="training-stats"></div>'+
    '<button type="button" id="placement">'+t.level+' · '+t.review+'</button><div id="placement-view"></div>'+
    '<form id="practice-profile" class="row"><label>'+t.level+'<select name="level">'+options(levels,state.level,id=>t[id])+'</select></label>'+
    '<label>'+t.goal+'<select name="goal">'+options(goals,state.goal,id=>t[id])+'</select></label><button>'+t.save+'</button><span role="status"></span></form>'+
    '<p>'+link(state.level==='beginner'?'cards':state.level==='intermediate'?'sentence':'dialogue',suggestedTopic(state),t.continue+' · '+topicTitle(suggestedTopic(state)))+'</p>'+
    '<div id="activity-history"></div></section>';
  function sessionResult(mode,score,items){
    if(mode==='podcast')return t.listen+' · '+items;
    return ['cards','words','sentence','dialogue'].includes(mode)?score+' / '+items:t.responses+' · '+items;
  }
  function refreshStats(){
    const n=Object.values(state.cards);
    main.querySelector('#deck-links').innerHTML=link('cards',topic,t.notebook+' ('+n.filter(c=>c.saved).length+')','notebook')+
      link('cards',topic,t.due+' ('+n.filter(c=>c.due>0 && c.due<=Date.now()).length+')','due')+link('cards',topic,t.allCards);
    const days=Array.from({length:7},(_,i)=>{const day=new Date();day.setDate(day.getDate()-6+i);return day;});
    const dayLabel=new Intl.DateTimeFormat(locale,{weekday:'short'});
    const counts=days.map(d=>state.sessions.filter(s=>new Date(s.time).toDateString()===d.toDateString()));
    const secs=state.sessions.reduce((sum,s)=>sum+s.seconds,0);
    main.querySelector('#training-stats').innerHTML='<p>'+t.sessions+' · <b>'+state.sessions.length+'</b>　'+t.streak+' · <b>'+streak(state.sessions)+'</b>　'+t.minutes+' · <b>'+Math.floor(secs/60)+'</b></p>'+
      '<div class="activity-week">'+days.map((d,i)=>'<div><span>'+esc(dayLabel.format(d))+'</span><b>'+counts[i].length+'</b></div>').join('')+'</div>'+
      (user?'<p>'+t.dailyGoal+' · '+Math.floor(counts[6].reduce((sum,s)=>sum+s.seconds,0)/60)+' / '+user.goal+' '+t.minutes+'</p>':'')+
      '<details><summary>'+t.achievements+'</summary><ul><li>'+t.sessions+' · '+Math.min(state.sessions.length,10)+' / 10</li><li>'+t.streak+' · '+Math.min(streak(state.sessions),7)+' / 7 '+t.days+'</li></ul></details>';
    main.querySelector('#activity-history').innerHTML=state.sessions.length?'<ul>'+state.sessions.slice(-5).reverse().map(s=>'<li>'+esc(timeFormatter.format(s.time))+' · '+t[s.mode]+' · '+topicTitle(s.topic)+' · '+
      sessionResult(s.mode,s.score,s.items)+
      (s.notes?.length?'<details><summary>'+t.responses+'</summary>'+s.notes.map(pair=>'<p>'+pair.map(target).join('<br>')+'</p>').join('')+'</details>':'')+'</li>').join('')+'</ul>':'';
  }
  refreshStats();
  const view=main.querySelector('#exercise'),status=main.querySelector('#exercise-status');
  const modeSelect=main.querySelector('#activity-mode'),topicSelect=main.querySelector('#activity-topic');
  modeSelect.onchange=topicSelect.onchange=()=>location.assign(url(modeSelect.value,topicSelect.value));
  const profile=main.querySelector('#practice-profile');
  main.querySelector('#placement').onclick=async e=>{
    const control=e.currentTarget,area=main.querySelector('#placement-view');
    control.disabled=true;
    try{
      const {questions}=await api('placement?'+new URLSearchParams({language:language.id,from:explanation}));
      area.innerHTML='<form>'+questions.map((q,i)=>'<fieldset><legend>'+esc(q.prompt)+'</legend>'+
        (q.passage?'<p>'+target(q.passage)+'</p>':'')+(q.cue?'<p>'+target(q.cue)+'</p>':'')+
        q.options.map((o,j)=>'<label><input type="radio" name="q'+i+'" value="'+j+'" required><span dir="auto" lang="'+esc(q.optionLanguage || language.id)+'">'+esc(o)+'</span></label>').join('')+'</fieldset>').join('')+
        '<button type="submit">'+t.check+'</button><p role="status"></p></form>';
      const form=area.querySelector('form');
      form.onsubmit=async event=>{
        event.preventDefault();const btn=form.querySelector('button');btn.disabled=true;
        try{
          const data=new FormData(form);
          const result=await api('placement',{language:language.id,from:explanation,answers:questions.map((_,i)=>Number(data.get('q'+i)))});
          profile.elements.level.value=result.level;
          form.querySelector('[role=status]').textContent=t.score+' · '+result.score+'/'+result.total+' · '+t.level+' · '+t[result.level];
        }catch(err){form.querySelector('[role=status]').textContent=err.message;}finally{btn.disabled=false;}
      };
    }catch(err){area.textContent=err.message;control.disabled=false;}
  };
  profile.onsubmit=async e=>{
    e.preventDefault();profile.querySelector('button').disabled=true;
    try{await record({type:'profile',level:profile.elements.level.value,goal:profile.elements.goal.value});location.assign(url(mode,suggestedTopic(state)));}
    catch(err){profile.querySelector('[role=status]').textContent=err.message;}
    finally{profile.querySelector('button').disabled=false;}
  };
  let index=0,score=0,attempts=0,started=performance.now(),elapsed=0;
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){elapsed+=performance.now()-started;}else started=performance.now();
  });
  function action(name,handler){
    const control=view.querySelector('[data-action="'+name+'"]');
    control.onclick=async()=>{
      control.disabled=true;
      try{await handler(control);}catch(e){status.textContent=e.message;}finally{control.disabled=false;}
    };
    return control;
  }
  const sessionId=crypto.randomUUID();
  const notes=[];
  async function finish(){
    if(!attempts) return;
    const seconds=Math.min(3600,Math.round((elapsed+(document.hidden?0:performance.now()-started))/1000));
    try{await record({id:sessionId,type:'session',mode,topic,seconds,items:attempts,score,notes:view.querySelector('[data-save-thread]')?.checked?notes.slice(-4).map(pair=>pair.map(s=>s.slice(0,200))):undefined});}
    catch(e){status.textContent=e.message;view.innerHTML=button('retry',t.retry);action('retry',finish);return;}
    closeRecorder?.();
    const result=sessionResult(mode,score,attempts);
    view.innerHTML='<p>'+t.complete+' · '+result+'</p><div class="row">'+
      link(['words','cards'].includes(mode)?'sentence':mode==='sentence'?'dialogue':'cards',suggestedTopic(state),t.continue)+link(mode,topic,t.retry)+'</div>';
    status.textContent=t.saved;
  }
  const audioContainer=document.createElement('div');
  status.after(audioContainer);
  const players=new Map();
  function play(card,options){
    for(const p of players.values())p.stop();
    if(!players.has(card.lesson))players.set(card.lesson,pronunciationPlayer(audioContainer,{id:card.lesson},language));
    return players.get(card.lesson).play(card.index,card.text,status,options);
  }
  function bookmark(card){
    const control=action('bookmark',async b=>{
      await record({type:'bookmark',card:card.id,saved:!state.cards[card.id]?.saved});
      b.setAttribute('aria-pressed',String(Boolean(state.cards[card.id]?.saved)));
      status.textContent=t.saved;
    });
    control.setAttribute('aria-pressed',String(Boolean(state.cards[card.id]?.saved)));
  }
  let closeRecorder;
  function exercise(){
    closeRecorder?.();
    const list=mode==='dialogue'?scoped.slice(0,2):chosen;
    const card=list[index];
    if(!card){
      view.innerHTML='<p>'+t.noResults+'</p>'+link('cards',topic,t.allCards);
      return;
    }
    status.textContent='';
    const counter='<p>'+String(index+1)+' / '+list.length+'</p>';
    if(mode==='cards'){
      view.innerHTML=counter+'<p class="practice-prompt">'+target(card.text)+'</p><p id="meaning" hidden>'+meaning(card.meaning)+'</p>'+
        '<div class="row">'+button('reveal',t.reveal)+button('play',t.listen)+button('bookmark',t.bookmark)+'</div>'+
        '<div id="rating" class="row" hidden>'+button('again',t.again)+button('known',t.known)+'</div>';
      action('reveal',b=>{view.querySelector('#meaning').hidden=false;view.querySelector('#rating').hidden=false;b.hidden=true;});
      for(const [name,known] of [['again',false],['known',true]])action(name,async()=>{
        view.querySelector('#rating').hidden=true;
        try{await record({type:'recall',card:card.id,known});}
        catch(e){view.querySelector('#rating').hidden=false;throw e;}
        attempts++;if(known)score++;index++;
        if(index===list.length)await finish();else exercise();
      });
    }else{
      const inDialogue=mode==='dialogue';
      const prompt=inDialogue?target(dialogueLines(language.id,topic)[index]):meaning(card.meaning);
      view.innerHTML=counter+'<p class="practice-prompt">'+prompt+'</p>'+
        (inDialogue?'<details><summary>'+t.translation+'</summary>'+meaning(dialogueLines(explanation,topic)[index])+'</details>':'')+
        '<form id="response"><label>'+t.answer+'<input name="response" dir="'+dir+'" lang="'+contentLang+'" maxlength="500" required autocomplete="off"></label>'+
        '<div class="row"><button type="submit">'+t.check+'</button>'+button('dictate',t.speak)+button('hint',t.tip)+'</div></form>'+
        '<p id="sample" hidden>'+target(card.text)+'</p><div class="row">'+button('play',t.listen)+button('bookmark',t.bookmark)+button('next',t.next)+'</div>';
      const input=view.querySelector('[name=response]'),next=view.querySelector('[data-action=next]');
      next.hidden=true;let checked=false;
      action('hint',()=>{view.querySelector('#sample').hidden=false;});
      dictation(view.querySelector('[data-action=dictate]'),input,language.id,status,t);
      view.querySelector('form').onsubmit=e=>{
        e.preventDefault();if(checked || !input.value.trim()) return;
        checked=true;input.readOnly=true;
        const correct=card.text.split(' / ').some(s=>normalized(s,contentLang)===normalized(input.value,contentLang));
        attempts++;if(correct)score++;
        status.textContent=correct?t.correct:t.example+' · '+card.text;
        view.querySelector('#sample').hidden=false;next.hidden=false;
        view.querySelector('button[type=submit]').disabled=true;
      };
      action('next',async()=>{index++;if(index===list.length)await finish();else exercise();});
    }
    action('play',()=>play(card));bookmark(card);
    if(mode==='sentence' && initial.assessment && user)closeRecorder=attachAssessment(view,card,t);
  }
  if(['cards','words','sentence','dialogue'].includes(mode)){exercise();return;}
  if(mode==='podcast'){
    const heard=new Set(state.listening?.[topic] || []);
    let line=Math.max(0,scoped.findIndex((_,i)=>!heard.has(i))),version=0,complete=false;
    view.innerHTML='<ol id="listening-transcript">'+scoped.map((card,i)=>
      '<li><button type="button" class="ghost" data-line="'+i+'">'+target(card.text)+'</button><div>'+meaning(card.meaning)+'</div></li>').join('')+
      '</ol><div class="row">'+button('play',t.listen)+button('stop',t.stop)+
      '<label>'+t.audio+' <select id="playback-rate">'+options([0.75,1,1.25],1,rate=>rate+'×')+'</select></label></div><output id="heard-count"></output>';
    const rows=Array.from(view.querySelectorAll('li'));
    const rate=view.querySelector('#playback-rate');
    const count=view.querySelector('#heard-count');
    count.textContent=heard.size+' / '+scoped.length;
    function stop(){
      version++;
      for(const player of players.values())player.stop();
      rows.forEach(row=>row.removeAttribute('aria-current'));
    }
    async function listen(i){
      if(complete)return;
      stop();
      line=i;
      const token=version;
      rows[i].setAttribute('aria-current','step');
      await play(scoped[i],{rate:Number(rate.value),unavailable:()=>{
        if(token===version)rows[i].removeAttribute('aria-current');
      },ended:async()=>{
        if(token!==version || complete)return;
        if(!heard.has(i) && heard.size+1<scoped.length){
          try{await record({type:'heard',topic,line:i});}
          catch(e){if(token===version){stop();status.textContent=e.message;}return;}
        }
        heard.add(i);
        count.textContent=heard.size+' / '+scoped.length;
        if(token!==version)return;
        if(heard.size===scoped.length){
          complete=true;stop();attempts=heard.size;
          await finish();
        }else{
          const next=i+1<scoped.length?i+1:scoped.findIndex((_,n)=>!heard.has(n));
          await listen(next);
        }
      }});
    }
    rows.forEach((row,i)=>{row.querySelector('button').onclick=()=>listen(i).catch(e=>{status.textContent=e.message;});});
    action('play',()=>listen(line));
    action('stop',()=>{stop();status.textContent='';});
    rate.onchange=()=>{if(rows[line].hasAttribute('aria-current'))rows[line].querySelector('button').click();};
    window.addEventListener('pagehide',stop,{once:true});
    return;
  }
  if(!initial.tutor || !user){
    if(initial.tutor && !user){
      const access=document.createElement('p');
      access.innerHTML='<a href="'+esc(withLocale('/dashboard?language='+language.id))+'">'+t.signIn+' · AI</a>';
      view.before(access);
    }
    const scripts={chat:['introduce','ask','detail'],character:['introduce','ask','suggest'],debate:['opinion','support','oppose'],photo:['object','scene']};
    const lines=lang=>scripts[mode]?scripts[mode].map(k=>practiceCopy[lang][k]):[...dialogueLines(lang,topic),practiceCopy[lang].detail];
    const prompts=lines(language.id),translations=lines(explanation),answers=[];
    view.innerHTML='<p>'+t.scripted+' · '+topicTitle(topic)+'</p>'+
      (mode==='photo'?'<label>'+t.choosePhoto+'<input id="practice-photo" type="file" accept="image/jpeg,image/png,image/webp"></label><img id="preview-photo" hidden alt="">':'')+
      '<label><input type="checkbox" data-save-thread> '+t.save+' · '+t.responses+'</label><div id="script-turn"></div><ol id="script-history"></ol>'+
      (!initial.tutor?'<details><summary>AI</summary><p>'+t.offline+'</p></details>':'');
    let imageUrl='';
    if(mode==='photo'){
      const chooser=view.querySelector('[type=file]'),preview=view.querySelector('img');
      chooser.onchange=async()=>{
        if(imageUrl)URL.revokeObjectURL(imageUrl);
        preview.hidden=true;imageUrl='';
        try{
          const file=chooser.files[0];await photoData(file);
          imageUrl=URL.createObjectURL(file);preview.src=imageUrl;preview.hidden=false;status.textContent='';
        }catch(e){status.textContent=e.message;}
      };
      window.addEventListener('pagehide',()=>{if(imageUrl)URL.revokeObjectURL(imageUrl);},{once:true});
    }
    function scriptedTurn(){
      const turn=view.querySelector('#script-turn');
      turn.innerHTML='<p class="practice-prompt">'+target(prompts[index])+'</p><details><summary>'+t.translation+'</summary>'+meaning(translations[index])+'</details>'+
        '<form><label>'+t.answer+'<textarea name="message" lang="'+contentLang+'" dir="'+dir+'" rows="2" required maxlength="800"></textarea></label>'+
        '<div class="row"><button type="submit">'+t.next+'</button>'+button('dictate',t.speak)+button('listen',t.listen)+'</div></form>';
      const form=turn.querySelector('form'),field=form.elements.message;
      dictation(turn.querySelector('[data-action=dictate]'),field,language.id,status,t);
      action('listen',()=>say(prompts[index]));
      form.onsubmit=async e=>{
        e.preventDefault();
        if(mode==='photo' && !imageUrl){status.textContent=t.choosePhoto;return;}
        const answer=field.value.trim();if(!answer) return;
        form.querySelector('button[type=submit]').disabled=true;
        try{
          notes.push([prompts[index],answer]);answers.push({prompt:prompts[index],answer});attempts++;index++;
          const transcript=answers.map(v=>'<li>'+target(v.prompt)+'<p>'+target(v.answer)+'</p></li>').join('');
          if(index===prompts.length){
            await finish();
            view.insertAdjacentHTML('beforeend','<details><summary>'+t.responses+'</summary><ol>'+transcript+'</ol></details>');
          }else{
            view.querySelector('#script-history').innerHTML=transcript;
            scriptedTurn();if(mode==='call')say(prompts[index]);
          }
        }catch(err){answers.pop();index--;attempts--;form.querySelector('button[type=submit]').disabled=false;status.textContent=err.message;}
      };
    }
    scriptedTurn();
    return;
  }
  const turns=[],transcript=[];
  view.innerHTML='<p>'+t.aiNotice+'</p><div class="transcript" aria-live="polite"></div>'+
    '<label><input type="checkbox" data-save-thread> '+t.save+' · '+t.responses+'</label><form id="tutor-form">'+(mode==='photo'?'<label>'+t.choosePhoto+'<input type="file" accept="image/jpeg,image/png,image/webp" required></label>':'')+
    (mode==='character'?'<label>'+t.character+'<select name="persona"><option value="friend">'+t.everyday+'</option><option value="interviewer">'+t.work+'</option><option value="coach">'+t.guide+'</option></select></label>':'')+
    (mode==='call'?'<div class="row"><label><input type="checkbox" name="autoSend"> '+t.speak+' → '+t.send+'</label><label>'+t.speed+' <select name="speed"><option>0.75</option><option selected>1</option><option>1.25</option></select></label></div>':'')+
    '<label>'+(mode==='photo'?t.describe:t.answer)+'<textarea name="message" maxlength="1600" rows="3" required></textarea></label>'+
    '<div class="row"><button type="submit">'+t.send+'</button>'+button('dictate',t.speak)+button('finish',t.finish)+'</div></form>';
  const form=view.querySelector('form'),field=form.elements.message,end=view.querySelector('[data-action=finish]');
  end.disabled=true;
  function say(text){
    if(!window.speechSynthesis){status.textContent=t.audioUnavailable;return;}
    const voice=speechSynthesis.getVoices().find(v=>v.localService && v.lang.split(/[-_]/)[0]===language.id);
    if(!voice){status.textContent=t.audioUnavailable;return;}
    speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;
    u.rate=Number(view.querySelector('[name=speed]')?.value || 1);speechSynthesis.speak(u);
  }
  dictation(view.querySelector('[data-action=dictate]'),field,language.id,status,t,()=>{if(form.elements.autoSend?.checked)form.requestSubmit();});
  window.addEventListener('pagehide',()=>window.speechSynthesis?.cancel(),{once:true});
  let busy=false;
  form.onsubmit=async e=>{
    e.preventDefault();const message=field.value.trim();if(!message || busy)return;
    busy=true;form.querySelector('button[type=submit]').disabled=true;end.disabled=true;status.textContent='…';
    try{
      const photo=mode==='photo'?await photoData(form.querySelector('[type=file]').files[0]):undefined;
      const newTurn={role:'user',text:message};
      const result=await api('tutor',{language:language.id,explanation,mode,topic,level:state.level,turns:[...turns,newTurn].slice(-9),image:photo,persona:form.elements.persona?.value});
      turns.push(newTurn,{role:'assistant',text:result.reply});
      notes.push([message,result.reply]);
      transcript.push('<p>'+target(message)+'</p><blockquote>'+target(result.reply)+'<details><summary>'+t.translation+'</summary>'+meaning(result.translation)+'</details>'+
        (result.feedback?'<p>'+meaning(result.feedback)+'</p>':'')+'</blockquote>');
      view.querySelector('.transcript').innerHTML=transcript.join('');
      attempts++;score++;field.value='';status.textContent='';
      if(mode==='call') say(result.reply);
    }catch(err){status.textContent=err.message;}
    finally{busy=false;form.querySelector('button[type=submit]').disabled=false;end.disabled=!attempts;}
  };
  action('finish',finish);
}
