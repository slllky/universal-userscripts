// Run after the build with Playwright and Chromium. Only the test copy exposes
// its shadow root. Click actual screen coordinates to catch overlay mistakes.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium,firefox} = require('playwright');
const source = fs.readFileSync(path.resolve(__dirname, '../Adventure-Time-Ooo-Crew.user.js'), 'utf8');
const preview = fs.readFileSync(path.resolve(__dirname, '../Ooo-Crew-Preview.html'), 'utf8');
const seen = 'ooo-crew.tutorial.v1', welcome = 'ooo-crew.welcomed.v1';
const prefs = 'ooo-crew.settings.v1', stamps = 'ooo-crew.memories.v1';
const old = {[prefs]:{theme:'night',selected:['jake'],motion:'gentle'},[stamps]:['snack'],[welcome]:true};

(async()=>{
  const browser = process.argv.includes('--firefox') ? await firefox.launch() : await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const errors = [];
  try {
    async function launch(saved={}, mode='') {
      const p = await browser.newPage({viewport:{width:1180,height:780}});
      p.setDefaultTimeout(4500);
      p.on('pageerror',e=>errors.push(e.message));
      await p.addInitScript(data=>{
        const attach = Element.prototype.attachShadow;
        Element.prototype.attachShadow = function(o){
          const s=attach.call(this,o);
          if(this.id==='aseerr-ooo-crew')window.guide=s;
          return s;
        };
        window.q=selector=>window.guide.querySelector(selector);
        window.store=data;
        window.menus={};
        window.requests=[];
        Object.assign(window,{
          GM_getValue:(key,d)=>key in data?structuredClone(data[key]):d,
          GM_setValue:(key,v)=>{data[key]=structuredClone(v);},
          GM_registerMenuCommand:(label,fn)=>{menus[label]=fn;},
          GM_xmlhttpRequest:r=>requests.push(r.url)
        });
      },{'ooo-crew.updates.auto':false,...saved});
      await p.route('**/*',r=>r.request().resourceType()==='document'
        ?r.fulfill({contentType:'text/html',body:mode==='preview'?preview:
          '<!doctype html><body style="height:3500px;margin:0"><input><dialog>Existing dialog</dialog></body>'})
        :r.abort());
      await p.goto('https://example.test/');
      if(mode!=='preview'){
        await p.evaluate(mode=>{
          if(mode==='typing')document.querySelector('input').focus();
          if(mode==='dialog')document.querySelector('dialog').showModal();
          if(!mode)window.scrollTo(0,610);
        },mode);
        await p.evaluate(source);
      }
      await p.waitForFunction(()=>window.guide && q('.crew-member'));
      const click=async selector=>{
        const [x,y]=await p.evaluate(sel=>{
          const r=q(sel).getBoundingClientRect();
          return [r.x+r.width/2,r.y+r.height/2];
        },selector);
        await p.mouse.click(x,y);
      };
      const active=()=>p.evaluate(()=>q('.tour').open);
      const step=()=>p.evaluate(()=>q('.tour-count').textContent);
      const menu=()=>p.evaluate(()=>{menus['Ooo Crew — guided tutorial']();});
      return {p,click,active,step,menu};
    }
    const next='[data-tour=next]';
    for(const [width,height,mode] of [[1180,780,''],[390,740,'preview'],[320,480,''],[640,360,'']]){
      const {p,active,click,step} = await launch({},mode);
      assert.ok(await active());
      await p.setViewportSize({width,height});
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
      for(let n=1;n<=10;n++){
        assert.equal(await step(),'Step '+n+' of 10');
        const result=await p.evaluate(()=>{
          const r=q('.tour-spot').getBoundingClientRect(), c=q('.tour-card').getBoundingClientRect();
          const onScreen=b=>b.width>0&&b.height>0&&b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight;
          const apart=c.right<=r.left||c.left>=r.right||c.bottom<=r.top||c.top>=r.bottom;
          const text=q('.tour-text');
          return [onScreen(r),onScreen(c),apart,text.scrollHeight<=text.clientHeight+1,
            q('.tour-card').scrollWidth<=q('.tour-card').clientWidth+1];
        });
        assert.deepEqual(result,[true,true,true,true,true],width+'x'+height+' step '+n+' '+result);
        if(n===3){
          await click('[data-tour=back]');
          assert.equal(await step(),'Step 2 of 10');
          await p.keyboard.press('ArrowRight');
          assert.equal(await step(),'Step 3 of 10');
        }
        if(n===10)assert.equal(await p.evaluate(()=>q('[data-tour=next]').textContent),'Finish');
        await click(next);
      }
      assert.equal(await active(),false);
      assert.equal(await p.evaluate(()=>q('.book').hidden),false);
      assert.equal(await p.evaluate(()=>q('.page').id),'page-crew');
      assert.equal(await p.evaluate(()=>store['ooo-crew.tutorial.v1']),true);
      assert.deepEqual(await p.evaluate(()=>requests),[]);
      assert.equal(await p.evaluate(()=>Object.hasOwn(store,'ooo-crew.settings.v1')||Object.hasOwn(store,'ooo-crew.memories.v1')),false);
      if(!mode)assert.equal(await p.evaluate(()=>window.scrollY),610);
      await p.close();
      console.log('Walkthrough passed at '+width+'x'+height+' '+mode);
    }
    // A returning installation gets the tour once and keeps its collapsed state.
    const {p,click,active,menu,step}=await launch(old);
    assert.equal(await active(),true);
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!q('.tour').open);
    assert.equal(await p.evaluate(()=>q('.book').hidden),true);
    await click('.launcher');
    await click('#tab-style');
    const scroll=await p.evaluate(()=>{q('.page').scrollTop=325;return q('.page').scrollTop;});
    assert.ok(scroll>0);
    await click('.tutorial');
    for(let i=0;i<4;i++)await click(next);
    await p.keyboard.press('ArrowLeft');
    assert.equal(await step(),'Step 4 of 10');
    await click('[data-tour=skip]');
    assert.equal(await active(),false);
    assert.deepEqual(await p.evaluate(()=>[q('.page').id,q('.page').scrollTop,guide.activeElement===q('.tutorial')]),['page-style',scroll,true]);
    await click('#tab-play');
    assert.equal(await p.evaluate(()=>q('.page').scrollTop),0,'a new chapter opens at the top');
    await click('[data-command=play]');
    assert.equal(await p.evaluate(()=>q('.hit').hidden),false,'play mode should be active before replay');
    await click('.close');
    await menu();
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!q('.tour').open);
    assert.equal(await p.evaluate(()=>q('.hit').hidden),false);
    assert.deepEqual(await p.evaluate(()=>store),{...old,[seen]:true,'ooo-crew.updates.auto':false});
    await p.close();
    for(const [saved,mode] of [[{...old,[seen]:true},''],[{},'dialog'],[{},'typing'],[{[prefs]:{hiddenSites:['example.test']}},'']]){
      const f=await launch(saved,mode);
      assert.equal(await f.active(),false);
      assert.equal(await f.p.evaluate(()=>q('.book').hidden),true);
      if(mode==='typing')assert.equal(await f.p.evaluate(()=>document.activeElement.tagName),'INPUT');
      if(mode==='dialog')assert.equal(await f.p.evaluate(()=>document.querySelector('dialog').open),true);
      if(saved[seen]){await f.menu();assert.equal(await f.active(),true);}
      await f.p.close();
    }
    assert.deepEqual(errors,[]);
    console.log('First use, replay, Escape, skip, focus, scroll, settings, input and site isolation passed.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
