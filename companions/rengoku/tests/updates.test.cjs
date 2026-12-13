'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {create,parse,newer,META,INSTALL,RESULT,AUTO,LEASE}=require('../src/updates');
const header=fs.readFileSync(path.join(__dirname,'../Rengoku-Bottom-Patrol.meta.js'),'utf8');
const release=require('../package.json').version;
const at=version=>header.replace(/(@version\s+)\S+/,(_,prefix)=>prefix+version);
function fixture(t,options={}){
  const memory=options.memory||new Map();
  let time=200000000,calls=0;
  const u=create({current:release,preview:false,foreground:()=>true,now:()=>time,
    read:(k,d)=>memory.get(k)??d,write:(k,v)=>{memory.set(k,v);return true;},
    settle:async()=>{},request:async()=>{calls++;return '9.1.0';},...options});
  t.after(u.pause);
  return {u,memory,count:()=>calls,advance:ms=>{time+=ms;}};
}
test('the installed metadata and both update URLs agree with the checker',()=>{
  assert.equal(parse(header),release);
  assert.ok(header.includes('@updateURL    '+META));
  assert.ok(header.includes('@downloadURL  '+INSTALL));
  assert.ok(newer('2.10.0','2.9.99'));
  assert.equal(newer('2.2','2.2.0'),false);
  assert.equal(newer('2.1.99','2.2.0'),false);
  assert.equal(parse(at('9.2.1').replaceAll('\n','\r\n')),'9.2.1');
});
test('wrong scripts, duplicate fields, executable suffixes and malformed versions fail closed',()=>{
  for(const text of [header.replace('aseerr-rengoku-patrol','other'),header.replace('Rengoku','other'),
    header.replace('// @author','// @version 11.1\n// @author'),header+'alert(1)',header+' '.repeat(9000),
    at('2.1.1-beta'),at('9.9<script>'),at('02.3'),at('9.200000000'),'<html>Error</html>']){
    assert.throws(()=>parse(text));
  }
});
test('only one foreground tab checks daily, while manual checks can bypass the daily timer',async t=>{
  const a=fixture(t),b=fixture(t,{memory:a.memory});
  await Promise.all([a.u.check(false),b.u.check(false),a.u.check(false)]);
  assert.equal(a.count()+b.count(),1);
  assert.equal(a.memory.get(RESULT).latest,'9.1.0');
  b.advance(86400000-1);await b.u.check(false);
  assert.equal(a.count()+b.count(),1);
  b.advance(1);await b.u.check(false);
  assert.equal(a.count()+b.count(),2);
  await b.u.check();assert.equal(a.count()+b.count(),3);
});
test('preview, hidden pages, opt-out and unavailable shared storage suppress automatic traffic',async t=>{
  const sim=fixture(t,{preview:true});await sim.u.check();await sim.u.check(false);assert.equal(sim.count(),0);
  for(const opts of [{foreground:()=>false},{memory:new Map([[AUTO,false]])},{write:()=>false}]){
    const f=fixture(t,opts);
    await f.u.check(false);assert.equal(f.count(),0);
    await f.u.check();assert.equal(f.count(),1);
  }
});
test('a tab that loses focus during coordination yields the check and leaves no stale reservation',async t=>{
  let focused=true;
  const f=fixture(t,{foreground:()=>focused,settle:async()=>{focused=false;}});
  await f.u.check(false);
  assert.equal(f.count(),0);assert.equal(f.memory.get(LEASE),null);
  const other=fixture(t,{memory:f.memory});await other.u.check(false);
  assert.equal(other.count(),1);
});
test('manager only reads anonymous metadata and retains last valid release across errors',async t=>{
  let response,request;
  const source=fs.readFileSync(path.join(__dirname,'../src/updates.js'),'utf8');
  const context=vm.createContext({module:{exports:{}},setTimeout,clearTimeout,GM_xmlhttpRequest:options=>{
    request=options;options.onload(response);return {abort(){}};
  }});
  vm.runInContext(source,context);
  const memory=new Map();
  const updater=context.module.exports.create({current:release,preview:false,foreground:()=>true,
    read:(k,d)=>memory.get(k)??d,write:(k,v)=>{memory.set(k,v);return true;},settle:async()=>{}});
  t.after(updater.pause);
  response={status:200,finalUrl:META,responseText:at('9.3.2')};await updater.check(false);
  assert.equal(request.url,META);assert.equal(request.anonymous,true);assert.equal(request.redirect,'error');
  assert.equal(request.method,'GET');assert.equal('data' in request,false);
  assert.equal(memory.get(RESULT).latest,'9.3.2');
  for(response of [{status:404},{status:200,finalUrl:'https://example.org/',responseText:at('9.5.0')},{status:200,responseText:'garbage'}]){
    await updater.check();
    assert.equal(memory.get(RESULT).latest,'9.3.2');assert.equal(memory.get(RESULT).failed,true);
  }
  response={status:200,finalUrl:META,responseText:header};
  await updater.check();assert.equal(memory.get(RESULT).failed,false);assert.equal(memory.get(RESULT).latest,release);
});
