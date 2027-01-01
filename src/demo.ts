import type { Viewer, DemoLearningEvent } from './account/learningTypes';
import { isCoursePath } from './courseProgress';
import { videoQuestions } from './kmeans/videoQuestions';
import { kmeansPath, kmeansSections } from './model';
import { decisionTreeQuestions } from './assessment/decisionTreeQuestions';
import { knnQuestions } from './assessment/knnQuestions';
import { bayesQuestions } from './assessment/bayesQuestions';
import { neuralQuestions } from './assessment/neuralQuestions';
import { classificationQuestions } from './assessment/classificationQuestions';

const ns = 'dm-demo-v1:';
const current = ns+'active';
const reply = (data:unknown, status=200) => Response.json(data,{status});
const fail = (error:string) => reply({error},400);
const keys: Record<string,number[]> = {
  classification: classificationQuestions.map(([, , answer]) => answer),
  'decision-tree': decisionTreeQuestions.map(([, , answer]) => answer),
  knn: knnQuestions.map(([, , answer]) => answer),
  'naive-bayes': bayesQuestions.map(([, , answer]) => answer),
  'neural-network': neuralQuestions.map(([, , answer]) => answer),
  clustering: [1, 3, 1, 2, 0, 3, 2, 1, 3, 2],
  kmeans: [1, 2, 2, 0, 1, 3, 0, 2, 1, 2, 0, 1, 3, 0, 2, 3],
  agglomerative: [1, 3, 0, 2, 1, 3, 0, 2, 1, 0, 3, 2, 1, 0, 2],
};
type Account = {viewer:Viewer; salt:string; proof:string};
type Progress = {sections:string[]; seconds:number[]; ended:boolean; answers:Record<number,number>; firstSeenAt:string};
function read<T>(key:string):T|null { return JSON.parse(localStorage.getItem(ns+key) ?? 'null'); }
function save(key:string,value:unknown){localStorage.setItem(ns+key,JSON.stringify(value));}
async function proof(password:string,salt:string){
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey('raw',bytes.encode(password.normalize('NFC')),'PBKDF2',false,['deriveBits']);
  const hash = await crypto.subtle.deriveBits({name:'PBKDF2',salt:bytes.encode(salt),hash:'SHA-256',iterations:600000},key,256);
  return btoa(String.fromCharCode(...new Uint8Array(hash)));
}

export async function demoRequest(path:string, options:RequestInit={}) {
  options.signal?.throwIfAborted();
  const body = JSON.parse(String(options.body || '{}'));
  const now = new Date().toISOString();
  const active = sessionStorage.getItem(current);
  const viewer = active?.startsWith('user:') ? read<Account>(active)?.viewer : null;
  if(path==='/api/learning/session') return reply({viewer:viewer??null,emailSignIn:false,chatGptSignIn:false,googleSignIn:false});
  if(path==='/api/auth/email/sign-out'){sessionStorage.removeItem(current);return reply({});}
  if(path==='/api/auth/password/register'||path==='/api/auth/password/login'){
    const email = String(body.email||'').trim().toLowerCase();
    const name = String(body.name||'').trim();
    const key = 'user:'+email;
    const account = read<Account>(key);
    if(!/^\S+@\S+\.\S+$/.test(email)) return fail('invalid_email');
    if(path.endsWith('/register')){
      if(account) return fail('registration_unavailable');
      if(name.length<2) return fail('invalid_name');
      if(!body.password||body.password.length<8||body.password.length>128) return fail('password_length');
      const salt = crypto.randomUUID();
      const hash = await proof(body.password,salt);
      if(read(key)) return fail('registration_unavailable');
      save(key,{viewer:{name,id:crypto.randomUUID(),method:'password',role:'student'},salt,proof:hash});
    } else if(!account||await proof(body.password,account.salt)!==account.proof) return fail('invalid_credentials');
    sessionStorage.setItem(current,key);
    return reply({});
  }
  if(!viewer) return fail('sign_in_required');
  const id = viewer.id;
  const previousVideoKey = 'data:'+id;
  const progressKey = 'progress:kmeans-social:'+id;
  const videoKey = 'data:kmeans-social:'+id;
  const historyKey = 'course:'+id;
  if(path==='/api/learning/me') return reply({progress:read(progressKey)});
  if(path==='/api/learning/course'){
    const history = (read<string[]>(historyKey) ?? []).filter(isCoursePath);
    const oldSections = [...new Set([
      ...(read<Progress>(previousVideoKey)?.sections ?? []),
      ...(read<Progress>(videoKey)?.sections ?? []),
    ])];
    const previous = oldSections.flatMap(id => {
      const section = kmeansSections.find(section => section.id === id);
      return section ? [kmeansPath(section.id)] : [];
    }).filter(path => !history.includes(path));
    return reply({history: [...new Set([...previous, ...history])]});
  }
  if(path==='/api/learning/events'){
    if(id!==body.learnerId) return fail('wrong_user');
    const events = body.events as DemoLearningEvent[];
    const chapters = events.filter(event => event.type === 'chapter');
    if(chapters.some(chapter => !isCoursePath(chapter.path))) return fail('invalid_chapter');
    if(chapters.length){
      let history = read<string[]>(historyKey) ?? [];
      for(const {path} of chapters) history = [...history.filter(item => item !== path), path];
      save(historyKey, history);
    }
    const videoEvents = events.filter(event => event.type !== 'chapter');
    if(!videoEvents.length) return reply({saved:true});
    const previous = read<Progress>(previousVideoKey);
    const p:Progress=read<Progress>(videoKey)??{sections:previous?.sections??[],seconds:[],ended:false,answers:{},firstSeenAt:previous?.firstSeenAt??now};
    for(const e of videoEvents){
      if(e.type==='visit') p.sections=[...new Set([...p.sections,e.section])];
      if(e.type==='video'){p.seconds=[...new Set([...p.seconds,...e.seconds])];p.ended ||= e.ended;}
      if(e.type==='answer') p.answers[e.question]??=e.choice;
    }
    save(videoKey,p);
    save(progressKey,{firstSeenAt:p.firstSeenAt,lastSeenAt:now,sections:p.sections.length,watched:p.seconds.length,
      ended:p.ended,answered:Object.keys(p.answers).length,score:videoQuestions.filter((q,i)=>p.answers[i]===q.answer).length});
    return reply({saved:true});
  }
  const match=path.match(/^\/api\/assessment\/(classification|clustering|kmeans|agglomerative|decision-tree|knn|naive-bayes|neural-network)\/(pre|post)$/);
  if(match){
    const key='quiz:'+id+path;
    if(options.method==='POST'&&!read(key)){
      const correct=keys[match[1]], selected=body.answers;
      if(!Array.isArray(selected)||selected.length!==correct.length) return fail('invalid_answers');
      const score=correct.filter((c,i)=>selected[i]===c).length;
      save(key,{score,submittedAt:now,...(match[2]==='post'?{correct,selected}:{})});
    }
    return reply({result:read(key)});
  }
  return fail('unavailable');
}
