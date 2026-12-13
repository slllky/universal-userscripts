// Run with Node and Playwright Chromium. No external images, services or saves.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const source=fs.readFileSync(path.join(__dirname,'../Pokemon-Tampermonkey-Edition.user.js'),'utf8');
// Expose the closed shadow root in the test copy only.
const instrumented=source.replace(/\}\)\(\);\s*$/, `
window.game={
    root,render,allowedSprite,spriteSources,TRAINERS,allovaActors,get reduced(){return allovaReduced;},
    verifyAllova(){
        const views=Object.entries(AllovaVisual.VISUAL_METADATA.views);
        for(const [id,view] of views){
            const [num,form,palette,side]=id.split(':');
            const mon={id:Number(num),unbound:form==='unbound',shiny:palette==='shiny',back:side==='back'};
            if(allovaView(mon)!==view)throw Error('Incorrect view '+id);
            for(const key of view.keys){
                if(!allowedSprite(ALLOVA_ORIGIN+view.assets[key]))throw Error('Unreachable pose '+key);
            }
            for(let t=0;t<=AllovaVisual.ENTRANCE_DURATION;t+=10){
                const pose=AllovaVisual.entrancePose(mon,t,{back:mon.back,release:false});
                if(!view.keys.includes(pose.key))throw Error('Missing '+pose.key+' for '+id);
            }
        }
        return views.length;
    },
    prism(){
        const actor=root.querySelector('.battler.you');
        actor.classList.add('prism-battler');
        changeBattleSprite(actor,SPECIES.get(10174),true,true);
    },
    current(){return allovaActors.get(root.querySelector('.you canvas.allova-canvas'));},
    urls(id,back=false,shiny=false){return spriteSources(DEX.species.get(id),back,shiny);},
    lobby(){dialog.showModal();trainer=TRAINERS[0];tab='battle';render();},
    duel(){
        const player={species:'Eevee',ability:'Run Away',moves:['Tackle','Shadow Ball','Growl']};
        const foe={species:'Baxcalibur',ability:'Thermal Exchange',shiny:true,moves:['Swords Dance']};
        battle={npc:'Trainer',mode:'singles',engine:createPrismBattle('singles',[player],[foe],'NPC'),done:'',log:[],cursor:0,lastError:''};
        tab='battle';readBattleLog();render();
    },
    swap(id){changeBattleSprite(root.querySelector('.battler.you'),DEX.species.get(id),true,true);},
    async effects(){
        const ctx=root.querySelector('.battle-effects').getContext('2d');
        const fill=ctx.fill.bind(ctx);
        let count=0;
        ctx.fill=(...args)=>{count++;return fill(...args)};
        await playChoice(['move 1']);
        return count;
    },
    collection(){
        const p={id:133,name:'eevee',shiny:true,prism:true,catchId:'test'};
        $('content').innerHTML=image(p)+image(p);
        syncSprites();
    },
    coverage(){
        const mons=DEX.species.all().filter(s=>s.exists&&s.gen<=9&&s.num>0&&(s.num<=1025||s.allova)&&!['Custom','CAP'].includes(s.isNonstandard));
        for(const s of mons)for(const back of [false,true])for(const shiny of [false,true]){
            const urls=spriteSources(s,back,shiny);
            if(!urls.length||!urls.every(allowedSprite))throw Error('Invalid sources for '+s.id);
            if(s.allovaArt&&!urls.every(url=>url.startsWith(ART_BASE)))throw Error('Wrong catalog for '+s.id);
        }
        for(const t of TRAINERS)if(!allowedSprite(SPRITE_BASE+'trainers/'+t.sprite+'.png'))throw Error(t.sprite);
        return [mons.length,TRAINERS.length];
    }
};
})();`);
async function test(browser,policy){
    const page=await browser.newPage({viewport:{width:1200,height:900}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.text().startsWith('Battle animation skipped:'))errors.push(m.text());});
    // This tiny image is generated locally and used for all simulated formats.
    const png=await page.evaluate(()=>{
        const c=document.createElement('canvas');c.width=16;c.height=20;
        c.getContext('2d').fillRect(0,0,16,20);return c.toDataURL().split(',')[1];
    });
    await page.route('**/*',route=>route.request().resourceType()==='document'
        ?route.fulfill({contentType:'text/html',headers:{'content-security-policy':'img-src '+policy},body:'<body></body>'})
        :route.fulfill({contentType:'image/png',body:Buffer.from(png,'base64')}));
    await page.goto('https://fixture.test/');
    await page.evaluate(base64=>{
        const data=Uint8Array.from(atob(base64),c=>c.charCodeAt(0)).buffer;
        const db=new Map([['script-interface-spotlight-v1',true]]);
        Object.assign(window,{
            calls:[],mode:'ok',db,GM_registerMenuCommand(){},
            GM_listValues:()=>[...db.keys()],GM_getValue:(k,d)=>db.has(k)?db.get(k):d,
            GM_setValue:(k,v)=>db.set(k,v),GM_deleteValue:k=>db.delete(k),
            GM_xmlhttpRequest(r){
                if(!r.anonymous||r.responseType!=='arraybuffer')throw Error('unexpected request');
                calls.push(r.url);
                const finalUrl=r.url.replace(/database\/art\/([a-f0-9]+)\.(png|webp)$/,'api/media-bank-cache/$1');
                const ok=()=>r.onload({status:200,response:data.slice(0),finalUrl});
                if(mode==='hold'){window.complete=ok;return;}
                if(mode==='offline')return r.onerror();
                if(mode==='db'&&!r.url.startsWith('https://img.pokemondb.net/')){
                    r.onload({status:200,response:new TextEncoder().encode('<html>').buffer});return;
                }
                setTimeout(ok,10);
            }
        });
    },png);
    await page.evaluate(instrumented);
    const ready=(selector,n=1)=>page.waitForFunction(([selector,n])=>{
        const nodes=[...game.root.querySelectorAll(selector)];
        return nodes.length===n&&nodes.every(el=>el.tagName==='IMG'?el.naturalWidth>0:
            el.tagName==='CANVAS'&&el.getContext('2d').getImageData(0,0,el.width,el.height).data.some(Boolean));
    },[selector,n],{timeout:8000});
    await page.evaluate(()=>game.lobby());
    await ready('.trainer-sprite');
    await page.evaluate(()=>game.duel());
    await ready('.battle-sprite',2);
    if(policy==='https:'){
        assert.deepEqual(await page.evaluate(()=>calls),[]);
        assert.match(await page.evaluate(()=>game.root.querySelector('.you img').src),/other\/showdown\/back\/133.gif$/);
        assert.match(await page.evaluate(()=>game.root.querySelector('.foe img').src),/other\/showdown\/shiny\/998.gif$/);
        const [count,trainers]=await page.evaluate(()=>game.coverage());
        assert.ok(count>1600);assert.equal(trainers,40);
        assert.match(await page.evaluate(()=>game.urls('baxcalibur',false,true)[1]),/pokemondb.net\/sprites\/home\/shiny\/baxcalibur.png$/);
        assert.match(await page.evaluate(()=>game.urls('charizardmegax',true,true)[0]),/back\/shiny\/10034.gif$/);
        assert.equal(await page.evaluate(()=>game.allowedSprite('https://img.pokemondb.net/sprites/../../bad')),false);
        assert.equal(await page.evaluate(()=>game.allowedSprite('https://fake.test/sprites/ani/eevee.gif')),false);
        assert.equal(await page.evaluate(()=>game.allowedSprite('https://armageddonallova.win/assets/mon9999.png')),false);
        assert.equal(await page.evaluate(()=>game.verifyAllova()),1008);
    }else if(policy==='blob:'){
        assert.equal(await page.evaluate(()=>game.root.querySelectorAll('img[src^="blob:"]').length),2);
    }else if(policy==="'none'"){
        assert.equal(await page.evaluate(()=>game.root.querySelectorAll('canvas.sprite-still').length),2);
        assert.ok(await page.evaluate(()=>game.effects())>0,'move particles were not drawn');
        await ready('.battle-sprite',2);
        await page.evaluate(()=>game.swap('charizardgmax'));
        await ready('.you .battle-sprite');
        assert.match(await page.evaluate(()=>calls.at(-1)),/back\/shiny\/10196.gif$/);
        await page.evaluate(()=>game.prism());
        await ready('.you .allova-canvas');
        await page.waitForFunction(()=>game.current()?.scene?.clock.snapshot().time>100);
        assert.ok(await page.evaluate(()=>calls.some(url=>url.endsWith('/mon174_shiny_back_action.webp'))));
        assert.equal(await page.evaluate(()=>{
            const {scene}=game.current(),c=game.root.querySelector('.you .allova-canvas');
            scene.clock.reset();
            scene.paint(0,false);
            scene.paint(1500,false);
            const a=c.toDataURL();
            scene.paint(2000,false);
            const moving=a!==c.toDataURL()&&scene.clock.snapshot().resting;
            scene.paint(3500,false);
            return moving&&scene.clock.snapshot().cycle===1;
        }),true,'Prism reflections should move through the rest interval');
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.waitForFunction(()=>game.reduced&&game.current().scene.clock.snapshot().time===0);
        await page.waitForTimeout(100);
        assert.equal(await page.evaluate(()=>game.current().scene.clock.snapshot().time),0);
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.waitForFunction(()=>game.current().scene.clock.snapshot().time>50);
    }else{
        assert.equal(await page.evaluate(()=>calls.length),3);
        await page.evaluate(()=>game.render());
        await ready('.battle-sprite',2);
        assert.equal(await page.evaluate(()=>calls.length),3,'redraw should use the cache');
        await page.evaluate(()=>{mode='db';game.swap('bulbasaur')});
        await ready('.you .battle-sprite');
        assert.match(await page.evaluate(()=>calls.at(-1)),/pokemondb.net\/sprites\/black-white\/anim\/back-shiny\/bulbasaur.gif$/);
        await page.evaluate(()=>{mode='hold';game.swap('squirtle')});
        await page.waitForFunction(()=>window.complete);
        await page.evaluate(()=>{mode='ok';game.swap('verdirun')});
        await ready('.you .battle-sprite');
        assert.ok(await page.evaluate(()=>calls.includes('https://armageddonallova.win/assets/hd-linework/256/mon1_shiny_back_action.webp')));
        await page.evaluate(()=>complete());
        await page.waitForTimeout(60);
        assert.match(await page.evaluate(()=>game.root.querySelector('.you canvas').getAttribute('aria-label')),/Verdirun/);
        await page.evaluate(()=>{mode='offline';game.swap('charmander')});
        assert.equal(await page.evaluate(()=>game.allovaActors.size),0);
        await page.waitForFunction(()=>game.root.querySelector('.sprite-retry'));
        await page.evaluate(()=>{mode='ok';game.root.querySelector('.sprite-retry').click()});
        await ready('.you .battle-sprite');
        assert.equal(await page.evaluate(()=>game.root.querySelector('.sprite-retry')),null);
        const before=await page.evaluate(()=>{game.collection();return calls.length});
        await ready('.variant-sprite img',2);
        assert.equal(await page.evaluate(()=>calls.length),before+1,'duplicate images should share recovery');
        assert.match(await page.evaluate(()=>calls.at(-1)),/other\/showdown\/shiny\/133.gif$/);
        assert.equal(await page.evaluate(()=>[...db.values()].some(v=>JSON.stringify(v).includes('data:image/'))),false);
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Passed img-src',policy);
}
(async()=>{
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
    try{for(const policy of ['https:',"'self' data:",'blob:',"'none'"])await test(browser,policy);}
    finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1});
