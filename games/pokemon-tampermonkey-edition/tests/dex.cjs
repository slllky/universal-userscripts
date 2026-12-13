// Run the real tab and its search controls with both network paths disabled.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../Pokemon-Tampermonkey-Edition.user.js'),'utf8');
(async()=>{
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
    try{
        const page=await browser.newPage({viewport:{width:1100,height:900}});
        const errors=[],requests=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.route('**/*',route=>{
            if(route.request().resourceType()==='document')return route.fulfill({
                contentType:'text/html',headers:{'content-security-policy':"img-src 'none'; connect-src 'none'"},
                body:'<body></body>'
            });
            requests.push(route.request().url());
            return route.abort();
        });
        await page.goto('https://fixture.test');
        await page.context().setOffline(true);
        await page.evaluate(()=>{
            const prefix='pokemon-tampermonkey-v1:';
            const db=new Map([['script-interface-spotlight-v1',true],[prefix+'online-key','test-key']]);
            Object.assign(window,{db,prefix,calls:[],GM_registerMenuCommand(){},
                GM_getValue:(k,d)=>db.has(k)?db.get(k):d,GM_listValues:()=>[...db.keys()],
                GM_setValue:(k,v)=>db.set(k,v),GM_deleteValue:k=>db.delete(k),
                GM_xmlhttpRequest(r){calls.push(r.url);r.onerror();}
            });
        });
        await page.evaluate(source.replace(/\}\)\(\);\s*$/, `
            window.dexTest={root,dialog,localAllovaEntries,drawDexPortrait,onlineEnabled,onlineAPI};
        })();`));
        const click=selector=>page.evaluate(sel=>dexTest.root.querySelector(sel).click(),selector);
        await page.evaluate(()=>dexTest.dialog.showModal());
        await click('[data-tab="allova"]');
        await page.waitForFunction(()=>dexTest.root.querySelector('canvas.dex-sprite')?.getContext('2d').getImageData(0,0,160,160).data.some(n=>n));
        const info=await page.evaluate(async()=>{
            const entries=dexTest.localAllovaEntries();
            const forms=entries.flatMap(p=>p.forms);
            const portraits=[...dexTest.root.querySelectorAll('canvas.dex-sprite')];
            await Promise.all(portraits.map(dexTest.drawDexPortrait));
            const empty=portraits.filter(c=>!c.isConnected||!c.getContext('2d').getImageData(0,0,160,160).data.some(n=>n));
            return [entries.length,forms.length,portraits.length,empty.length,
                entries.every((p,i)=>p.dexNumber===i+1&&p.moves.length&&p.moves.every(Boolean)&&p.moves.length===new Set(p.moves).size),
                [...entries,...forms].every(p=>p.bst>0&&p.abilities.every(a=>a.description)&&p.description),
                forms.every(f=>f.signatureMoves.length&&f.signatureMoves.every(Boolean))];
        });
        assert.deepEqual(info,[173,79,252,0,true,true,true]);
        const search=value=>page.evaluate(q=>{
            const field=dexTest.root.getElementById('allovaSearch');
            field.value=q;
            field.dispatchEvent(new Event('input',{bubbles:true}));
            return [...dexTest.root.querySelectorAll('article:not([hidden]) h3')].map(el=>el.textContent);
        },value);
        assert.deepEqual(await search('#003'),['Verdantara']);
        assert.ok((await search('worldroot calamity')).includes('Verdantara'));
        assert.ok((await search('overgrow')).includes('Verdirun'));
        assert.ok((await search('food')).includes('Cowgonzola'));
        assert.equal((await search('Unbound')).length,79);
        assert.deepEqual(await search('not in the dex'),[]);
        await click('#allovaClear');
        assert.equal(await page.evaluate(()=>dexTest.root.querySelectorAll('article:not([hidden])').length),173);
        await click('[data-tab="online"]');
        assert.equal(await page.evaluate(()=>dexTest.onlineEnabled()),false);
        await page.evaluate(()=>db.set(prefix+'online-enabled',true)); // A previous host cannot opt in.
        assert.equal(await page.evaluate(()=>dexTest.onlineEnabled()),false);
        await assert.rejects(page.evaluate(()=>dexTest.onlineAPI('me')),/Enable multiplayer/);
        await click('[data-tab="allova"]');
        assert.equal(await page.evaluate(()=>db.get(prefix+'online-key')),'test-key');
        assert.deepEqual(await page.evaluate(()=>calls),[]);
        assert.deepEqual(requests,[]);
        assert.deepEqual(errors,[]);
        console.log('Offline Dex passed for 173 species, 79 forms, 252 portraits, search and opt-in isolation');
    }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
