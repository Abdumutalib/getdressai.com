import {explanationLanguages,messages,selectLocale} from './locale.mjs';
import {learningCopy} from './learning-copy.mjs';
import {targetRoute} from './language-route.mjs';
import {practiceCopy} from './practice-copy.mjs';
import {practicePage} from './practice.mjs';

// Some browsers restrict storage. A valid course URL must still work in that case.
const storage={
  get(key){try{return localStorage.getItem(key);}catch{return null;}},
  set(key,value){try{localStorage.setItem(key,value);return true;}catch{return false;}},
  remove(key){try{localStorage.removeItem(key);}catch{}}
};
const preferences=[...(navigator.languages || []),navigator.language];
const params=new URLSearchParams(location.search);
const savedLocale=storage.get('explanation-locale');
const locale=selectLocale(params.get('ui') || savedLocale,preferences);
const savedExplanation=storage.get('translation-locale');
const explanation=selectLocale(params.get('from') || savedExplanation,[locale]);
const t={...messages[locale],...learningCopy[locale],...practiceCopy[locale],dailyGoal:learningCopy[locale].goal};
const preparedNames=typeof Intl.DisplayNames==='function'?new Intl.DisplayNames([locale],{type:'language'}):null;
const languageLabel=language=>locale==='uz' ? language.name : preparedNames?.of(language.id) || language.native;
function orderedCourses(courses,language) {
  return courses.filter(course=>course.language===language);
}
function withLocale(href){
  if(!params.has('ui') && !params.has('from')) return href;
  const url=new URL(href,location.href);
  if(params.has('ui')) url.searchParams.set('ui',locale);
  if(params.has('from')) url.searchParams.set('from',explanation);
  return url.pathname+url.search+url.hash;
}
const courseUrl=(language,lesson)=>withLocale('/courses?'+new URLSearchParams(lesson?{language,lesson}:{language}));
if(params.has('ui') || params.has('from')){
  // Shared language-pair links also work when browser storage is disabled.
  const preserve=e=>{
    const anchor=e.target.closest?.('a[href]');
    if(anchor && anchor.origin===location.origin && !anchor.hash) anchor.href=withLocale(anchor.href);
  };
  document.addEventListener('click',preserve,true);
  document.addEventListener('auxclick',preserve,true);
}
function guestPassed(){
  try{const ids=JSON.parse(storage.get('guest-passed'));return new Set(Array.isArray(ids)?ids:[]);}catch{return new Set();}
}

document.documentElement.lang=locale==='uz'?'uz-Cyrl':locale;
document.documentElement.dir=locale==='ar'?'rtl':'ltr';
const courseLink=document.querySelector('header nav a[href="/courses"]');
courseLink.textContent=t.courses;
for(const [url,label] of [['/practice',t.practice],['/studio',t.studio],['/dashboard',t.account],['/plans',t.plans]]){
  document.querySelector('header nav a[href="'+url+'"]').textContent=label;
}
document.querySelector('header nav').setAttribute('aria-label',t.courses);
document.querySelector('.skip').textContent='↓ '+t.courses;
document.querySelector('footer small').textContent=t.overview;
const localeLabel=document.createElement('label');
localeLabel.className='locale-picker';
localeLabel.textContent=t.interface;
const localeSelect=document.createElement('select');
const manual=params.has('ui') || Object.hasOwn(explanationLanguages,savedLocale);
localeSelect.append(new Option(t.auto+' ('+explanationLanguages[selectLocale(null,preferences)]+')','',!manual,!manual));
for(const [id,name] of Object.entries(explanationLanguages)) {
  const option=new Option(name,id,manual && id===locale,manual && id===locale);
  option.lang=id;
  localeSelect.append(option);
}
localeLabel.append(localeSelect);
const selectors=document.createElement('div');
selectors.className='shell language-settings';
document.querySelector('header').append(selectors);
selectors.append(localeLabel);
const fromLabel=document.createElement('label');
fromLabel.className='translation-picker';
fromLabel.textContent=t.language;
const fromSelect=document.createElement('select');
fromSelect.append(new Option(t.interface+' ('+explanationLanguages[locale]+')',''));
for(const [id,name] of Object.entries(explanationLanguages)) fromSelect.append(new Option(name,id));
fromSelect.value=params.has('from') || savedExplanation?explanation:'';
fromSelect.onchange=()=>{
  const url=new URL(location.href);
  url.searchParams.delete('from');
  if(fromSelect.value){
    if(!storage.set('translation-locale',fromSelect.value)) url.searchParams.set('from',fromSelect.value);
  }else storage.remove('translation-locale');
  location.assign(url);
};
fromLabel.append(fromSelect);
selectors.append(fromLabel);
function mountTargetPicker(languages,selected,equivalents={}){
  selectors.querySelector('.target-picker')?.remove();
  const label=document.createElement('label');
  label.className='target-picker';
  label.textContent=t.choose;
  const select=document.createElement('select');
  select.append(new Option(t.all,''));
  for(const language of languages) select.append(new Option(languageLabel(language),language.id));
  select.value=languages.some(language=>language.id===selected)?selected:'';
  select.onchange=()=>location.assign(targetRoute(path,location.search,select.value,equivalents));
  if(select.value){
    courseLink.href=courseUrl(select.value);
    for(const dest of ['/practice','/dashboard','/studio','/plans']){
      const link=[...document.querySelectorAll('header nav a')].find(a=>new URL(a.href).pathname===dest);
      if(link) link.href=withLocale(dest+'?language='+encodeURIComponent(select.value));
    }
  }
  label.append(select);
  selectors.prepend(label);
}
localeSelect.onchange=()=>{
  const url=new URL(location.href);
  url.searchParams.delete('ui');
  if(localeSelect.value){
    if(!storage.set('explanation-locale',localeSelect.value)) url.searchParams.set('ui',localeSelect.value);
  }else storage.remove('explanation-locale');
  location.assign(url);
};
const main = document.querySelector('main');
const theme = document.querySelector('#theme');
theme.textContent=t.dark;
const setTheme = dark => {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', dark);
};
setTheme(storage.get('theme') === 'dark');
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  storage.set('theme',dark ? 'dark' : 'light');
  setTheme(dark);
};
const path = location.pathname;
document.querySelector('nav a[href="' + path + '"]')?.setAttribute('aria-current','page');
const esc = value => String(value).replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const errors = {credentials_format:'Электрон почта ва 12–128 белгили парол киритинг.',credentials:'Почта ёки парол хато.',exists:'Бу почта аллақачон рўйхатдан ўтган.',rate:'Уринишлар сони чекланди. Кейинроқ қайта урининг.',login:'Аввал кабинетга киринг.',forbidden:'Бу саҳифа администратор учун.'};
async function api(url,data) {
  const reply=await fetch('/api/'+url,data === undefined ? {} : {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result=await reply.json();
  if(!reply.ok){
    const serviceErrors={tutor_offline:t.offline,tutor_provider:t.retry,budget:t.retry,billing:t.planPending,billing_provider:t.retry,pending_checkout:t.retry};
    const message=result.error==='login'?t.signIn:serviceErrors[result.error] || (locale==='uz'?errors[result.error]:null);
    throw Object.assign(Error(message || (result.error==='not_found'?t.notFound:t.incorrect+' ('+reply.status+')')),{code:result.error});
  }
  return result;
}
const heading = (title,detail='')=>'<h1>'+title+'</h1>'+(detail?'<p>'+detail+'</p>':'');
const tiles = courses => '<div class="grid">'+courses.map(c=>'<article class="panel tile"><div class="icon" aria-hidden="true">'+esc(c.icon)+'</div><h3>'+esc(c.title)+'</h3><p>'+esc(c.description)+'</p>'+c.lessons.map(l=>'<a class="button ghost" href="'+esc(courseUrl(c.language,l.id))+'">'+esc(l.title)+'</a>').join('<br>')+'</article>').join('')+'</div>';
function languageTiles(languages) {
  return '<div class="grid">'+languages.map(language=>
    '<article class="panel tile"><h3>'+esc(languageLabel(language))+'</h3>'+
    '<p lang="'+esc(language.id)+'" dir="'+esc(language.dir)+'">'+esc(language.native)+'</p>'+
    '<a class="button ghost" href="'+esc(courseUrl(language.id))+'" aria-label="'+esc(t.open+' · '+languageLabel(language))+'">'+t.open+'</a></article>'
  ).join('')+'</div>';
}
function bindForm(form,action) {
  form.onsubmit=async event=>{
    event.preventDefault();
    const status=form.querySelector('[role=status]');
    const button=form.querySelector('button[type=submit]');
    button.disabled=true;
    status.textContent='';
    try {await action(new FormData(form),status);}
    catch(error){status.textContent=error.message;}
    finally{button.disabled=false;}
  };
}
function pronunciationPlayer(section,lesson,language) {
  const audio=document.createElement('audio');
  audio.controls=true;
  audio.hidden=true;
  audio.setAttribute('aria-label',t.audio);
  section.append(audio);
  let clip, active;
  function stop(){
    active?.abort();
    active=undefined;
    window.speechSynthesis?.cancel();
    audio.pause();
    audio.removeAttribute('src');
    audio.hidden=true;
    if(clip){URL.revokeObjectURL(clip);clip=undefined;}
  }
  window.addEventListener('pagehide',stop);
  return {
    stop,
    async play(index,text,status,{rate=.85,ended,unavailable}={}){
      stop();
      const controller=new AbortController();
      active=controller;
      status.textContent=t.audioLoading;
      try{
        const response=await fetch('/api/pronunciation',{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({lesson:lesson.id,index}),signal:controller.signal
        });
        if(response.ok && response.headers.get('content-type')?.startsWith('audio/mpeg')){
          const blob=await response.blob();
          if(controller.signal.aborted) return;
          clip=URL.createObjectURL(blob);
          audio.src=clip;
          audio.playbackRate=rate;
          audio.onended=()=>{if(!controller.signal.aborted)ended?.();};
          audio.onerror=()=>{if(!controller.signal.aborted){status.textContent=t.audioUnavailable;unavailable?.();}};
          audio.hidden=false;
          try{
            await audio.play();
            if(!controller.signal.aborted) status.textContent='ElevenLabs · '+t.audio;
          }catch{
            if(!controller.signal.aborted) status.textContent=t.ready;
          }
          return;
        }
      }catch{
        if(controller.signal.aborted) return;
      }
      if(controller.signal.aborted) return;
      const speech=window.speechSynthesis;
      const voice=speech?.getVoices().find(voice=>voice.lang.toLowerCase().split(/[-_]/)[0]===language.id && voice.localService);
      if(!voice){status.textContent=t.audioUnavailable;unavailable?.();return;}
      const utterance=new SpeechSynthesisUtterance(text);
      utterance.voice=voice;
      utterance.lang=voice.lang;
      utterance.rate=rate;
      utterance.onend=()=>{if(!controller.signal.aborted)ended?.();};
      utterance.onerror=()=>{if(!controller.signal.aborted){status.textContent=t.deviceError;unavailable?.();}};
      status.textContent=t.deviceVoice;
      speech.speak(utterance);
    }
  };
}
function lessonView(lesson,alphabet,language,next) {
  main.innerHTML='<p><a href="/courses?language='+encodeURIComponent(language.id)+'">'+t.back+' · '+esc(languageLabel(language))+'</a></p>'+heading(esc(lesson.title),esc(lesson.intro))+
  (lesson.passage ? '<section class="panel"><h2>'+t.reading+'</h2><p lang="'+esc(language.id)+'" dir="'+esc(language.dir)+'">' + esc(lesson.passage) + '</p></section>' : lesson.phrases ? '<section class="panel"><h2>'+t.phrases+'</h2><dl class="phrases">'+lesson.phrases.map(phrase=>'<div><dt lang="'+esc(language.id)+'" dir="'+esc(language.dir)+'">'+esc(phrase.text)+'</dt><dd lang="'+explanation+'" dir="'+(explanation==='ar'?'rtl':'ltr')+'">'+esc(phrase.meaning)+'</dd></div>').join('')+'</dl></section>' : lesson.kind==='alphabet' ? '<section class="panel"><h2>'+esc(lesson.title)+'</h2><div class="row" dir="rtl">'+alphabet.map((a,i)=>'<button class="letter ghost" data-letter="'+i+'" aria-label="'+esc(a.name)+' '+esc(a.letter)+'">'+esc(a.letter)+'</button>').join('')+'</div><p id="shapes" aria-live="polite"></p><h3>'+t.writing+'</h3><canvas width="330" height="170" aria-label="'+t.writing+'"></canvas><div class="row"><button id="clear" class="ghost" aria-label="'+t.clear+'">↺</button></div></section>' : lesson.examples?.length ? '<p class="arabic" dir="rtl" lang="ar">'+lesson.examples.map(esc).join('　')+'</p>' : '')+
  '<section class="panel"><h2>'+t.review+'</h2><form id="quiz">'+lesson.questions.map((q,i)=>'<fieldset><legend>'+esc(q.prompt)+'</legend>'+(q.cue?'<p lang="'+esc(language.id)+'" dir="'+esc(language.dir)+'">'+esc(q.cue)+'</p>':'')+(Number.isInteger(q.audioIndex)?'<button class="ghost" type="button" data-question-audio="'+q.audioIndex+'">'+t.listen+'</button>':'')+q.options.map((o,j)=>'<label><input required type="radio" name="q'+i+'" value="'+j+'"><b lang="'+esc(q.optionLanguage || language.id)+'" dir="'+(q.optionLanguage?(q.optionLanguage==='ar'?'rtl':'ltr'):esc(language.dir))+'">'+esc(o)+'</b></label>').join('')+'</fieldset>').join('')+'<button type="submit">'+t.check+'</button><div role="status"></div></form></section>';
  if(lesson.writingPrompt) {
    const section=document.createElement('section');
    section.className='panel';
    section.innerHTML='<h2>'+t.writing+'</h2><form><label>'+esc(lesson.writingPrompt)+'<textarea name="draft" rows="5" maxlength="1400" lang="'+esc(language.id)+'" dir="'+esc(language.dir)+'"></textarea></label><button type="submit">'+t.save+'</button><div role="status"></div></form></section>';
    main.querySelector('#quiz').closest('section').before(section);
    const form=section.querySelector('form');
    const control=form.elements.draft;
    const button=form.querySelector('button');
    const status=form.querySelector('[role=status]');
    let guest=false;
    const draftKey='guest-draft:'+lesson.id;
    control.disabled=button.disabled=true;
    api('draft?lesson='+encodeURIComponent(lesson.id)).then(reply=>{
      control.value=reply.draft;
      control.disabled=button.disabled=false;
    }).catch(error=>{
      status.textContent=error.message;
      if(error.code==='login'){
        guest=true;
        control.value=storage.get(draftKey) || '';
        control.disabled=button.disabled=false;
        status.textContent=t.guest;
      }
    });
    bindForm(form,async (data,message)=>{
      if(guest){
        message.textContent=storage.set(draftKey,data.get('draft'))?t.guest:t.incorrect;
      }else{
        await api('draft',{lesson:lesson.id,draft:data.get('draft')});
        message.textContent=t.saved;
      }
    });
  }
  if(next) main.insertAdjacentHTML('beforeend','<p class="row"><a class="button ghost" href="'+esc(courseUrl(language.id,next.id))+'">'+t.next+'</a></p>');
  if(lesson.phrases) {
    const section=document.createElement('section');
    section.className='panel';
    section.innerHTML='<h2>'+t.writing+' · '+t.listening+'</h2><form id="writing"><label>'+t.translate+' <strong id="writing-prompt"></strong><input required name="phrase" autocomplete="off" maxlength="160" lang="'+esc(language.id)+'" dir="'+esc(language.dir)+'"></label><div class="row"><button type="submit">'+t.check+'</button><button type="button" class="ghost" id="listen">'+t.listen+'</button><button type="button" class="ghost" id="next-phrase">'+t.nextPhrase+'</button></div><div role="status"></div></form></section>';
    main.querySelector('#quiz').closest('section').before(section);
    const form=section.querySelector('form'), status=form.querySelector('[role=status]');
    let index=0;
    const show=()=>{
      section.querySelector('#writing-prompt').textContent=lesson.phrases[index].meaning;
      form.reset();
      status.textContent='';
    };
    const normalize=text=>text.normalize('NFC').toLocaleLowerCase(language.id).replace(/[,.?!؟！，。…।]/gu,'').replace(/[’‘]/gu,"'").replace(/\s+/gu,' ').trim();
    bindForm(form,(data,message)=>{
      const expected=lesson.phrases[index].text;
      const correct=expected.split(' / ').some(option=>normalize(option)===normalize(data.get('phrase')));
      message.textContent=correct?t.correct:t.incorrect+' · '+expected;
    });
    const player=pronunciationPlayer(section,lesson,language);
    section.querySelector('#next-phrase').onclick=()=>{
      player.stop();index=(index+1)%lesson.phrases.length;show();form.elements.phrase.focus();
    };
    section.querySelector('#listen').onclick=()=>player.play(index,lesson.phrases[index].text,status);
    show();
  }
  if(lesson.listening){
    const section=document.createElement('section');
    section.className='panel';
    section.innerHTML='<h2>'+t.listening+'</h2><div role="status"></div>';
    const quiz=main.querySelector('#quiz');
    quiz.closest('section').before(section);
    const player=pronunciationPlayer(section,lesson,language);
    const status=section.querySelector('[role=status]');
    quiz.querySelectorAll('[data-question-audio]').forEach(button=>{
      const index=Number(button.dataset.questionAudio);
      button.onclick=()=>player.play(index,lesson.listening[index],status);
    });
  }
  if(lesson.passage || lesson.examples?.length){
    const samples=lesson.passage ? [lesson.passage] : lesson.examples;
    const section=document.createElement('section');
    section.className='panel';
    section.innerHTML='<h2>'+t.audio+'</h2><div class="row">'+samples.map((text,index)=>
      '<button class="ghost" type="button" data-sample="'+index+'">'+(lesson.passage?t.listen:t.listen+' · '+esc(text))+'</button>'
    ).join('')+'</div><div role="status"></div>';
    main.querySelector('#quiz').closest('section').before(section);
    const player=pronunciationPlayer(section,lesson,language);
    const status=section.querySelector('[role=status]');
    section.querySelectorAll('[data-sample]').forEach(button=>{
      const index=Number(button.dataset.sample);
      button.onclick=()=>player.play(index,samples[index],status);
    });
  }
  if(lesson.kind==='alphabet'){
    const show = i => {
      const {letter,name,joinsNext}=alphabet[i];
      const samples=[letter,joinsNext ? letter+'ـ' : letter,joinsNext ? 'ـ'+letter+'ـ' : 'ـ'+letter,'ـ'+letter];
      document.querySelector('#shapes').innerHTML='<strong>'+esc(name)+'</strong> · '+samples.map((letter,i)=>[t.isolated,t.initial,t.medial,t.final][i]+' <b class="arabic" dir="rtl" lang="ar">'+esc(letter)+'</b>').join('　');
    };
    main.querySelectorAll('[data-letter]').forEach(b=>b.onclick=()=>show(Number(b.dataset.letter)));
    show(0);
    const canvas=main.querySelector('canvas'), ctx=canvas.getContext('2d');
    ctx.lineWidth=4;ctx.lineCap='round';ctx.strokeStyle='#205f48';
    const point=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height];};
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(...point(e));};
    canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){ctx.lineTo(...point(e));ctx.stroke();}};
    main.querySelector('#clear').onclick=()=>ctx.clearRect(0,0,canvas.width,canvas.height);
  }
  bindForm(main.querySelector('#quiz'),async (data,status)=>{
    const result=await api('grade',{lesson:lesson.id,answers:lesson.questions.map((q,i)=>Number(data.get('q'+i)))});
    if(!result.savedToAccount && result.total===result.score){
      const ids=guestPassed();ids.add(lesson.id);storage.set('guest-passed',JSON.stringify([...ids]));
    }
    status.textContent=t.score+' '+result.score+' / '+result.total+' · '+result.results.map((ok,i)=>(i+1)+' — '+(ok?t.correct:t.incorrect)).join(' · ');
  });
}
async function dashboard() {
  const {user,progress}=await api('me');
  const query=new URLSearchParams({locale:explanation});
  const {languages}=await api('catalog?view=languages&'+query);
  const selected=await activeTarget(languages,user);
  const language=languages.find(item=>item.id===selected);
  mountTargetPicker(languages,selected);
  const courseAction='<a class="button" href="'+(language?esc(courseUrl(language.id)):'/courses?all=1')+'">'+(language?t.continue+' · '+esc(languageLabel(language)):t.choose)+'</a>';
  if(!user){
    main.innerHTML=heading(t.account)+'<p>'+courseAction+'</p><section class="panel"><form>'+
      '<label>'+t.email+'<input name="email" type="email" required maxlength="254" autocomplete="email"></label>'+
      '<label>'+t.password+'<input name="password" type="password" required minlength="12" maxlength="128" autocomplete="current-password"></label>'+
      '<select aria-label="'+t.account+'" name="mode"><option value="login">'+t.signIn+'</option><option value="register">'+t.register+'</option></select>'+
      '<button type="submit">'+t.signIn+'</button><div role="status"></div></form></section>';
    const form=main.querySelector('form');
    form.elements.mode.onchange=()=>{
      form.elements.password.autocomplete=form.elements.mode.value==='register'?'new-password':'current-password';
      form.querySelector('button').textContent=form.elements.mode.selectedOptions[0].textContent;
    };
    bindForm(form,async data=>{await api(data.get('mode'),{email:data.get('email'),password:data.get('password')});await dashboard();});
    return;
  }
  if(language) query.set('language',language.id);
  const {courses}=await api('catalog?'+query);
  const titles=new Map(courses.flatMap(c=>c.lessons.map(l=>[l.id,{target:c.language,title:c.title+' · '+l.title}])));
  const history=progress.filter(p=>titles.has(p.lesson));
  const reviewQueue=history.filter(item=>item.due!==null && item.due<=Date.now());
  const link=id=>'<a href="'+esc(courseUrl(titles.get(id).target,id))+'">'+esc(titles.get(id).title)+'</a>';
  main.innerHTML=heading(t.account,esc(user.email))+'<p>'+courseAction+' <a href="/courses?all=1">'+t.all+'</a></p>'+
    '<div class="grid"><section class="panel"><h3>'+t.completed+'</h3><strong>'+history.filter(p=>p.score===p.total).length+'</strong></section>'+
    '<section class="panel"><h3>'+t.score+'</h3><strong>'+history.reduce((n,p)=>n+p.score,0)+'</strong></section>'+
    '<section class="panel"><h3>'+t.dailyGoal+'</h3><form><label>'+t.minutes+' <select name="goal">'+[5,10,15,20,30].map(n=>'<option'+(n===user.goal?' selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
    '<button type="submit">'+t.save+'</button><div role="status"></div></form></section></div>'+
    '<section class="panel"><h2>'+t.history+'</h2>'+(history.length?'<ul>'+history.map(p=>'<li>'+link(p.lesson)+' · '+p.score+'/'+p.total+'</li>').join('')+'</ul>':'<p>'+t.noResults+'</p>')+
    (user.role==='admin'?'<a class="button ghost" href="/admin">Admin</a>':'')+'<button id="logout" class="ghost">'+t.signOut+'</button><div id="account-status" role="status"></div></section>';
  bindForm(main.querySelector('form'),async (data,status)=>{await api('goal',{goal:Number(data.get('goal'))});status.textContent=t.saved;});
  if(reviewQueue.length) main.querySelector('.grid').insertAdjacentHTML('afterend','<section class="panel"><h2>'+t.today+'</h2><ul>'+reviewQueue.map(p=>'<li>'+link(p.lesson)+'</li>').join('')+'</ul></section>');
  main.querySelector('#logout').onclick=async()=>{try{await api('logout');await dashboard();}catch(e){main.querySelector('#account-status').textContent=e.message;}};
}
function studio() {
  main.innerHTML=heading(t.studio)+'<section class="panel"><div class="row"><button id="record">'+t.record+'</button><button id="stop" class="ghost" disabled>'+t.stop+'</button></div><label>'+t.speed+' <select id="speed"><option value="1">1×</option><option value="0.75">0.75×</option><option value="0.5">0.5×</option></select></label><audio controls hidden aria-label="'+t.studio+'"></audio><div role="status"></div></section>';
  const start=main.querySelector('#record'),stop=main.querySelector('#stop'),audio=main.querySelector('audio'),status=main.querySelector('[role=status]'),speed=main.querySelector('#speed');
  let recorder,stream,clip,timer;
  speed.onchange=()=>audio.playbackRate=Number(speed.value);
  stop.onclick=()=>{if(recorder?.state==='recording')recorder.stop();stop.disabled=true;};
  start.onclick=async()=>{
    start.disabled=true;
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      const chunks=[];
      recorder=new MediaRecorder(stream);
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      recorder.onstop=()=>{
        clearTimeout(timer);stream.getTracks().forEach(track=>track.stop());
        if(clip)URL.revokeObjectURL(clip);
        clip=URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType}));
        audio.src=clip;audio.hidden=false;audio.playbackRate=Number(speed.value);
        status.textContent=t.ready;start.disabled=false;
      };
      recorder.start();stop.disabled=false;status.textContent=t.recording;
      timer=setTimeout(()=>stop.click(),60000);
    }catch{stream?.getTracks().forEach(track=>track.stop());status.textContent=t.microphone;start.disabled=false;}
  };
  addEventListener('pagehide',()=>{clearTimeout(timer);stream?.getTracks().forEach(track=>track.stop());if(clip)URL.revokeObjectURL(clip);});
}
async function activeTarget(languages,user){
  const explicit=params.get('language');
  const valid=languages.some(l=>l.id===explicit);
  if(!valid) return user?.target_language || storage.get('target-language');
  if(!user) storage.set('target-language',explicit);
  else if(user.target_language!==explicit) await api('target',{language:explicit});
  return explicit;
}
async function render() {
  if(path==='/studio'){
    const [{languages},{user}]=await Promise.all([api('catalog?view=languages&locale='+explanation),api('me')]);
    mountTargetPicker(languages,await activeTarget(languages,user));
    return studio();
  }
  if(path==='/dashboard')return dashboard();
  if(path==='/admin'){
    const [data,catalog]=await Promise.all([api('admin'),api('catalog')]);
    main.innerHTML=heading('Админ панель','Сақланган тест натижалари: '+data.attempts)+'<section class="panel"><h2>Тариф нархлари</h2><form><label>Тариф <select name="plan">'+catalog.plans.filter(p=>p.id!=='FREE').map(p=>'<option>'+p.id+'</option>').join('')+'</select></label><label>Янги ойлик нарх, USD<input name="price" type="number" min="1" max="1000" step="0.01" required></label><button type="submit">Сақлаш</button><div role="status"></div></form></section><section class="panel"><h2>Охирги ҳисоблар</h2><ul>'+data.users.map(u=>'<li>'+esc(u.email)+' · '+esc(u.role)+'</li>').join('')+'</ul></section>';
    bindForm(main.querySelector('form'),async (f,status)=>{await api('admin/price',{plan:f.get('plan'),cents:Math.round(Number(f.get('price'))*100)});status.textContent='Нарх сақланди.';});
    return;
  }
  const catalogQuery=new URLSearchParams({locale:explanation});
  const lessonId=path==='/courses'?params.get('lesson'):null;
  const explicitTarget=params.get('language');
  const {user,progress}=await api('me');
  const storedTarget=user?.target_language || storage.get('target-language');
  async function rememberTarget(id){
    courseLink.href=courseUrl(id);
    if(!user) storage.set('target-language',id);
    else if(user.target_language!==id) await api('target',{language:id});
  }
  const requestedTarget=['/courses','/practice'].includes(path) && !params.has('all') ? explicitTarget || storedTarget : null;
  if(lessonId) catalogQuery.set('lesson',lessonId);
  else if(requestedTarget) catalogQuery.set('language',requestedTarget);
  else catalogQuery.set('view','languages');
  let catalog;
  try{catalog=await api('catalog?'+catalogQuery);}
  catch(error){
    if(error.code!=='not_found') throw error;
    if(lessonId){
      main.innerHTML=heading(t.notFound)+'<a class="button" href="/courses?all=1">'+t.all+'</a>';
      return;
    }
    if(requestedTarget===storedTarget) storage.remove('target-language');
    catalog=await api('catalog?view=languages&locale='+explanation);
  }
  const {courses,alphabet,plans,languages}=catalog;
  mountTargetPicker(languages,['/courses','/practice'].includes(path)?(lessonId?courses[0]?.language:requestedTarget):await activeTarget(languages,user),catalog.equivalents);
  if(path==='/practice'){
    const language=languages.find(item=>item.id===requestedTarget);
    if(!language){
      main.innerHTML=heading(t.choose)+languageTiles(languages).replaceAll('/courses?', '/practice?');
      return;
    }
    await rememberTarget(language.id);
    return practicePage({main,t,locale,explanation,courses,language,user,api,esc,storage,withLocale,languageLabel,pronunciationPlayer});
  }
  if(path==='/plans'){
    const billing=await api('billing');
    main.innerHTML=heading(t.plans,billing.enabled?esc(billing.plan):t.planPending)+'<div class="grid">'+plans.map(p=>'<article class="panel tile"><h2>'+esc(p.id)+'</h2><h3>$'+(p.cents/100).toFixed(2)+' / '+t.month+'</h3><p>'+({FREE:t.baseDesc,PREMIUM:t.premium,PRO:t.pro}[p.id])+'</p>'+
      (p.id==='FREE'?'<a class="button" href="/courses">'+t.courses+'</a>':!billing.enabled?'':!user?'<a href="/dashboard">'+t.signIn+'</a>':'<button data-plan="'+esc(p.id)+'">'+(billing.plan==='FREE'?t.subscribe:t.manage)+'</button>')+'</article>').join('')+'</div><p role="status"></p>';
    for(const b of main.querySelectorAll('[data-plan]')) b.onclick=async()=>{
      b.disabled=true;
      try{const r=await api(billing.plan==='FREE'?'billing/checkout':'billing/portal',{plan:b.dataset.plan});location.assign(r.url);}
      catch(e){main.querySelector('[role=status]').textContent=e.message;b.disabled=false;}
    };
    return;
  }
  if(path==='/courses'){
    const course=courses.find(item=>item.lessons.some(lesson=>lesson.id===lessonId));
    if(course){
      await rememberTarget(course.language);
      const url=new URL(location.href);
      url.searchParams.set('language',course.language);
      history.replaceState(null,'',url);
      const sequence=orderedCourses(courses,course.language).flatMap(item=>item.lessons);
      const index=sequence.findIndex(item=>item.id===lessonId);
      return lessonView(sequence[index],alphabet,languages.find(item=>item.id===course.language),sequence[index+1]);
    }
    const language=languages.find(item=>item.id===requestedTarget);
    if(language){
      await rememberTarget(language.id);
      const languageCourses=orderedCourses(courses,language.id);
      const sequence=languageCourses.flatMap(course=>course.lessons);
      const passed=user?new Set(progress.filter(item=>item.total>0 && item.score===item.total).map(item=>item.lesson)):guestPassed();
      const next=sequence.find(item=>!passed.has(item.id));
      const completed=sequence.filter(lesson=>passed.has(lesson.id)).length;
      main.innerHTML='<p><a href="/courses?all=1">'+t.all+'</a></p>'+heading(esc(languageLabel(language)))+
        '<section class="panel"><h2>'+t.courses+'</h2><progress aria-label="'+t.completed+'" max="'+sequence.length+'" value="'+completed+'"></progress><p>'+t.completed+' · '+completed+' / '+sequence.length+'</p>'+
        '<a class="button" href="'+esc(courseUrl(language.id,(next || sequence[0]).id))+'">'+(next?t.continue:t.review)+'</a></section>'+
        '<p><a class="button ghost" href="'+esc(withLocale('/practice?language='+language.id))+'">'+t.practice+' · '+esc(languageLabel(language))+'</a></p>'+tiles(languageCourses);
      return;
    }
    main.innerHTML=heading(t.choose,t.overview)+
      '<label class="language-search">'+t.choose+'<input id="language-search" type="search"></label>'+
      '<div id="language-list">'+languageTiles(languages)+'</div>';
    main.querySelector('#language-search').oninput=event=>{
      const query=event.target.value.trim().toLowerCase();
      const filtered=languages.filter(language=>[language.name,language.native,languageLabel(language)].some(value=>value.toLowerCase().includes(query)));
      main.querySelector('#language-list').innerHTML=filtered.length?languageTiles(filtered):'<p role="status">'+t.noMatch+'</p>';
    };
    return;
  }
  const current=languages.find(l=>l.id===(explicitTarget || storedTarget));
  main.innerHTML='<section class="hero"><div><h1>'+(current?esc(languageLabel(current)):t.choose)+'</h1><p>'+t.overview+'</p><div class="row"><a class="button" href="'+(current?esc(courseUrl(current.id)):'/courses?all=1')+'">'+(current?t.continue:t.courses)+'</a>'+
    (current?'<a class="button ghost" href="'+esc(withLocale('/practice?language='+current.id))+'">'+t.practice+'</a>':'')+'</div></div><div class="ornament" aria-hidden="true">◎</div></section><h2>'+t.all+'</h2>'+languageTiles(languages);
}
window.addEventListener('pageshow',e=>{if(e.persisted) location.reload();});
render().catch(error=>{main.innerHTML=heading(esc(error.message))+'<a class="button" href="/courses?all=1">'+t.all+'</a>';});












