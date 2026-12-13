/* Compare a tiny metadata file. Installation always goes through the script manager. */
const PatrolUpdates = (() => {
  'use strict';
  const BASE = 'https://raw.githubusercontent.com/slllky/universal-userscripts/main/companions/rengoku/Rengoku-Bottom-Patrol';
  const META = BASE + '.meta.js', INSTALL = BASE + '.user.js';
  const AUTO = 'rengoku:updates:auto', RESULT = 'rengoku:updates:result';
  const LEASE = 'rengoku:updates:lease';
  const DAY = 86400000, TIMEOUT = 10000, LEASE_MS = 30000;
  const versionPattern = /^(?:0|[1-9]\d{0,7})(?:\.(?:0|[1-9]\d{0,7})){1,3}$/;
  const valid = value => typeof value === 'string' && versionPattern.test(value);
  const fresh = (time, now, duration) => Number.isFinite(time) && time <= now && now - time < duration;
  function newer(left, right) {
    if (!valid(left) || !valid(right)) return false;
    const a = left.split('.').map(Number), b = right.split('.').map(Number);
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const delta = (a[i] || 0) - (b[i] || 0);
      if (delta) return delta > 0;
    }
    return false;
  }
  function parse(header) {
    if (typeof header !== 'string' || header.length > 8192) throw Error('Invalid metadata');
    const block = header.trim().match(/^\/\/ ==UserScript==\r?\n([\s\S]*?)\r?\n\/\/ ==\/UserScript==$/);
    if (!block) throw Error('Invalid metadata');
    const fields = new Map();
    for (const line of block[1].split(/\r?\n/)) {
      const field = line.match(/^\/\/\s+@(namespace|version|name)\s+(.+?)\s*$/);
      if (!field) continue;
      if (fields.has(field[1])) throw Error('Duplicate metadata');
      fields.set(field[1], field[2]);
    }
    const version = fields.get('version');
    if (fields.get('namespace') !== 'aseerr-rengoku-patrol' ||
        fields.get('name') !== 'Rengoku — Bottom Patrol' || !valid(version)) throw Error('Unexpected metadata');
    return version;
  }
  function requestVersion() {
    return new Promise((resolve, reject) => {
      let request;
      const fail = () => { clearTimeout(timer); reject(Error('Update check unavailable')); };
      // Some managers ignore their timeout option on anonymous requests.
      const timer = setTimeout(() => { fail(); request?.abort?.(); }, TIMEOUT);
      try {
        request = GM_xmlhttpRequest({
          method: 'GET', url: META, anonymous: true, redirect: 'error', timeout: TIMEOUT,
          revalidate: true, headers: { Accept: 'text/plain' },
          onload(response) {
            clearTimeout(timer);
            if (response.status !== 200 || (response.finalUrl && response.finalUrl !== META)) return fail();
            try { resolve(parse(response.responseText)); } catch { fail(); }
          },
          onerror: fail, ontimeout: fail, onabort: fail
        });
      } catch { fail(); }
    });
  }
  function create({current,preview,read,write,foreground,now=Date.now,
    request=typeof GM_xmlhttpRequest==='function'?requestVersion:null,
    settle=()=>new Promise(resolve=>setTimeout(resolve,180+Math.random()*220))}) {
    let view, busy=false, feedback='', memory=null, timer;
    const enabled=()=>!preview && read(AUTO,true)!==false;
    const cached=()=>memory || read(RESULT,null) || {};
    function paint(){
      if(!view)return;
      const result=cached();
      const latest=valid(result.latest)?result.latest:'';
      const available=newer(latest,current);
      const status=busy?'Checking GitHub…':feedback || (result.failed?
        'Couldn’t check GitHub. Try again or open the published script.':
        available?'A new release is available.':!request?'Automatic checks are unavailable in this manager.':
        !latest?'No checks yet.':newer(current,latest)?'This copy is ahead of the published version.':'You’re up to date.');
      const title=available?'Rengoku '+latest+' available. Open Updates.':'Rengoku patrol settings';
      view.launch.title=title;
      view.launch.setAttribute('aria-label',title);
      view.badge.hidden=!available;
      view.tab.toggleAttribute('data-new',available);
      view.tab.setAttribute('aria-label',available?'Updates, version '+latest+' available':'Updates');
      view.latest.textContent=latest?'v'+latest:'—';
      view.status.textContent=status;
      view.link.textContent=available?'Review and install v'+latest+' ↗':'Open the published script ↗';
      view.link.classList.toggle('rp-upgrade',available);
      view.button.disabled=busy || !request;
      view.toggle.checked=enabled();
      view.toggle.disabled=!request;
      view.time.textContent=Number.isFinite(result.time)?
        (result.failed?'Last attempt · ':'Last checked · ')+new Date(result.time).toLocaleString():'';
    }
    function bind(ui){
      if(preview)return;
      const get=s=>ui.querySelector(s);
      view={launch:get('.rp-launch'),badge:get('.rp-badge'),tab:get('#rp-tab-updates'),
        latest:get('[data-update-latest]'),status:get('[data-update-status]'),time:get('[data-update-time]'),
        link:get('[data-update-link]'),toggle:get('[data-update-auto]'),button:get('[data-update-check]')};
      view.link.href=INSTALL;
      view.button.addEventListener('click',()=>check(true));
      view.toggle.addEventListener('change',()=>{
        feedback=write(AUTO,view.toggle.checked)?'':'Couldn’t save this setting.';
        paint();
        schedule();
      });
      paint();
    }
    function pause(){
      if(timer!==undefined)clearTimeout(timer);
      timer=undefined;
    }
    // A long-running tab can reach tomorrow's check without a reload. Other
    // tabs only compete for the check when they regain focus.
    function schedule(){
      pause();
      if(preview || !request || busy || !enabled() || !foreground())return;
      const time=now(), checked=cached().time, lease=read(LEASE,null);
      const delay=fresh(checked,time,DAY)?DAY-(time-checked):
        fresh(lease?.time,time,LEASE_MS)?LEASE_MS-(time-lease.time):0;
      timer=setTimeout(()=>check(false),Math.max(delay,250));
    }
    async function check(manual=true){
      if(preview || !request || busy || (!manual && (!enabled() || !foreground())))return;
      const time=now(), previous=cached();
      if(!manual && fresh(previous.time,time,DAY)){schedule();return;}
      if(fresh(read(LEASE,null)?.time,time,LEASE_MS)){
        if(manual)feedback='Another tab is checking. Results will appear here.';
        paint();schedule();return;
      }
      pause();
      busy=true;feedback='';paint();
      const token=String(time)+'-'+Math.random().toString(36).slice(2);
      const shared=write(LEASE,{time,token});
      try{
        if(!shared && !manual){feedback='Shared storage unavailable. Check manually.';return;}
        if(shared){
          await settle();
          if(read(LEASE,null)?.token!==token)return;
          if(!manual && (!enabled() || !foreground() || fresh(cached().time,now(),DAY)))return;
        }
        let result;
        try{
          const latest=await request();
          if(!valid(latest))throw Error('Invalid version');
          result={time:now(),latest,failed:false};
        }catch{
          result={time:now(),latest:valid(previous.latest)?previous.latest:'',failed:true};
        }
        memory=write(RESULT,result)?null:result;
      }finally{
        if(shared && read(LEASE,null)?.token===token)write(LEASE,null);
        busy=false;paint();
        if(shared)schedule();
      }
    }
    function sync(){
      memory=null;feedback='';
      paint();schedule();
    }
    return {current,preview,bind,check,schedule,pause,sync};
  }
  return {create,parse,newer,META,INSTALL,AUTO,RESULT,LEASE};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PatrolUpdates;
