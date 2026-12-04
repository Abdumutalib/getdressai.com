import {explanationLanguages,messages,selectLocale} from './locale.mjs';

const locale=selectLocale(localStorage.getItem('explanation-locale'),navigator.languages || [navigator.language]);
const t=messages[locale];
const preparedNames=new Intl.DisplayNames([locale],{type:'language'});
const languageLabel=language=>locale==='uz' ? language.name : preparedNames.of(language.id);
function orderedCourses(courses,language) {
  const matching=courses.filter(course=>course.language===language);
  if(locale==='uz') return matching;
  return [...matching.filter(course=>course.id.includes('-scenario-')),...matching.filter(course=>!course.id.includes('-scenario-'))];
}

document.documentElement.lang=locale==='uz'?'uz-Cyrl':locale;
document.documentElement.dir=locale==='ar'?'rtl':'ltr';
const courseLink=document.querySelector('header nav a[href="/courses"]');
courseLink.textContent=t.courses;
const localeLabel=document.createElement('label');
localeLabel.className='locale-picker';
localeLabel.textContent=t.language;
const localeSelect=document.createElement('select');
for(const [id,name] of Object.entries(explanationLanguages)) {
  const option=new Option(name,id,id===locale,id===locale);
  option.lang=id;
  localeSelect.append(option);
}
localeLabel.append(localeSelect);
courseLink.closest('nav').after(localeLabel);
localeSelect.onchange=()=>{
  localStorage.setItem('explanation-locale',localeSelect.value);
  location.reload();
};
const main = document.querySelector('main');
const theme = document.querySelector('#theme');
const setTheme = dark => {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', dark);
};
setTheme(localStorage.getItem('theme') === 'dark');
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  localStorage.setItem('theme',dark ? 'dark' : 'light');
  setTheme(dark);
};
const path = location.pathname;
document.querySelector('nav a[href="' + path + '"]')?.setAttribute('aria-current','page');
const esc = value => String(value).replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const errors = {credentials_format:'Электрон почта ва 12–128 белгили парол киритинг.',credentials:'Почта ёки парол хато.',exists:'Бу почта аллақачон рўйхатдан ўтган.',rate:'Уринишлар сони чекланди. Кейинроқ қайта урининг.',login:'Аввал кабинетга киринг.',forbidden:'Бу саҳифа администратор учун.'};
async function api(url,data) {
  const reply=await fetch('/api/'+url,data === undefined ? {} : {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result=await reply.json();
  if(!reply.ok) throw Error(errors[result.error] || 'Амални бажариб бўлмади.');
  return result;
}
const heading = (title,detail='')=>'<h1>'+title+'</h1>'+(detail?'<p>'+detail+'</p>':'');
const tiles = courses => '<div class="grid">'+courses.map(c=>'<article class="panel tile"><div class="icon" aria-hidden="true">'+esc(c.icon)+'</div><h3>'+esc(c.title)+'</h3><p>'+esc(c.description)+'</p>'+c.lessons.map(l=>'<a class="button ghost" href="/courses?lesson='+encodeURIComponent(l.id)+'">'+esc(l.title)+'</a>').join('<br>')+'</article>').join('')+'</div>';
function languageTiles(languages) {
  return '<div class="grid">'+languages.map(language=>
    '<article class="panel tile"><h3>'+esc(languageLabel(language))+'</h3>'+
    '<p lang="'+esc(language.id)+'" dir="'+esc(language.dir)+'">'+esc(language.native)+'</p>'+
    '<a class="button ghost" href="/courses?language='+encodeURIComponent(language.id)+'" aria-label="'+esc(language.name)+' курсини очиш">'+t.open+'</a></article>'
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
  audio.setAttribute('aria-label','Талаффуз намунаси');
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
    async play(index,text,status){
      stop();
      const controller=new AbortController();
      active=controller;
      status.textContent='Овоз юкланяпти…';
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
          audio.hidden=false;
          try{
            await audio.play();
            if(!controller.signal.aborted) status.textContent='ElevenLabs талаффуз намунаси';
          }catch{
            if(!controller.signal.aborted) status.textContent='Овоз тайёр. Плеерда ижрони босинг.';
          }
          return;
        }
      }catch{
        if(controller.signal.aborted) return;
      }
      if(controller.signal.aborted) return;
      const speech=window.speechSynthesis;
      const voice=speech?.getVoices().find(voice=>voice.lang.toLowerCase().split(/[-_]/)[0]===language.id && voice.localService);
      if(!voice){status.textContent='ElevenLabs овози мавжуд эмас ва қурилмада мос овоз топилмади.';return;}
      const utterance=new SpeechSynthesisUtterance(text);
      utterance.voice=voice;
      utterance.lang=voice.lang;
      utterance.rate=.85;
      utterance.onerror=()=>{if(!controller.signal.aborted) status.textContent='Маҳаллий овозни ижро этиб бўлмади.';};
      status.textContent='Қурилманинг маҳаллий овози';
      speech.speak(utterance);
    }
  };
}
function lessonView(lesson,alphabet,language,next) {
  main.innerHTML='<p><a href="/courses?language='+encodeURIComponent(language.id)+'">'+t.back+'</a></p>'+heading(esc(lesson.title),esc(lesson.intro))+
  (lesson.passage ? '<section class="panel"><h2>'+t.reading+'</h2><p lang="'+esc(language.id)+'" dir="'+esc(language.dir)+'">' + esc(lesson.passage) + '</p></section>' : lesson.phrases ? '<section class="panel"><h2>Иборалар ва маънолари</h2><dl class="phrases">'+lesson.phrases.map(phrase=>'<div><dt lang="'+esc(language.id)+'" dir="'+esc(language.dir)+'">'+esc(phrase.text)+'</dt><dd lang="'+(lesson.id.includes('-scenario-')?locale:'uz')+'">'+esc(phrase.meaning)+'</dd></div>').join('')+'</dl></section>' : lesson.kind==='alphabet' ? '<section class="panel"><h2>Ҳарф шакллари</h2><div class="row" dir="rtl">'+alphabet.map((a,i)=>'<button class="letter ghost" data-letter="'+i+'" aria-label="'+esc(a.name)+' '+esc(a.letter)+'">'+esc(a.letter)+'</button>').join('')+'</div><p id="shapes" aria-live="polite"></p><h3>Ёзиш машқи</h3><canvas width="330" height="170" aria-label="Ҳарф чизиш учун майдон"></canvas><div class="row"><button id="clear" class="ghost">Тозалаш</button></div></section>' : lesson.examples?.length ? '<p class="arabic" dir="rtl" lang="ar">'+lesson.examples.map(esc).join('　')+'</p>' : '')+
  '<section class="panel"><h2>'+t.review+'</h2><form id="quiz">'+lesson.questions.map((q,i)=>'<fieldset><legend>'+esc(q.prompt)+'</legend>'+(q.cue?'<p lang="'+esc(language.id)+'" dir="'+esc(language.dir)+'">'+esc(q.cue)+'</p>':'')+(Number.isInteger(q.audioIndex)?'<button class="ghost" type="button" data-question-audio="'+q.audioIndex+'">'+t.listen+'</button>':'')+q.options.map((o,j)=>'<label><input required type="radio" name="q'+i+'" value="'+j+'"><b lang="'+esc(q.optionLanguage || language.id)+'" dir="'+(q.optionLanguage?(q.optionLanguage==='ar'?'rtl':'ltr'):esc(language.dir))+'">'+esc(o)+'</b></label>').join('')+'</fieldset>').join('')+'<button type="submit">'+t.check+'</button><div role="status"></div></form></section>';
  if(lesson.writingPrompt) {
    const section=document.createElement('section');
    section.className='panel';
    section.innerHTML='<h2>'+t.writing+'</h2><form><label>'+esc(lesson.writingPrompt)+'<textarea name="draft" rows="5" maxlength="1400" lang="'+esc(language.id)+'" dir="'+esc(language.dir)+'"></textarea></label><button type="submit">'+t.save+'</button><div role="status"></div></form></section>';
    main.querySelector('section').after(section);
    const form=section.querySelector('form');
    const control=form.elements.draft;
    const button=form.querySelector('button');
    const status=form.querySelector('[role=status]');
    control.disabled=button.disabled=true;
    api('draft?lesson='+encodeURIComponent(lesson.id)).then(reply=>{
      control.value=reply.draft;
      control.disabled=button.disabled=false;
    }).catch(error=>{
      status.textContent=error.message;
      if(error.message===errors.login){
        const link=document.createElement('a');
        link.href='/dashboard';
        link.textContent='Кабинетга ўтиш';
        section.append(link);
      }
    });
    bindForm(form,async (data,message)=>{
      await api('draft',{lesson:lesson.id,draft:data.get('draft')});
      message.textContent='Қоралама сақланди.';
    });
  }
  if(next) main.insertAdjacentHTML('beforeend','<p class="row"><a class="button ghost" href="/courses?lesson='+encodeURIComponent(next.id)+'">'+t.next+'</a></p>');
  if(lesson.phrases) {
    const section=document.createElement('section');
    section.className='panel';
    section.innerHTML='<h2>Ёзиш ва эшитиш</h2><form id="writing"><label>Таржима қилинг <strong id="writing-prompt"></strong><input required name="phrase" autocomplete="off" maxlength="160" lang="'+esc(language.id)+'" dir="'+esc(language.dir)+'"></label><div class="row"><button type="submit">Ёзувни текшириш</button><button type="button" class="ghost" id="listen">'+t.listen+'</button><button type="button" class="ghost" id="next-phrase">Кейинги ибора</button></div><div role="status"></div></form></section>';
    main.querySelector('section').after(section);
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
      message.textContent=correct?'Тўғри.':'Дарсдаги намуна: '+expected;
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
    section.innerHTML='<h2>Талаффуз намунаси</h2><div class="row">'+samples.map((text,index)=>
      '<button class="ghost" type="button" data-sample="'+index+'">'+(lesson.passage?'Матнни эшитиш':'Эшитиш · '+esc(text))+'</button>'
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
      document.querySelector('#shapes').innerHTML='<strong>'+esc(name)+'</strong> · '+samples.map((letter,i)=>['Алоҳида','Бошида','Ўртасида','Охирида'][i]+' <b class="arabic" dir="rtl" lang="ar">'+esc(letter)+'</b>').join('　');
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
    status.textContent=result.total+' саволдан '+result.score+' та тўғри. '+result.results.map((ok,i)=>(i+1)+' — '+(ok?'тўғри':'хато')).join(' · ');
  });
}
async function dashboard() {
  const {user,progress}=await api('me');
  if(!user){
    main.innerHTML=heading('Шахсий кабинет','Натижаларингизни сақлаш учун ҳисобга киринг ёки рўйхатдан ўтинг.')+'<section class="panel"><form><label>Электрон почта<input name="email" type="email" required maxlength="254" autocomplete="email"></label><label>Парол<input name="password" type="password" required minlength="12" maxlength="128" autocomplete="current-password"></label><label>Амал <select name="mode"><option value="login">Кириш</option><option value="register">Рўйхатдан ўтиш</option></select></label><button type="submit">Давом этиш</button><div role="status"></div></form></section>';
    const form=main.querySelector('form');
    form.elements.mode.onchange=()=>form.elements.password.autocomplete=form.elements.mode.value==='register'?'new-password':'current-password';
    bindForm(form,async data=>{await api(data.get('mode'),{email:data.get('email'),password:data.get('password')});await dashboard();});
    return;
  }
  const {courses,languages}=await api('catalog?locale='+encodeURIComponent(locale));
  const reviewQueue=progress.filter(item=>item.due!==null && item.due<=Date.now());
  const titles=Object.fromEntries(courses.flatMap(c=>c.lessons.map(l=>[l.id,languages.find(language=>language.id===c.language).name+" · "+l.title])));
  main.innerHTML=heading('Шахсий кабинет',esc(user.email))+'<div class="grid"><section class="panel"><h3>Бажарилган тестлар</h3><strong>'+progress.length+'</strong></section><section class="panel"><h3>Жами балл</h3><strong>'+progress.reduce((n,p)=>n+p.score,0)+'</strong></section><section class="panel"><h3>Кунлик мақсад</h3><form><label>Дақиқа <select name="goal">'+[5,10,15,20,30].map(n=>'<option'+(n===user.goal?' selected':'')+'>'+n+'</option>').join('')+'</select></label><button type="submit">Сақлаш</button><div role="status"></div></form></section></div><section class="panel"><h2>Тест натижалари</h2>'+(progress.length ? '<ul>'+progress.map(p=>'<li>'+esc(titles[p.lesson] || p.lesson)+' — '+p.score+'/'+p.total+'</li>').join('')+'</ul>' : '<p>Тестни ишлаганингизда натижа шу ерда чиқади.</p>')+'<div class="row"><a class="button" href="/courses">Дарс танлаш</a>'+(user.role==='admin'?'<a class="button ghost" href="/admin">Админ панель</a>':'')+'<button id="logout" class="ghost">Чиқиш</button></div><div id="account-status" role="status"></div></section>';
  bindForm(main.querySelector('form'),async (data,status)=>{await api('goal',{goal:Number(data.get('goal'))});status.textContent='Мақсад сақланди.';});
  if(reviewQueue.length) main.querySelector('.grid').insertAdjacentHTML('afterend','<section class="panel"><h2>Бугун такрорлаш</h2><ul>'+reviewQueue.map(item=>'<li><a href="/courses?lesson='+encodeURIComponent(item.lesson)+'">'+esc(titles[item.lesson] || item.lesson)+'</a></li>').join('')+'</ul></section>');
  main.querySelector('#logout').onclick=async()=>{try{await api('logout');await dashboard();}catch(e){main.querySelector('#account-status').textContent=e.message;}};
}
function studio() {
  main.innerHTML=heading('Овоз студияси','Ўқишингизни ёзиб олинг ва қайта эшитинг. Ёзув шу саҳифа очиқ турганида браузерда сақланади.')+'<section class="panel"><div class="row"><button id="record">Ёзишни бошлаш</button><button id="stop" class="ghost" disabled>Тўхтатиш</button></div><label>Эшитиш тезлиги <select id="speed"><option value="1">Оддий</option><option value="0.75">Секин</option><option value="0.5">Жуда секин</option></select></label><audio controls hidden aria-label="Овоз ёзуви"></audio><div role="status"></div></section>';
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
        status.textContent='Ёзув тайёр.';start.disabled=false;
      };
      recorder.start();stop.disabled=false;status.textContent='Ёзув кетяпти. Чеклов — 60 сония.';
      timer=setTimeout(()=>stop.click(),60000);
    }catch{stream?.getTracks().forEach(track=>track.stop());status.textContent='Микрофон очилмади. Браузер рухсатини текширинг.';start.disabled=false;}
  };
  addEventListener('pagehide',()=>{clearTimeout(timer);stream?.getTracks().forEach(track=>track.stop());if(clip)URL.revokeObjectURL(clip);});
}
async function render() {
  if(path==='/studio')return studio();
  if(path==='/dashboard')return dashboard();
  if(path==='/admin'){
    const [data,catalog]=await Promise.all([api('admin'),api('catalog')]);
    main.innerHTML=heading('Админ панель','Сақланган тест натижалари: '+data.attempts)+'<section class="panel"><h2>Тариф нархлари</h2><form><label>Тариф <select name="plan">'+catalog.plans.filter(p=>p.id!=='FREE').map(p=>'<option>'+p.id+'</option>').join('')+'</select></label><label>Янги ойлик нарх, USD<input name="price" type="number" min="1" max="1000" step="0.01" required></label><button type="submit">Сақлаш</button><div role="status"></div></form></section><section class="panel"><h2>Охирги ҳисоблар</h2><ul>'+data.users.map(u=>'<li>'+esc(u.email)+' · '+esc(u.role)+'</li>').join('')+'</ul></section>';
    bindForm(main.querySelector('form'),async (f,status)=>{await api('admin/price',{plan:f.get('plan'),cents:Math.round(Number(f.get('price'))*100)});status.textContent='Нарх сақланди.';});
    return;
  }
  const {courses,alphabet,plans,languages}=await api('catalog?locale='+encodeURIComponent(locale));
  if(path==='/plans'){
    main.innerHTML=heading('Тарифлар','Ойлик режалаштирилган нархлар. Тўлов хизмати ҳали уланмаган.')+'<div class="grid">'+plans.map(p=>'<article class="panel tile"><h2>'+esc(p.id)+'</h2><h3>$'+(p.cents/100).toFixed(2)+' / ой</h3><p>'+({FREE:'Бошланғич курслар, кундалик иборалар ва тестлар.',PREMIUM:'Режалаштирилган: тўлиқ курслар, овозли машқ ва шахсий статистика.',PRO:'Режалаштирилган: AI ўқитувчи, ўқув режаси ва кенгайтирилган таҳлил.'}[p.id])+'</p>'+(p.id==='FREE'?'<a class="button" href="/courses">Курсларни очиш</a>':'')+'</article>').join('')+'</div>';
    return;
  }
  if(path==='/courses'){
    const params=new URLSearchParams(location.search);
    const lessonId=params.get('lesson');
    const course=courses.find(item=>item.lessons.some(lesson=>lesson.id===lessonId));
    if(course){
      const sequence=orderedCourses(courses,course.language).flatMap(item=>item.lessons);
      const index=sequence.findIndex(item=>item.id===lessonId);
      return lessonView(sequence[index],alphabet,languages.find(item=>item.id===course.language),sequence[index+1]);
    }
    if(lessonId){
      main.innerHTML=heading('Дарс топилмади')+'<a class="button" href="/courses">'+t.back+'</a>';
      return;
    }
    const language=languages.find(item=>item.id===params.get('language'));
    if(language){
      const languageCourses=orderedCourses(courses,language.id);
      const sequence=languageCourses.flatMap(course=>course.lessons);
      const {progress}=await api('me');
      const passed=new Set(progress.filter(item=>item.total>0 && item.score===item.total).map(item=>item.lesson));
      const next=sequence.find(item=>!passed.has(item.id));
      const completed=sequence.filter(lesson=>passed.has(lesson.id)).length;
      main.innerHTML='<p><a href="/courses">'+t.all+'</a></p>'+heading(esc(languageLabel(language)))+
        '<section class="panel"><h2>'+t.courses+'</h2><progress aria-label="Тўлиқ тўғри ишланган дарслар" max="'+sequence.length+'" value="'+completed+'"></progress><p>'+completed+' / '+sequence.length+' дарс тести тўлиқ тўғри.</p>'+
        '<a class="button" href="/courses?lesson='+encodeURIComponent((next || sequence[0]).id)+'">'+(next?t.continue:t.review)+'</a></section>'+
        tiles(languageCourses);
      return;
    }
    main.innerHTML=heading(t.choose,t.overview)+
      '<label class="language-search">'+t.choose+'<input id="language-search" type="search"></label>'+
      '<div id="language-list">'+languageTiles(languages)+'</div>';
    main.querySelector('#language-search').oninput=event=>{
      const query=event.target.value.trim().toLowerCase();
      const filtered=languages.filter(language=>[language.name,language.native,languageLabel(language)].some(value=>value.toLowerCase().includes(query)));
      main.querySelector('#language-list').innerHTML=filtered.length?languageTiles(filtered):'<p role="status">Бу номга мос тил топилмади.</p>';
    };
    return;
  }
  main.innerHTML='<section class="hero"><div><h1>'+t.choose+'</h1><p>'+t.overview+'</p><a class="button" href="/courses">'+t.courses+'</a></div><div class="ornament" aria-hidden="true">◎</div></section><h2>'+t.all+'</h2>'+languageTiles(languages.slice(0,6))+'<p class="row"><a href="/courses">'+t.all+' ('+languages.length+')</a></p>';
}
render().catch(error=>{main.innerHTML=heading('Саҳифани очиб бўлмади',esc(error.message))+'<a class="button" href="/dashboard">Кабинетга ўтиш</a>';});












