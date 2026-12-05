export const modes=['cards','words','sentence','dialogue','podcast','chat','roleplay','character','debate','call','photo'];
export const levels=['beginner','intermediate','advanced'];
export const goals=['everyday','travel','work'];
export const topics='cafe transport hotel weather health study work home shopping schedule'.split(' ');
export function freshState(){return {level:'beginner',goal:'everyday',cards:{},sessions:[],events:[]};}
export function practiceCards(courses){
  return courses.flatMap(course=>course.lessons.flatMap(lesson=>(lesson.phrases || []).map((p,index)=>({
    id:lesson.id+':'+index,lesson:lesson.id,index,topic:course.id.split('-scenario-')[1] || '',text:p.text,meaning:p.meaning
  }))));
}
export function updatePractice(current,event,validIds,now=Date.now()){
  if(!event || typeof event.id!=='string' || !/^[a-zA-Z0-9-]{8,64}$/.test(event.id)) throw Error('event');
  if(current.events.includes(event.id)) return current;
  const state=structuredClone(current);
  if(event.type==='profile'){
    if(!levels.includes(event.level) || !goals.includes(event.goal)) throw Error('profile');
    state.level=event.level;state.goal=event.goal;
  }else if(['bookmark','recall'].includes(event.type)){
    if(!validIds.has(event.card)) throw Error('card');
    const card=state.cards[event.card] || {saved:false,stage:0,due:0};
    if(event.type==='bookmark'){
      if(typeof event.saved!=='boolean') throw Error('bookmark');
      card.saved=event.saved;
    }else{
      if(typeof event.known!=='boolean') throw Error('recall');
      card.stage=event.known?Math.min(card.stage+1,5):0;
      card.due=now+[1/24,1,3,7,14,30][card.stage]*86400000;
    }
    state.cards[event.card]=card;
  }else if(event.type==='heard'){
    if(!topics.includes(event.topic) || !Number.isInteger(event.line) || event.line<0 || event.line>=4)throw Error('line');
    state.listening ??= {};
    const heard=new Set(state.listening[event.topic] || []);
    heard.add(event.line);
    state.listening[event.topic]=[...heard];
  }else if(event.type==='session'){
    if(!modes.includes(event.mode) || !topics.includes(event.topic) ||
       !Number.isInteger(event.seconds) || event.seconds<0 || event.seconds>3600 ||
       !Number.isInteger(event.items) || event.items<1 || event.items>200 ||
       !Number.isInteger(event.score) || event.score<0 || event.score>event.items) throw Error('session');
    const notes=event.notes;
    if(notes!==undefined && (!Array.isArray(notes) || notes.length>4 || notes.some(p=>!Array.isArray(p) || p.length!==2 || p.some(s=>typeof s!=='string' || s.length>200)))) throw Error('session');
    state.sessions.push({time:now,mode:event.mode,topic:event.topic,seconds:event.seconds,score:event.score,items:event.items,...(notes?.length?{notes}:{})});
    state.sessions=state.sessions.slice(-500);
    if(event.mode==='podcast' && state.listening)delete state.listening[event.topic];
  }else throw Error('event');
  state.events=[...state.events.slice(-999),event.id];
  return state;
}
export function streak(sessions,now=new Date()){
  const day=d=>[d.getFullYear(),d.getMonth(),d.getDate()].join('-');
  const days=new Set(sessions.map(s=>day(new Date(s.time))));
  const cursor=new Date(now);
  if(!days.has(day(cursor))) cursor.setDate(cursor.getDate()-1);
  let count=0;
  while(days.has(day(cursor))){count++;cursor.setDate(cursor.getDate()-1);}
  return count;
}
export function suggestedTopic(state){
  const path=state.goal==='travel'?['transport','hotel','cafe','shopping','schedule','weather','health','home','study','work']:
    state.goal==='work'?['work','schedule','study','transport','home','cafe','shopping','hotel','weather','health']:topics;
  const last=state.sessions.at(-1);
  const mastered=s=>!['cards','words','sentence','dialogue'].includes(s.mode) || s.score*2>=s.items;
  if(last && !mastered(last)) return last.topic;
  return path.find(topic=>!state.sessions.some(s=>s.topic===topic && mastered(s))) || path[0];
}
