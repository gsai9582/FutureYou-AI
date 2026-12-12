const test=require('node:test')
const assert=require('node:assert/strict')
const {mkdtempSync,rmSync}=require('node:fs')
const {tmpdir}=require('node:os')
const {join}=require('node:path')
const {createServer}=require('./server')
const {calculate}=require('./planner')
const input={role:0,hours:6,known:['Python','SQL'],year:0,topic:0,level:'Undergraduate'}

test('five role roadmaps and practice estimates',()=>{
  assert.equal(calculate(input).weeks,24)
  assert.equal(calculate({...input,hours:12}).weeks,12)
  for(let role=0;role<5;role++)assert.equal(calculate({...input,role}).tasks.length,5)
})

test('preview, save, restart, isolation, validation and deletion',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'futureyou-'))
  let server
  const start=async()=>{
    server=createServer(dir)
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  }
  const stop=()=>new Promise(resolve=>server.close(resolve))
  t.after(async()=>{if(server.listening)await stop();rmSync(dir,{recursive:true,force:true})})
  await start()
  const call=(method,body,cookie='',route='plan')=>fetch('http://127.0.0.1:'+server.address().port+'/api/'+route,{
    method,headers:{'X-Planner':'1','Content-Type':'application/json',cookie},body:JSON.stringify(body)})
  assert.equal((await (await call('POST',input,'','preview')).json()).weeks,24)
  for(const invalid of [{hours:0},{year:5},{known:['bogus']},{topic:-1},{role:9},{level:null}])
    assert.equal((await call('PUT',{...input,...invalid})).status,400)
  assert.equal((await call('PUT',{...input,foo:'x'.repeat(5000)})).status,413)
  const saved=await call('PUT',{...input,name:'Do not save'})
  const cookie=saved.headers.get('set-cookie').split(';')[0]
  assert.match(saved.headers.get('set-cookie'),/HttpOnly/)
  assert.deepEqual((await (await call('GET')).json()).plan,null)
  await stop()
  await start()
  const read=async()=> (await (await call('GET',undefined,cookie)).json()).plan
  assert.deepEqual(await read(),input)
  await call('PUT',{...input,hours:10},cookie)
  assert.equal((await read()).hours,10)
  await call('DELETE',undefined,cookie)
  assert.equal(await read(),null)
})

