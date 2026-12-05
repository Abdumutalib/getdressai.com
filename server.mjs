import {localizeCourse} from './localized-curriculum.mjs';
import {selectLocale} from './locale.mjs';
import {createPronunciation} from './pronunciation.mjs';
import {createServer} from 'node:http';
import {realpathSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {randomBytes, scryptSync, timingSafeEqual, createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {courses, lessons, alphabet, grade, languages} from './curriculum.mjs';
import {freshState,practiceCards,updatePractice} from './practice-state.mjs';
import {createTutor} from './tutor.mjs';
import {createBilling} from './billing.mjs';
import {createAssessment} from './speech-assessment.mjs';
import {placementQuestions,assessPlacement} from './placement.mjs';
import {wordCards} from './words.mjs';

const production = process.env.NODE_ENV === 'production';
if (production && !process.env.APP_ORIGIN?.startsWith('https://')) throw Error('HTTPS APP_ORIGIN required');
const db = new DatabaseSync(process.env.DB_PATH || 'quran.sqlite');
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, pass TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'student', goal INTEGER NOT NULL DEFAULT 10);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS progress(user_id INTEGER NOT NULL REFERENCES users(id), lesson TEXT NOT NULL, score INTEGER NOT NULL, total INTEGER NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY(user_id,lesson));
CREATE TABLE IF NOT EXISTS reviews(user_id INTEGER NOT NULL REFERENCES users(id),lesson TEXT NOT NULL, due INTEGER NOT NULL, streak INTEGER NOT NULL, PRIMARY KEY(user_id,lesson));
CREATE TABLE IF NOT EXISTS drafts(user_id INTEGER NOT NULL REFERENCES users(id),lesson TEXT NOT NULL, draft TEXT NOT NULL, PRIMARY KEY(user_id,lesson));
CREATE TABLE IF NOT EXISTS learning_preferences(user_id INTEGER PRIMARY KEY REFERENCES users(id),target_language TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS practice_progress(user_id INTEGER REFERENCES users(id),language TEXT NOT NULL,data TEXT NOT NULL,PRIMARY KEY(user_id,language));
CREATE TABLE IF NOT EXISTS plans(id TEXT PRIMARY KEY, cents INTEGER NOT NULL CHECK(cents BETWEEN 0 AND 100000)); 
INSERT OR IGNORE INTO plans VALUES('FREE',0),('PREMIUM',999),('PRO',1999);
CREATE TABLE IF NOT EXISTS limits(id TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);`);
db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now());
db.prepare('DELETE FROM limits WHERE expires <= ?').run(Date.now());

const pronunciation = createPronunciation(db);
const tutor=createTutor(db);
const billing=createBilling(db);
const assessment=createAssessment(db);
const allCards=new Map(languages.map(({id})=>[id,new Set([...practiceCards(courses.filter(c=>c.language===id)),...wordCards(id,'en')].map(c=>c.id))]));
const readPractice=db.prepare('SELECT data FROM practice_progress WHERE user_id=? AND language=?');
const writePractice=db.prepare('INSERT INTO practice_progress VALUES(?,?,?) ON CONFLICT(user_id,language) DO UPDATE SET data=excluded.data');
function practiceState(user,language){
  const row=user && readPractice.get(user.id,language);
  return row?JSON.parse(row.data):freshState();
}
const hash = value => createHash('sha256').update(value).digest('hex');
const encode = password => {
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + scryptSync(password,salt,64).toString('hex');
};
const dummy = encode('timing-only');
const verify = (password, encoded) => {
  const [salt,value] = encoded.split(':');
  return timingSafeEqual(scryptSync(password,salt,64),Buffer.from(value,'hex'));
};
// systemd launches through the current release symlink. Node resolves the module URL.
const invoked = import.meta.main ?? (process.argv[1] && pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url);
if (invoked && process.argv[2] === '--promote') {
  const change = db.prepare("UPDATE users SET role='admin' WHERE email=?").run(process.argv[3]?.toLowerCase() || '');
  if (!change.changes) process.exitCode = 1;
}
const files = {'/app.mjs':['app.mjs','text/javascript'], '/locale.mjs':['locale.mjs','text/javascript'], '/learning-copy.mjs':['learning-copy.mjs','text/javascript'], '/style.css':['style.css','text/css']};
for(const name of ['language-route','practice-copy','practice','practice-state','dialogues','speech-recorder','words']){
  files['/'+name+'.mjs']=[name+'.mjs','text/javascript'];
}
export async function handler(req,res) {
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Permissions-Policy','microphone=(self), camera=(), geolocation=()');
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' blob:; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    if (production) res.setHeader('Strict-Transport-Security','max-age=31536000');
    const json = (status,data) => {
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      res.end(JSON.stringify(data));
    };
    try {
      const url = new URL(req.url,'http://localhost');
      const path = url.pathname;
      if (!path.startsWith('/api/')) {
        const entry = files[path] || (['/','/courses','/practice','/studio','/dashboard','/plans','/admin'].includes(path) ? ['index.html','text/html'] : null);
        if (!entry || req.method !== 'GET') return json(404,{error:'not_found'});
        const body=await readFile(new URL(entry[0],import.meta.url));
        res.writeHead(200,{'Content-Type':entry[1]+'; charset=utf-8'});
        return res.end(body);
      }
      const method = req.method;
      if (method !== 'GET' && method !== 'POST') return json(405,{error:'method'});
      const isWebhook=method==='POST' && path==='/api/billing/webhook';
      if (method === 'POST' && !isWebhook && req.headers.origin !== (process.env.APP_ORIGIN || 'http://' + req.headers.host)) return json(403,{error:'origin'});
      const token = req.headers.cookie?.match(/(?:^|; )quran_session=([a-f0-9]{64})(?:;|$)/)?.[1];
      const user = token && db.prepare('SELECT users.id,email,role,goal,target_language FROM users JOIN sessions ON users.id=sessions.user_id LEFT JOIN learning_preferences ON learning_preferences.user_id=users.id WHERE token=? AND expires>?').get(hash(token),Date.now());
      const cookie = (value,age) => res.setHeader('Set-Cookie',`quran_session=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${production ? '; Secure' : ''}`);
      if (method === 'GET' && path === '/api/catalog') {
        const preferences=(req.headers['accept-language'] || '').split(',').map(entry=>{
          const [tag,weight]=entry.trim().split(/\s*;\s*q=/i);
          return {tag,q:weight===undefined?1:Number(weight)};
        }).filter(entry=>entry.tag && entry.q>0 && entry.q<=1).sort((a,b)=>b.q-a.q).map(entry=>entry.tag);
        const locale=selectLocale(url.searchParams.get('locale'),preferences.length?preferences:['uz']);
        const target=url.searchParams.get('language');
        const lessonId=url.searchParams.get('lesson');
        const selected=lessonId?courses.find(c=>c.lessons.some(l=>l.id===lessonId))?.language:target;
        if((target && !languages.some(l=>l.id===target)) || (lessonId && !selected)) return json(404,{error:'not_found'});
        const displayCourses=url.searchParams.get('view')==='languages'?[]:
          courses.filter(c=>!selected || c.language===selected).map(course=>localizeCourse(course,locale));
        const letterNames='ألف باء تاء ثاء جيم حاء خاء دال ذال راء زاي سين شين صاد ضاد طاء ظاء عين غين فاء قاف كاف لام ميم نون هاء واو ياء'.split(' ');
        const displayAlphabet=locale==='uz'?alphabet:alphabet.map((a,i)=>({...a,name:letterNames[i]}));
        const equivalents={};
        if(lessonId && selected && lessonId.startsWith(selected+'-')){
          const suffix=lessonId.slice(selected.length);
          for(const language of languages){
            const id=language.id+suffix;
            if(lessons.some(l=>l.id===id)) equivalents[language.id]=id;
          }
        }
        return json(200,{alphabet:displayAlphabet,languages,locale,equivalents,courses:displayCourses.map(course=>({
          ...course,lessons:course.lessons.map(lesson=>({
            ...lesson,questions:lesson.questions.map(({answer,...question})=>question)
          }))
        })),plans:db.prepare('SELECT * FROM plans ORDER BY cents').all()});
      }
      if (method === 'GET' && path === '/api/draft') {
        if(!user) return json(401,{error:'login'});
        const lesson=url.searchParams.get('lesson');
        if(!lessons.some(item=>item.id===lesson && item.writingPrompt)) return json(404,{error:'not_found'});
        const saved=db.prepare('SELECT draft FROM drafts WHERE user_id=? AND lesson=?').get(user.id,lesson);
        return json(200,{draft:saved?.draft || ''});
      }
      if (method === 'GET' && path === '/api/me') return json(200,{user:user || null, progress:user ? db.prepare('SELECT lesson,score,total,updated,due FROM progress LEFT JOIN reviews USING(user_id,lesson) WHERE user_id=? ORDER BY updated DESC').all(user.id) : []});
      if(method==='GET' && path==='/api/practice'){
        const lang=url.searchParams.get('language');
        if(!allCards.has(lang)) return json(400,{error:'language'});
        return json(200,{state:practiceState(user,lang),tutor:tutor.enabled,assessment:assessment.enabled});
      }
      if(method==='GET' && path==='/api/billing')return json(200,{enabled:billing.enabled,plan:billing.plan(user)});
      if(method==='GET' && path==='/api/placement'){
        const lang=url.searchParams.get('language');
        if(!allCards.has(lang))return json(400,{error:'language'});
        return json(200,{questions:placementQuestions(lang,selectLocale(url.searchParams.get('from'),['uz']))});
      }
      if (path.startsWith('/api/admin')) {
        if (user?.role !== 'admin') return json(403,{error:'forbidden'});
        if (method === 'GET' && path === '/api/admin') return json(200,{users:db.prepare('SELECT id,email,role,goal FROM users ORDER BY id DESC LIMIT 100').all(), attempts:db.prepare('SELECT count(*) AS total FROM progress').get().total});
      }
      if (method !== 'POST') return json(404,{error:'not_found'});
      if (path === '/api/logout') {
        if(token) db.prepare('DELETE FROM sessions WHERE token=?').run(hash(token));
        cookie('',0);
        return json(200,{ok:true});
      }
      const isAudio=path==='/api/assessment';
      if (!req.headers['content-type']?.startsWith(isAudio?'audio/wav':'application/json')) return json(415,{error:'format'});
      const maxBody=isAudio?480044:path==='/api/tutor'?400000:isWebhook?256000:8192;
      if (Number(req.headers['content-length']) > maxBody) return json(413,{error:'size'});
      const chunks=[];
      let size=0;
      for await (const chunk of req) {
        size+=chunk.length;
        if (size > maxBody) return json(413,{error:'size'});
        chunks.push(chunk);
      }
      if(isAudio){
        const idx=url.searchParams.get('index');
        const r=await assessment.assess(user,url.searchParams.get('lesson'),/^\d+$/.test(idx || '')?Number(idx):-1,Buffer.concat(chunks));
        return json(r.status,r.error?{error:r.error}:{scores:r.scores,words:r.words});
      }
      if(isWebhook){
        const result=await billing.webhook(Buffer.concat(chunks),req.headers['stripe-signature']);
        return json(result.status,{received:result.status===200});
      }
      let body;
      try { body=JSON.parse(Buffer.concat(chunks)); } catch { return json(400,{error:'format'}); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return json(400,{error:'format'});
      if(path==='/api/placement'){
        if(!allCards.has(body.language))return json(400,{error:'language'});
        const result=assessPlacement(body.language,selectLocale(body.from,['uz']),body.answers);
        return result?json(200,result):json(400,{error:'answers'});
      }
      if(path==='/api/tutor'){
        const result=await tutor.reply(user,body,billing.plan(user));
        return json(result.status,result.turn || {error:result.error});
      }
      if (path === '/api/pronunciation') {
        const result=await pronunciation(body.lesson,body.index);
        if(result.status!==200) return json(result.status,{error:result.error});
        res.writeHead(200,{'Content-Type':'audio/mpeg','Content-Length':result.audio.length,'Cache-Control':'no-store'});
        return res.end(result.audio);
      }
      if (path === '/api/login' || path === '/api/register') {
        const {email:raw,password} = body;
        const email = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
        if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== 'string' || password.length < 12 || password.length > 128) return json(400,{error:'credentials_format'});
        const now=Date.now();
        const limit=db.prepare('INSERT INTO limits VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET count=CASE WHEN expires<=? THEN 1 ELSE count+1 END, expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING count');
        const ipLimit=limit.get('ip:'+req.socket.remoteAddress,now+900000,now,now).count;
        if(ipLimit>40 || limit.get('email:'+hash(email),now+900000,now,now).count>10) return json(429,{error:'rate'});
        let account=db.prepare('SELECT id,pass FROM users WHERE email=?').get(email);
        if(path==='/api/register') {
          if(account) return json(409,{error:'exists'});
          account={id:db.prepare('INSERT INTO users(email,pass) VALUES (?,?)').run(email,encode(password)).lastInsertRowid};
        } else if (!verify(password,account?.pass || dummy) || !account) return json(401,{error:'credentials'});
        const next=randomBytes(32).toString('hex');
        if(token) db.prepare('DELETE FROM sessions WHERE token=?').run(hash(token));
        db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(hash(next),account.id,now+604800000);
        cookie(next,604800);
        return json(200,{ok:true});
      }
      if(path==='/api/grade') {
        const lesson=lessons.find(item=>item.id===body.lesson);
        const result=lesson && grade(lesson,body.answers);
        if(!result) return json(400,{error:'answers'});
        if(user) {
          const now=Date.now();
          db.exec('BEGIN IMMEDIATE');
          try {
            db.prepare(`INSERT INTO progress VALUES (?,?,?,?,?)
              ON CONFLICT(user_id, lesson) DO UPDATE SET score=excluded.score,total=excluded.total,updated=excluded.updated
              WHERE excluded.score>=progress.score`).run(user.id,lesson.id,result.score,result.total,now);
            const previous=db.prepare('SELECT due,streak FROM reviews WHERE user_id=? AND lesson=?').get(user.id,lesson.id);
            if(result.score<result.total || !previous || previous.due<=now){
              const streak=result.score===result.total ? Math.min((previous?.streak || 0)+1,5) : 0;
              const hours=[0,24,72,168,336,720][streak];
              db.prepare('INSERT INTO reviews VALUES(?,?,?,?) ON CONFLICT(user_id,lesson) DO UPDATE SET due=excluded.due, streak=excluded.streak').run(user.id,lesson.id,now+hours*3600000,streak);
            }
            db.exec('COMMIT');
          } catch(error) {
            db.exec('ROLLBACK');
            throw error;
          }
        }
        return json(200,{...result,savedToAccount:Boolean(user)});
      }
      if(!user) return json(401,{error:'login'});
      if(path==='/api/billing/checkout' || path==='/api/billing/portal'){
        const result=path.endsWith('/checkout')?await billing.checkout(user,body.plan):await billing.portal(user);
        return json(result.status,result.error?{error:result.error}:{url:result.url});
      }
      if(path==='/api/practice'){
        if(!allCards.has(body.language)) return json(400,{error:'language'});
        db.exec('BEGIN IMMEDIATE');
        try{
          const state=updatePractice(practiceState(user,body.language),body.event,allCards.get(body.language));
          writePractice.run(user.id,body.language,JSON.stringify(state));
          db.exec('COMMIT');
          return json(200,{state});
        }catch(e){
          db.exec('ROLLBACK');
          if(['event','card','profile','session','bookmark','recall'].includes(e.message)) return json(400,{error:'practice'});
          throw e;
        }
      }
      if(path==='/api/target'){
        if(!languages.some(language=>language.id===body.language)) return json(400,{error:'language'});
        db.prepare('INSERT INTO learning_preferences VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET target_language=excluded.target_language').run(user.id,body.language);
        return json(200,{ok:true});
      }
      if(path==='/api/draft') {
        if(typeof body.draft!=='string' || body.draft.length>1400 || !lessons.some(item=>item.id===body.lesson && item.writingPrompt)) return json(400,{error:'draft'});
        db.prepare('INSERT INTO drafts VALUES(?,?,?) ON CONFLICT(user_id,lesson) DO UPDATE SET draft=excluded.draft').run(user.id,body.lesson,body.draft);
        return json(200,{ok:true});
      }
      if(path==='/api/goal') {
        if(![5,10,15,20,30].includes(body.goal)) return json(400,{error:'goal'});
        db.prepare('UPDATE users SET goal=? WHERE id=?').run(body.goal,user.id);
        return json(200,{ok:true});
      }
      if(path==='/api/admin/price') {
        if(!['PREMIUM','PRO'].includes(body.plan) || !Number.isInteger(body.cents) || body.cents<100 || body.cents>100000) return json(400,{error:'price'});
        db.prepare('UPDATE plans SET cents=? WHERE id=?').run(body.cents,body.plan);
        return json(200,{ok:true});
      }
      return json(404,{error:'not_found'});
    } catch(error) {
      console.error('Request failed',error.code || error.name);
      if (!res.headersSent) json(500,{error:'server'});
      else res.end();
    }
}
if (invoked && process.argv[2] !== '--promote') {
  createServer(handler).listen(Number(process.env.PORT || 4173),process.env.BIND_HOST || '127.0.0.1',()=>console.log('DUNYO TILI AI listening'));
}
export function closeDatabase() { db.close(); }






