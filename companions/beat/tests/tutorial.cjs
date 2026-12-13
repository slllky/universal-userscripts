// Optional Playwright checks for both shipped builds. Only the test harness can
// inspect the closed shadow root. Use real pointer coordinates for every click.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,firefox}=require('playwright');
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
const script=read('Beat-Browser-Skater.user.js'),preview=read('Beat-Preview.html');
const prefix='beat-skater-v1:',seen=prefix+'tutorial-v1',prefs=prefix+'settings',tour=prefix+'tour-v4';
const previous={
  [prefs]:{rider:'noise',accent:'pink',ambient:false,tour:true,district:'spool',mode:'manual'},
  [tour]:{version:1,districts:{spool:{tags:2,cans:1,contract:3,best:720}}},
  [prefix+'best-v2']:810,[prefix+'volume-v2']:.19
};

(async()=>{
  const browser=process.argv.includes('--firefox')?await firefox.launch():
    await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const errors=[];
  try {
    async function launch(saved={},mode='') {
      const p=await browser.newPage({viewport:{width:1180,height:780}});
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(8000);
      await p.addInitScript(data=>{
        const attach=Element.prototype.attachShadow;
        Element.prototype.attachShadow=function(options){
          const root=attach.call(this,options);
          if(this.id==='beat-browser-skater')window.guide=root;
          return root;
        };
        window.q=selector=>guide.querySelector(selector);
        window.store=data;
        window.menus={};
        window.GM_getValue=(key,d)=>key in data?structuredClone(data[key]):d;
        window.GM_setValue=(key,v)=>{data[key]=structuredClone(v);};
        window.GM_registerMenuCommand=(name,fn)=>{menus[name]=fn;};
      },saved);
      await p.route('**/*',r=>r.request().resourceType()==='document'
        ?r.fulfill({contentType:'text/html',body:mode==='preview'?preview:
          '<!doctype html><body style="height:3500px;margin:0"><input><dialog>Page dialog</dialog></body>'})
        :r.abort());
      await p.goto('https://example.test/');
      if(mode!=='preview'){
        await p.evaluate(mode=>{
          if(mode==='typing')document.querySelector('input').focus();
          if(mode==='dialog')document.querySelector('dialog').showModal();
          if(mode==='stacked')document.body.appendChild(document.createElement('div')).id='aseerr-ooo-crew';
          if(!mode)window.scrollTo(0,610);
        },mode);
        await p.evaluate(script);
      }
      await p.waitForFunction(()=>window.guide&&q('.bt-walk'));
      if(!saved[prefs]?.hidden)await p.waitForFunction(()=>!q('.beat-stage').hidden);
      const click=async selector=>{
        const [x,y]=await p.evaluate(sel=>{
          const r=q(sel).getBoundingClientRect();
          return [r.x+r.width/2,r.y+r.height/2];
        },selector);
        await p.mouse.click(x,y);
      };
      const active=()=>p.evaluate(()=>q('.bt-walk').open);
      const step=()=>p.evaluate(()=>q('.bt-count').textContent);
      const menu=()=>p.evaluate(()=>{menus['Beat: guided tutorial']();});
      const settle=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
      return {p,click,active,step,menu,settle};
    }

    const next='[data-guide=next]';
    for(const [width,height,mode] of [[1180,780,''],[390,740,'preview'],[320,480,''],[640,360,'stacked']]){
      const {p,active,click,step,settle}=await launch({},mode);
      assert.ok(await active());
      await p.setViewportSize({width,height});
      await settle();
      for(let i=1;i<=12;i++){
        assert.equal(await step(),'Step '+i+' of 12');
        const checks=await p.evaluate(()=>{
          const spot=q('.bt-spot').getBoundingClientRect(),note=q('.bt-note').getBoundingClientRect();
          const visible=r=>r.width>0&&r.height>0&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;
          const apart=note.right<=spot.left||spot.right<=note.left||note.bottom<=spot.top||spot.bottom<=note.top;
          const copy=q('.bt-copy');
          return [visible(spot),visible(note),apart,copy.scrollHeight<=copy.clientHeight+1,
            q('.bt-note').scrollWidth<=q('.bt-note').clientWidth+1];
        });
        assert.deepEqual(checks,[true,true,true,true,true],width+'x'+height+' step '+i+' '+checks);
        if(i===1 || i===6 || i===9){
          // Clicking through the spotlight must never trigger an action.
          await click(i===1?'.bt-dial':i===6?'.bt-rival':'.bt-transport');
          assert.ok(await active());
          assert.equal(await p.evaluate(()=>q('.bt-deck').hidden),i===1);
        }
        if(i===3){
          await click('[data-guide=back]');
          assert.equal(await step(),'Step 2 of 12');
          await p.keyboard.press('ArrowRight');
          assert.equal(await step(),'Step 3 of 12');
        }
        if(i===12)assert.equal(await p.evaluate(()=>q('[data-guide=next]').textContent),'Finish');
        await click(next);
      }
      assert.equal(await active(),false);
      assert.equal(await p.evaluate(()=>q('.bt-deck').hidden),true);
      assert.equal(await p.evaluate(()=>q('.bt-transport').getAttribute('aria-label')),'Play radio');
      if(mode==='preview'){
        assert.equal(await p.evaluate(k=>localStorage.getItem('preview/'+k),seen),'true');
        await p.reload();
        await p.waitForFunction(()=>window.guide&&!q('.beat-stage').hidden);
        assert.equal(await active(),false);
      }else{
        assert.deepEqual(await p.evaluate(()=>store),{[seen]:true});
        if(!mode)assert.equal(await p.evaluate(()=>window.scrollY),610);
      }
      await p.close();
      console.log('All 12 highlights passed at '+width+'x'+height+' '+mode);
    }

    const {p,click,active,menu,step}=await launch(previous);
    assert.ok(await active());
    assert.equal(await p.evaluate(()=>q('.bt-radio').dataset.accent),'pink');
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!q('.bt-walk').open);
    await click('.bt-dial');
    await p.waitForTimeout(220);
    await click('#bt-tab-tricks');
    const scroll=await p.evaluate(()=>{q('.bt-pages').scrollTop=10000;return q('.bt-pages').scrollTop;});
    assert.ok(scroll>0);
    await click('.bt-tutorial');
    for(let i=0;i<4;i++)await click(next);
    await p.keyboard.press('ArrowLeft');
    assert.equal(await step(),'Step 4 of 12');
    await click('[data-guide=skip]');
    assert.equal(await active(),false);
    assert.deepEqual(await p.evaluate(()=>[q('.bt-deck').hidden,q('[aria-selected=true]').id,
      q('.bt-pages').scrollTop,guide.activeElement===q('.bt-tutorial')]),[false,'bt-tab-tricks',scroll,true]);
    assert.deepEqual(await p.evaluate(()=>store),{...previous,[seen]:true});
    await p.waitForTimeout(220);
    await click('#bt-tab-session');
    await p.evaluate(()=>q('.bt-rival').scrollIntoView({block:'center'}));
    await click('.bt-rival');
    await p.waitForFunction(()=>q('.bt-rival-status').textContent.includes('s · You'));
    await menu();
    await click(next);
    const clock=await p.evaluate(()=>q('.bt-rival-status').textContent);
    await p.waitForTimeout(1250);
    assert.equal(await p.evaluate(()=>q('.bt-rival-status').textContent),clock);
    await p.keyboard.press('Escape');
    await p.waitForFunction(t=>q('.bt-rival-status').textContent!==t,clock);
    assert.equal(await p.evaluate(()=>guide.activeElement===q('.beat-stage')),true);
    assert.deepEqual(await p.evaluate(k=>store[k],tour),previous[tour]);
    await p.close();

    for(const [data,mode] of [[{...previous,[seen]:true},''],[{},'typing'],[{},'dialog'],[{[prefs]:{hidden:true}},'']]){
      const f=await launch(data,mode);
      assert.equal(await f.active(),false);
      assert.equal(await f.p.evaluate(()=>q('.bt-deck').hidden),true);
      if(mode==='typing')assert.equal(await f.p.evaluate(()=>document.activeElement.tagName),'INPUT');
      if(mode==='dialog')assert.ok(await f.p.evaluate(()=>document.querySelector('dialog').open));
      assert.deepEqual(await f.p.evaluate(()=>store),data);
      if(!mode){
        await f.menu();
        assert.ok(await f.active());
        await f.click('[data-guide=skip]');
        assert.deepEqual(await f.p.evaluate(()=>store),{...data,[seen]:true});
      }
      await f.p.close();
    }
    assert.deepEqual(errors,[]);
    console.log('Replay, escape, skip, focus, scroll, rival clock, saved progress and site isolation passed.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e.message.slice(0,400),e.stack?.slice(-480));process.exitCode=1;});
