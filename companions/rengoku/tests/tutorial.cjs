// Optional Playwright checks for both shipped builds. Only the test harness can
// inspect the closed shadow root. Use real pointer coordinates for every click.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,firefox}=require('playwright');
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
const script=read('Rengoku-Bottom-Patrol.user.js'),preview=read('Patrol-Preview.html');
const seen='rengoku:tutorial:v1',prefs='rengoku:field-manual:v2';
const previous={[prefs]:{enabled:true,scale:1.55,frequency:'off',interact:false,fx:'full',pace:1.1}};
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
          if(this.id==='rengoku-patrol')window.guide=root;
          return root;
        };
        window.q=selector=>guide.querySelector(selector);
        window.store=data;
        window.preferences=()=>Object.fromEntries(Object.entries(store).filter(([k])=>k!=='rengoku:patrol-owner:v2'));
        window.frames=0;
        const clear=CanvasRenderingContext2D.prototype.clearRect;
        CanvasRenderingContext2D.prototype.clearRect=function(...args){frames++;return clear.apply(this,args);};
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
          if(mode==='stacked')document.body.appendChild(document.createElement('div')).id='beat-browser-skater';
          if(!mode)window.scrollTo(0,610);
        },mode);
        await p.evaluate(script);
      }
      await p.waitForFunction(()=>window.guide&&q('.rp-walk'));
      if(saved[prefs]?.enabled!==false)await p.waitForFunction(()=>!q('.rp-strip').hidden);
      const click=async selector=>{
        const [x,y]=await p.evaluate(sel=>{
          const r=q(sel).getBoundingClientRect();
          return [r.x+r.width/2,r.y+r.height/2];
        },selector);
        await p.mouse.click(x,y);
      };
      const active=()=>p.evaluate(()=>q('.rp-walk').open);
      const step=()=>p.evaluate(()=>q('.rp-count').textContent);
      const menu=()=>p.evaluate(()=>{menus['Rengoku: guided tutorial']();});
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
          const spot=q('.rp-spot').getBoundingClientRect(),note=q('.rp-note').getBoundingClientRect();
          const visible=r=>r.width>0&&r.height>0&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;
          const apart=note.right<=spot.left||spot.right<=note.left||note.bottom<=spot.top||spot.bottom<=note.top;
          const copy=q('.rp-copy');
          return [visible(spot),visible(note),apart,copy.scrollHeight<=copy.clientHeight+1,
            q('.rp-note').scrollWidth<=q('.rp-note').clientWidth+1];
        });
        assert.deepEqual(checks,[true,true,true,true,true],width+'x'+height+' step '+i+' '+checks);
        if(i===1 || i===3 || i===9 || i===10){
          // Clicking through the spotlight must never trigger an action.
          await click(i===1?'.rp-launch':i===3?'[data-setting=enabled]':i===9?'.rp-all':'.rp-summon');
          assert.ok(await active());
          assert.equal(await p.evaluate(()=>q('.rp-book').hidden),i===1);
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
      assert.equal(await p.evaluate(()=>q('.rp-book').hidden),true);
      assert.equal(await p.evaluate(()=>q('[data-setting=enabled]').checked),true);
      assert.equal(await p.evaluate(()=>q('.rp-summon').disabled),false);
      if(mode==='preview'){
        assert.equal(await p.evaluate(k=>localStorage.getItem('preview/'+k),seen),'true');
        await p.reload();
        await p.waitForFunction(()=>window.guide&&!q('.rp-strip').hidden);
        assert.equal(await active(),false);
      }else{
        assert.deepEqual(await p.evaluate(()=>preferences()),{[seen]:true});
        if(!mode)assert.equal(await p.evaluate(()=>window.scrollY),610);
      }
      await p.close();
      console.log('All 12 highlights passed at '+width+'x'+height+' '+mode);
    }

    const {p,click,active,menu,step}=await launch(previous);
    assert.ok(await active());
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!q('.rp-walk').open);
    await p.setViewportSize({width:375,height:590});
    await click('.rp-launch');
    await p.waitForTimeout(200);
    await click('#rp-tab-dojo');
    const scroll=await p.evaluate(()=>{q('.rp-sheet').scrollTop=10000;return q('.rp-sheet').scrollTop;});
    assert.ok(scroll>0);
    await click('.rp-tutorial');
    for(let i=0;i<4;i++)await click(next);
    await p.keyboard.press('ArrowLeft');
    assert.equal(await step(),'Step 4 of 12');
    await click('[data-guide=skip]');
    assert.equal(await active(),false);
    assert.deepEqual(await p.evaluate(()=>[q('.rp-book').hidden,q('[aria-selected=true]').id,
      q('.rp-sheet').scrollTop,guide.activeElement===q('.rp-tutorial')]),[false,'rp-tab-dojo',scroll,true]);
    assert.deepEqual(await p.evaluate(()=>preferences()),{...previous,[seen]:true});
    await p.waitForTimeout(200);
    await p.evaluate(()=>{q('.rp-sheet').scrollTop=0;q('#rp-flame').value='wolf';});
    await click('.rp-ignite');
    assert.deepEqual(await p.evaluate(()=>[q('.rp-status').textContent,q('.rp-book').hidden]),['Ember Wolf',true]);
    await click('.rp-launch');
    await p.waitForTimeout(200);
    await click('.rp-all');
    assert.deepEqual(await p.evaluate(()=>[q('.rp-status').textContent,q('.rp-book').hidden]),['Flame showcase',true]);
    await p.waitForTimeout(340);
    await menu();
    await click(next);
    const frozen=await p.evaluate(()=>frames);
    await p.waitForTimeout(320);
    assert.equal(await p.evaluate(()=>frames),frozen);
    await p.keyboard.press('Escape');
    await p.waitForFunction(before=>frames>before+2,frozen);
    await p.evaluate(()=>menus['Rengoku: summon demon']());
    assert.ok(await p.evaluate(()=>q('.rp-summon').disabled));
    await menu();
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!q('.rp-walk').open);
    assert.ok(await p.evaluate(()=>q('.rp-summon').disabled));
    assert.deepEqual(await p.evaluate(()=>preferences()),{...previous,[seen]:true});
    await p.close();
    for(const [data,mode] of [[{...previous,[seen]:true},''],[{},'typing'],[{},'dialog'],[{[prefs]:{enabled:false}},''],
        [{[prefs]:{fx:'off'},[seen]:true},''],[{[prefs]:{motion:'gentle'},[seen]:true},'']]){
      const f=await launch(data,mode);
      assert.equal(await f.active(),false);
      assert.equal(await f.p.evaluate(()=>q('.rp-book').hidden),true);
      if(mode==='typing')assert.equal(await f.p.evaluate(()=>document.activeElement.tagName),'INPUT');
      if(mode==='dialog')assert.ok(await f.p.evaluate(()=>document.querySelector('dialog').open));
      assert.deepEqual(await f.p.evaluate(()=>preferences()),data);
      if(!mode){
        if(data[prefs].fx==='off'||data[prefs].motion==='gentle'||!data[prefs].enabled){
          assert.ok(await f.p.evaluate(()=>q('.rp-ignite').disabled&&q('.rp-all').disabled&&!q('.rp-fire-hint').hidden));
        }
        await f.menu();
        assert.ok(await f.active());
        await f.click('[data-guide=skip]');
        assert.deepEqual(await f.p.evaluate(()=>preferences()),{...data,[seen]:true});
      }
      await f.p.close();
    }
    assert.deepEqual(errors,[]);
    console.log('Replay, exit, state restoration, Dojo controls, pause, site isolation and motion settings passed.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e.message.slice(0,400),e.stack?.slice(-480));process.exitCode=1;});
