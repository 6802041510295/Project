import {registerHooks} from 'node:module'
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
registerHooks({resolve(s,c,next){try{return next(s,c)}catch(e){if(s.startsWith('.'))return next(s+'.ts',c);throw e}}})
const {passwordAuthApi}=await import('./worker/passwordAuth.ts')
const {digest}=await import('./worker/emailAuth.ts')
const db=new DatabaseSync(':memory:')
for(const f of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql'))) db.exec(fs.readFileSync('drizzle/'+f,'utf8'))
const DB={prepare(q){return {bind(...a){return {all:()=>({results:db.prepare(q).all(...a)}),first:()=>db.prepare(q).get(...a)??null}}}},batch:ss=>ss.map(s=>s.all())}
const email='test@example.org',token='a'.repeat(64)
async function act(action,password,cookie=''){
const path='/api/auth/password/'+action
return passwordAuthApi(new Request('https://example.org'+path,{method:'POST',headers:{origin:'https://example.org','content-type':'application/json',cookie},body:JSON.stringify({email,name:'Tester',password})}),{DB},path)}
const old='Before123!',fresh='After123!'
assert.equal((await act('register',old)).status,200)
assert.equal((await act('reset',fresh)).status,403)
db.prepare('insert into email_sessions(token_hash,email,expires_at) values(?,?,?)').run(await digest(token),email,Math.floor(Date.now()/1000)+900)
assert.equal((await act('reset',fresh,'__Host-dmi-email='+token)).status,200)
assert.equal(db.prepare('select count(*) n from email_sessions where password_account is not null').get().n,0)
assert.equal((await act('login',old)).status,401)
assert.equal((await act('login',fresh)).status,200)
console.log('PASS')
const headers={'oai-authenticated-user-id':'demo','oai-authenticated-user-email':'demo@example.org','Content-Type':'application/json',origin:'https://example.org'}
const path='/api/auth/password/login'
const response=await passwordAuthApi(new Request('https://example.org'+path,{method:'POST',headers,body:JSON.stringify({email,password:fresh})}),{DB},path)
assert.equal(response.status,200)
const {readIdentity}=await import('./worker/learning.ts')
headers.cookie=response.headers.get('set-cookie').split(';')[0]
assert.equal((await readIdentity(new Request('https://example.org',{headers}),{DB})).viewer.method,'password')
const {assessmentApi}=await import('./worker/assessment.ts')
const {pretest}=await import('./src/assessment/pretest.ts')
const {routeFromPath}=await import('./src/model.ts')
const {buildTree, decisionRules, decimal, matchesRule, purchases, purchaseTree, rankedSplits}=await import('./src/decisionTree/math.ts')
const {coursePath, isCoursePath}=await import('./src/courseProgress.ts')
const {baseballCounts, countsForClass, practiceMatrix, scores}=await import('./src/classification/math.ts')
assert.equal(routeFromPath('/lessons/3').topic,'3.1')
for(const path of ['/lessons/3/3.5','/lessons/3/3.5/lab','/lessons/3/3.5/quiz/practice']) {
  assert.equal(coursePath(routeFromPath(path)),path)
  assert(isCoursePath(path))
}
assert.deepEqual(baseballCounts,{TP:3,FP:1,FN:3,TN:3})
assert.deepEqual(scores(baseballCounts),{accuracy:.6,precision:.75,recall:.5,f1:.6})
assert.deepEqual(countsForClass(practiceMatrix,0),{TP:7,FP:4,FN:2,TN:27})
assert.deepEqual(countsForClass([[5,1,0],[1,3,1],[0,1,4]],1),{TP:3,FP:2,FN:2,TN:9})
assert.deepEqual(scores({TP:0,FP:0,FN:2,TN:0}),{accuracy:0,precision:null,recall:0,f1:null})
const treeLab=routeFromPath('/lessons/3/3.4.1/lab')
assert.equal(pretest(treeLab).path,'/quiz/pre/3/3.4.1')
assert.equal(coursePath(treeLab),'/lessons/3/3.4.1/lab')
assert(isCoursePath('/lessons/3/3.4.1/lab'))
assert(!isCoursePath('/lessons/3/3.4.1/video'))
const {animals, fruits, sports, classify, rank}=await import('./src/knn/data.ts')
const knnLab=routeFromPath('/lessons/3/3.4.3/lab')
assert.equal(pretest(knnLab).path,'/quiz/pre/3/3.4.3')
assert.equal(coursePath(knnLab),'/lessons/3/3.4.3/lab')
assert(isCoursePath(coursePath(knnLab)))
assert.deepEqual(rank(animals).map(row=>row.distance.toFixed(2)),['1.00','1.41','2.83','4.00','5.00'])
assert.deepEqual([1,3,5].map(k=>classify(animals,k).winners),[['A'],['B'],['B']])
assert.deepEqual(rank(fruits).map(row=>row.id),[2,5,3,1,4])
assert.deepEqual(classify(fruits,5).winners,['กล้วย','แอปเปิล'])
assert.deepEqual([1,3,5].map(k=>classify(sports,k).winners),[['แบดมินตัน'],['วิ่ง'],['ฟุตบอล','วิ่ง']])
const {weather, parcels, calculate, prediction}=await import('./src/bayes/data.ts')
const bayesLesson=routeFromPath('/lessons/3/3.4.2/likelihood')
assert.equal(pretest(bayesLesson).path,'/quiz/pre/3/3.4.2')
assert(isCoursePath(coursePath(bayesLesson)))
assert.deepEqual(calculate(weather).map(item=>item.score),[[3,8],[1,32]])
assert.equal(prediction(calculate(weather)),'ฝนตก')
const sparseWeather={...weather,samples:[weather.samples[0],weather.samples[5]]}
assert.equal(prediction(calculate(sparseWeather,['ไม่มี','ใช่'])),'ทั้งสองคลาสได้ 0 จึงยังสรุปไม่ได้จากข้อมูลชุดนี้')
assert.deepEqual(calculate(parcels).map(item=>item.score),[[10,27],[1,27]])
assert.deepEqual(calculate(parcels,['หนา','ใส่']).map(item=>item.score),[[1,27],[4,27]])
const {forward, sample, classify:classifyNeural, metrics, minMax, stepValue}=await import('./src/neural/math.ts')
const neuralLesson=routeFromPath('/lessons/3/3.4.4/evaluation')
assert.equal(pretest(neuralLesson).path,'/quiz/pre/3/3.4.4')
assert(isCoursePath(coursePath(neuralLesson)))
const neuralResult=forward(sample)
assert.deepEqual(neuralResult.activations.map(value=>value.toFixed(2)),['0.69','0.38'])
assert.equal(neuralResult.score.toFixed(2),'0.57')
assert.equal(classifyNeural(neuralResult.score,.60),'ผ่าน')
assert.equal(classifyNeural(neuralResult.score,.50),'ส่งตรวจ')
assert.equal(classifyNeural(.60,.60),'ส่งตรวจ')
assert.equal(stepValue(0),0)
assert.equal(minMax(50,20,60),.75)
assert.deepEqual(metrics(6,3,4,37),{accuracy:.86,precision:6/9,recall:.6})
assert.deepEqual(rankedSplits(purchases).map(({feature,weighted})=>[feature,decimal(weighted)]),[
  ['price','0.4636'],['promotion','0.8571'],['need','0.9650'],
])
assert.equal(decisionRules(purchaseTree).length,4)
for (const root of ['price','promotion','need']) {
  const rules=decisionRules(buildTree(purchases,undefined,root))
  assert(purchases.every(row=>rules.find(rule=>matchesRule(rule,row))?.buys===row.buys))
}
for (const [lesson,topic,count] of [['4','clustering',10],['4/4.4.1/applications','kmeans',16],['4/4.4.2','agglomerative',15]]) {
  assert.equal(pretest(routeFromPath('/lessons/'+lesson)).api,topic)
  const endpoint='/api/assessment/'+topic+'/pre'
  const run=(answers,h=headers)=>assessmentApi(new Request('https://example.org'+endpoint,{headers:h,method:answers?'POST':'GET',body:answers?JSON.stringify({answers}):undefined}),{DB},endpoint)
  assert.equal((await (await run()).json()).result,null)
  assert.equal((await run([0])).status,400)
  const saved=await (await run(Array(count).fill(0))).json()
  assert.ok(saved.result.submittedAt)
  assert.deepEqual(await (await run()).json(),saved)
  assert.deepEqual(await (await run(Array(count).fill(1))).json(),saved)
  assert.equal((await (await run(undefined,{...headers,cookie:''})).json()).result,null)
}
for (const unit of [1,2,3,5]) {
  for (const suffix of ['', '/'+unit+'.1', '/'+unit+'.1/video']) assert.equal(pretest(routeFromPath('/lessons/'+unit+suffix)),undefined)
  const endpoint='/api/assessment/unit'+unit+'/pre'
  assert.equal((await assessmentApi(new Request('https://example.org'+endpoint,{headers}),{DB},endpoint)).status,404)
}
console.log('Unit 4 only: passed')
const {datasets}=await import('./src/kmeans/practiceData.ts')
const {run}=await import('./src/kmeans/math.ts')
assert.equal(pretest(routeFromPath('/lessons/4/4.4.1/lab/practice')).api,'kmeans')
assert.equal(routeFromPath('/lessons/4/4.4.1/lab/practice').kmeansSection,'practice')
assert.equal(routeFromPath('/lessons/4/4.4.1/practice').kmeansSection,'practice')
assert.equal(datasets.length,4)
for (const ds of datasets) {
  const step = Math.floor(ds.points.length / ds.defaultK)
  const firstCenters = Array.from({length: ds.defaultK}, (_, i) => ds.points[i * step])
  const rounds=run(ds.points, firstCenters)
  assert.equal(rounds.at(-1).stable,true)
  for (const r of rounds) {
    assert.equal(r.groups.length,ds.defaultK)
    ds.points.forEach((p,i)=>{
      const distances=r.centers.map(c=>Math.hypot(p.x-c.x,p.y-c.y))
      assert.equal(distances.indexOf(Math.min(...distances)),r.assigned[i])
      distances.forEach((d,j)=>assert.ok(Math.abs(d-r.distances[i][j])<1e-9))
    })
    r.groups.forEach((g,j)=>{
      assert.ok(g.length)
      for(const axis of ['x','y']) assert.equal(r.updated[j][axis],g.reduce((sum,p)=>sum+p[axis],0)/g.length)
    })
  }
  console.log(ds.id,rounds.length,rounds.at(-1).groups.map(g=>g.map(p=>p.id).join('')))
}

for(const [topic,count] of [['clustering',10],['kmeans',16],['agglomerative',15]]) {
  const send=async(mode,answers)=>{
    const endpoint='/api/assessment/'+topic+'/'+mode
    const res=await assessmentApi(new Request('https://example.org'+endpoint,{headers,method:answers?'POST':'GET',body:answers?JSON.stringify({answers}):undefined}),{DB},endpoint)
    assert.equal(res.status,200)
    return (await res.json()).result
  }
  assert.equal((await send('pre')).correct,undefined)
  assert.equal(await send('post'),null)
  const choices=Array.from({length:count},(_,i)=>i%4)
  const summary=await send('post',choices)
  assert.deepEqual(summary.selected,choices)
  assert.equal(summary.correct.length,count)
  assert.equal(summary.score,choices.filter((v,i)=>v===summary.correct[i]).length)
  assert.deepEqual(await send('post'),summary)
  assert.deepEqual(await send('post',summary.correct),summary)
  db.exec("UPDATE "+topic+"_assessments SET choices=NULL WHERE mode='post'")
  assert.deepEqual(await send('post'),{...summary,selected:null})
  console.log('Review OK',topic,count)
}
