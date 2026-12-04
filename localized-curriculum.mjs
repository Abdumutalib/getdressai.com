import {courses} from './curriculum.mjs';
import {foundationCopy} from './foundation-copy.mjs';
import {messages} from './locale.mjs';
import {learningCopy} from './learning-copy.mjs';
import {latinCourse,localizeScenario} from './scenarios.mjs';

const foundation=courses.filter(course=>!course.id.includes('-scenario-'));
const equivalents=new Map();
for(const course of foundation){
  const byMeaning=equivalents.get(course.language) || new Map();
  for(const lesson of course.lessons)
    for(const phrase of lesson.phrases || []) byMeaning.set(phrase.meaning,phrase.text);
  equivalents.set(course.language,byMeaning);
}
// The Arabic introductory track starts with letters rather than a greeting unit.
for(const [meaning,text] of Object.entries({'Салом':'مرحباً','Раҳмат':'شكراً','Хайр':'إلى اللقاء','Илтимос':'من فضلك'}))
  equivalents.get('ar').set(meaning,text);

const letterPrompts=new Map(foundation.filter(c=>['alphabet','grammar','reading'].includes(c.id))
  .flatMap(c=>c.lessons.flatMap(l=>l.questions)).map((q,i)=>[q.prompt,['bāʾ','mīm','qāf','kasra','ḍamma','sukūn','قـ…'][i]]));
const readingAnswers={'Кутубхонада':'library','Мактабда':'school','Уйда':'home','Тўққизда':'nine','Саккизда':'eight','Ўнда':'ten'};
const targetMeanings=new Map();
for(const course of foundation){
  const words=targetMeanings.get(course.language) || new Map();
  for(const lesson of course.lessons){
    for(const phrase of lesson.phrases || []) words.set(phrase.text,phrase.meaning);
  }
  targetMeanings.set(course.language,words);
}
function localizeQuestion(q,language,locale) {
  const labels=foundationCopy[locale];
  const meaning=targetMeanings.get(language).get(q.options[q.answer]);
  if(meaning) return {...q,prompt:messages[locale].translate+' '+equivalents.get(locale).get(meaning)};
  if(letterPrompts.has(q.prompt)) return {...q,prompt:letterPrompts.get(q.prompt)};
  const options=q.options.map(option=>labels[readingAnswers[option]]);
  if(options.some(option=>!option)) throw Error('Missing curriculum translation: '+q.prompt);
  return {...q,prompt:labels[q.options[q.answer]==='Кутубхонада'?'where':'when'],options,optionLanguage:locale};
}
export function localizeCourse(course,locale){
  if(locale==='uz') return course;
  if(locale==='uz-Latn'){
    const result=latinCourse(course);
    // Russian examples embedded in the grammar note must retain their target script.
    if(course.language==='ru'){
      const tips=learningCopy[locale];
      for(const l of result.lessons) l.intro=({'ru-present':tips.presentTip,'ru-future-plans':tips.futureTip,'ru-past-events':tips.pastTip})[l.id] || l.intro;
    }
    return result;
  }
  if(course.id.includes('-scenario-')) return localizeScenario(course,locale);
  const labels=foundationCopy[locale], copy=messages[locale];
  const tips=learningCopy[locale];
  const shortId=id=>id.startsWith(course.language+'-')?id.slice(course.language.length+1):id;
  const localized=course.lessons.map(lesson=>{
    const id=shortId(lesson.id);
    const instruction={present:tips.presentTip,'past-events':tips.pastTip,'future-plans':tips.futureTip}[id];
    return {...lesson,title:labels[id],intro:instruction || (lesson.passage?copy.read:lesson.phrases?copy.translate:labels[id]),
      ...(lesson.phrases?{phrases:lesson.phrases.map(p=>({...p,meaning:equivalents.get(locale).get(p.meaning)}))}:{}),
      ...(lesson.writingPrompt?{writingPrompt:id==='time-final'?labels.timeTask:labels.weekTask}:{}),
      questions:lesson.questions.map(q=>localizeQuestion(q,course.language,locale))};
  });
  return {...course,title:labels[shortId(course.id)],description:localized.map(l=>l.title).join(' · '),lessons:localized};
}
