import {courses} from './curriculum.mjs';
import {localizeCourse} from './localized-curriculum.mjs';

function items(language,locale){
  const ids=[language==='ar'?'letters':language+'-greetings',language+'-introductions',language+'-present',language+'-time-final',language+'-scenario-transport-reading',language+'-scenario-work-review'];
  return ids.map((id,i)=>{
    const course=courses.find(c=>c.language===language && c.lessons.some(l=>l.id===id));
    if(!course)throw Error('Unknown placement course');
    const lesson=localizeCourse(course,locale).lessons.find(l=>l.id===id);
    const question=lesson.questions[i%lesson.questions.length];
    return {...question,passage:lesson.passage};
  });
}
export function placementQuestions(language,locale){
  return items(language,locale).map(({answer,...publicItem})=>publicItem);
}
export function assessPlacement(language,locale,answers){
  const questions=items(language,locale);
  if(!Array.isArray(answers) || answers.length!==questions.length || answers.some((v,i)=>!Number.isInteger(v) || v<0 || v>=questions[i].options.length))return null;
  const results=questions.map((q,i)=>answers[i]===q.answer),score=results.filter(Boolean).length;
  return {results,score,total:results.length,level:score<3?'beginner':score<6?'intermediate':'advanced'};
}
