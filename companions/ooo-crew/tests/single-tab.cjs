// Exercise the release in two pages on unrelated origins. Headless drivers can
// report every page as focused, so provide explicit lifecycle and GM events.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium, firefox} = require('playwright');
const script = fs.readFileSync(path.resolve(__dirname, '../Adventure-Time-Ooo-Crew.user.js'), 'utf8');
const key = 'ooo-crew.focus.v1';

(async()=>{
  const browser = process.argv.includes('--firefox') ? await firefox.launch() :
    await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  const errors = [];
  try {
    const context = await browser.newContext();
    await context.route('**/*', r => r.request().resourceType()==='document'
      ? r.fulfill({contentType:'text/html',body:'<!doctype html><body>Example site</body>'}) : r.abort());
    async function tab(origin, focused) {
      const page = await context.newPage();
      page.on('pageerror', e=>errors.push(e.message));
      await page.goto(origin);
      await page.evaluate(focused=>{
        const attach = Element.prototype.attachShadow;
        Element.prototype.attachShadow = function(options) {
          const root = attach.call(this, options);
          if (this.id==='aseerr-ooo-crew') window.root = root;
          return root;
        };
        window.q = s=>root.querySelector(s);
        window.foreground = focused;
        window.hiddenTab = false;
        document.hasFocus = ()=>window.foreground;
        Object.defineProperty(document, 'hidden', {get:()=>window.hiddenTab});
        window.focusPage = active=>{
          window.foreground = active;
          window.dispatchEvent(new Event(active?'focus':'blur'));
        };
        window.hidePage = hidden=>{
          window.hiddenTab = hidden;
          document.dispatchEvent(new Event('visibilitychange'));
        };
        const storage = new Map([['ooo-crew.updates.auto', false],
          ['ooo-crew.tutorial.v1', true], ['ooo-crew.welcomed.v1', true]]);
        const listeners = new Map();
        window.GM_setValue = (k,v)=>storage.set(k,structuredClone(v));
        window.GM_getValue = (k,d)=>storage.has(k)?structuredClone(storage.get(k)):d;
        window.GM_addValueChangeListener = (k,f)=>listeners.set(k,f);
        window.remote = (k,v,stale=false)=>{
          const old=storage.get(k);
          if(!stale)GM_setValue(k,v);
          listeners.get(k)(k,old,v,true);
        };
        window.framesRun=0;
        const raf=window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame=fn=>raf(t=>{window.framesRun++;fn(t);});
        window.isVisible=()=>!!q('.launcher').getClientRects().length;
      },focused);
      await page.evaluate(script);
      return page;
    }
    const active = p=>p.waitForFunction(()=>isVisible() && q('.page').firstElementChild && q('.stage').width>1,null,{polling:30,timeout:4000});
    async function inactive(p) {
      const before=await p.evaluate(()=>framesRun);
      await p.waitForTimeout(100);
      assert.deepEqual(await p.evaluate(()=>[isVisible(),q('.tour').open,framesRun]), [false,false,before]);
    }
    const a=await tab('https://first.test',true);
    await active(a);
    const b=await tab('https://second.test',false);
    await inactive(b);
    assert.equal(await b.evaluate(k=>GM_getValue(k,null),key),null);
    // Both windows remain visible. Hand off via the shared signal even if blur was missed.
    await a.evaluate(()=>{q('.launcher').click();q('.tutorial').click();q('[data-tour=next]').click();});
    assert.equal(await a.evaluate(()=>q('.tour-count').textContent),'Step 2 of 10');
    await b.evaluate(()=>focusPage(true));
    await active(b);
    const ticket=await b.evaluate(k=>GM_getValue(k),key);
    await a.evaluate(([k,v])=>remote(k,v),[key,ticket]);
    await inactive(a);
    await b.evaluate(()=>focusPage(false));
    await a.evaluate(([k,v])=>{focusPage(true);remote(k,v,true);},[key,ticket]);
    await active(a);
    assert.deepEqual(await a.evaluate(()=>[q('.tour').open,q('.tour-count').textContent]),[true,'Step 2 of 10']);
    await a.evaluate(()=>{
      q('[data-tour=skip]').click();
      q('#tab-play').click();
      q('[data-command=snack]').click();
    });
    assert.equal(await a.evaluate(()=>q('.stage').style.pointerEvents),'auto');
    await a.evaluate(()=>hidePage(true));
    await inactive(a);
    assert.equal(await a.evaluate(()=>q('.stage').style.pointerEvents),'none');
    await b.evaluate(()=>focusPage(true));
    await active(b);
    await b.evaluate(()=>q('.pause-mini').click());
    await b.evaluate(()=>{window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));focusPage(true);});
    await inactive(b);
    await b.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
    await active(b);
    assert.equal(await b.evaluate(()=>q('.pause-mini').getAttribute('aria-label')),'Resume companions');
    await b.close();
    await a.evaluate(()=>hidePage(false));
    await active(a);
    await a.evaluate(()=>{for(let i=0;i<12;++i){focusPage(false);focusPage(true);}});
    assert.equal(await a.locator('#aseerr-ooo-crew').count(),1);
    await active(a);
    await a.evaluate(()=>focusPage(false));
    await inactive(a);
    assert.deepEqual(errors,[]);
    console.log('Two origins, lost blur, stale signals, tutorial, placement, page cache, pause and rapid handoff passed.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
