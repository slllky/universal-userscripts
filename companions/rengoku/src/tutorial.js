// The manual only opens chapters and scrolls to the controls during the guide.
function mountPatrolTutorial({root,ui,book,scroll,open,close,activeTab,selectTab,tsuba,preview,start,activity}) {
  const get = selector => ui.querySelector(selector);
  const doc = ui.ownerDocument;
  const dialog = doc.createElement('dialog');
  if (typeof dialog.showModal !== 'function') return null;
  const steps = [
    [null,'.rp-launch','Field guide','Find the flame crest',
      'The crest opens your patrol manual. It stays in the lower left even when you hide the patrol. Press Continue to look around.'],
    ['patrol','.rp-tabs','Field guide','Three chapters',
      'Use Patrol for settings, Dojo for attacks and encounters, and Updates for new releases.'],
    ['patrol','.rp-toggles','Patrol','Choose how to interact',
      'Show patrol controls visibility. With interactions on, click for a move or right-click for an encounter. Turn them off to click through.'],
    ['patrol','.rp-ranges','Patrol','Make room on the page',
      'Adjust sprite size and pace here. Raise the height slider to keep the patrol clear of a toolbar along the bottom.'],
    ['patrol','[data-row=frequency]','Patrol','Set the encounter rate',
      'Choose how often demons appear. Manual only leaves every encounter up to you.'],
    ['patrol','[data-row=fx]','Patrol','Set the flame effects',
      'Full shows every layer of fire and sparks. Subtle keeps the outlines lighter. Off hides the extra effects.'],
    ['patrol','[data-row=motion]','Patrol','Choose your motion',
      'Follow device respects your motion preference. Gentle holds poses and pauses the flame effects. Full lets the animations play.'],
    ['dojo','.rp-fire-pick','Dojo','Try a flame attack',
      'Pick an attack like Phoenix Rise or Ember Wolf, then press Perform. The manual closes so you can see the whole effect.'],
    ['dojo','.rp-all','Dojo','Watch all five',
      'This button plays the five flame attacks in a row. If it’s unavailable, check the note underneath it.'],
    ['dojo','.rp-encounter','Dojo','Call in a demon',
      'Choose one of eight opponents or leave Surprise me selected. Summon demon starts the encounter and closes the manual.'],
    ['dojo','.rp-practice','Dojo','Practice a move',
      'Choose a movement or a longer drill and press Perform move. You can leave this chapter open to try another.'],
    ['updates',preview?'.rp-offline':'[data-update-check]','Updates','Check for updates',preview
      ? 'The installed patrol can check GitHub daily or on demand. This offline preview skips the request.'
      : 'Check now or leave daily checks on. An arrow on the flame crest means you can review a new version here.'],
    ['updates','.rp-tutorial','Field guide','Return to the guide',preview
      ? 'Use Tutorial at the top of the manual to replay these steps. Finish returns you to where you started.'
      : 'Replay from Tutorial at the top of the manual or choose “Rengoku: guided tutorial” in Tampermonkey.']
  ];
  const replay = get('.rp-tutorial');
  replay.hidden = false;
  replay.addEventListener('click',start);
  dialog.className='rp-walk';
  dialog.setAttribute('aria-labelledby','rp-walk-title');
  dialog.setAttribute('aria-describedby','rp-walk-copy');
  dialog.innerHTML=`
    <div class="rp-spot" aria-hidden="true"></div>
    <section class="rp-note">
      <div class="rp-note-head">
        ${tsuba}
        <span class="rp-section"></span><span class="rp-count"></span>
      </div>
      <div class="rp-progress" aria-hidden="true">${'<i></i>'.repeat(steps.length)}</div>
      <div class="rp-copy" aria-live="polite" aria-atomic="true">
        <h2 id="rp-walk-title"></h2><p id="rp-walk-copy"></p>
      </div>
      <div class="rp-navigation">
        <button type="button" data-guide="skip">Skip tutorial</button>
        <button type="button" data-guide="back">Back</button>
        <button type="button" data-guide="next" autofocus>Continue →</button>
      </div>
    </section>`;
  ui.append(dialog);
  const spot=get('.rp-spot'), note=get('.rp-note');
  const back=get('[data-guide="back"]'), next=get('[data-guide="next"]');
  const meter=[...ui.querySelectorAll('.rp-progress i')];
  let saved=null, index=0, frame=0;
  const clamp=(n,low,high)=>Math.max(low,Math.min(n,high));

  function place() {
    if (!saved) return;
    const width=dialog.clientWidth, height=dialog.clientHeight, gap=17, edge=10;
    const bounds=scroll.getBoundingClientRect();
    const compact=height<610 || width<690;
    let target=get(steps[index][1]);
    if (!target) { finish(); return; }
    if(target.matches('.rp-ranges') && (compact || bounds.height<target.offsetHeight+12))
      target=get('[data-row=offset]');
    if(compact && target.matches('.rp-encounter'))target=get('.rp-summon');
    if(compact && target.matches('.rp-practice'))target=get('.rp-perform');
    const inside=scroll.contains(target);
    if (inside) {
      const r=target.getBoundingClientRect();
      if (r.top<bounds.top+6 || r.bottom>bounds.bottom-6 || (height<580 && width<565))
        scroll.scrollTop+=r.top-bounds.top-9;
    }
    // Everything is measured in viewport coordinates. Never scroll the website.
    const r=target.getBoundingClientRect();
    const x=Math.max(3,r.left-5), right=Math.min(width-3,r.right+5);
    const y=Math.max(inside?bounds.top:3,r.top-5);
    const bottom=Math.min(inside?bounds.bottom:height-3,r.bottom+5);
    const midX=(x+right)/2, midY=(y+bottom)/2;
    Object.assign(spot.style,{left:x+'px',top:y+'px',width:(right-x)+'px',height:(bottom-y)+'px'});

    const room=width-right-gap-edge;
    const side=room>=(height<550?255:290);
    const below=height-bottom>=y;
    note.style.width=Math.min(364,side?room:width-edge*2)+'px';
    note.style.maxHeight=Math.max(90,side?height-2*edge:(below?height-bottom:y)-gap-edge)+'px';
    const w=note.offsetWidth,h=note.offsetHeight;
    const left=side?right+gap:clamp(midX-w/2,edge,width-edge-w);
    const top=side?clamp(midY-h/2,edge,height-edge-h):below?bottom+gap:y-gap-h;
    note.style.left=left+'px';
    note.style.top=top+'px';
    spot.dataset.side=side?'right':below?'below':'above';
    spot.style.setProperty('--tip',(side?clamp(midY-top,16,h-16)+top-y:clamp(midX-left,16,w-16)+left-x)+'px');
  }
  function refresh() {
    if (saved && !frame) frame=requestAnimationFrame(()=>{frame=0;place();});
  }
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(refresh):null;

  function show(i) {
    index=i;
    const [tab,,section,title,copy]=steps[i];
    if (!tab) close(false);
    else {
      open(false);
      const button=get('#rp-tab-'+tab);
      if (activeTab()!==button) selectTab(button,false);
    }
    get('.rp-section').textContent=section;
    get('.rp-count').textContent='Step '+(i+1)+' of '+steps.length;
    meter.forEach((bar,k)=>bar.classList.toggle('lit',k<=i));
    get('#rp-walk-title').textContent=title;
    get('#rp-walk-copy').textContent=copy;
    get('.rp-copy').scrollTop=0;
    back.disabled=i===0;
    next.textContent=i===steps.length-1?'Finish':'Continue →';
    place();
    if (!saved) return;
    if (root.activeElement!==back || back.disabled) next.focus({preventScroll:true});
  }
  function begin() {
    if (saved) return false;
    const state={open:!book.hidden,tab:activeTab(),scroll:scroll.scrollTop,focus:root.activeElement};
    try { dialog.showModal(); } catch { return false; }
    saved=state;
    ui.dataset.guiding='true';
    activity(true);
    show(0);
    if (!saved) return false;
    window.addEventListener('resize',refresh);
    for (const n of [note,book,scroll]) observer?.observe(n);
    return true;
  }
  function finish() {
    if (!saved) return;
    const state=saved;
    saved=null;
    observer?.disconnect();
    window.removeEventListener('resize',refresh);
    if (frame) cancelAnimationFrame(frame);
    frame=0;
    if (activeTab()!==state.tab) selectTab(state.tab,false);
    if (state.open) open(false);
    delete ui.dataset.guiding;
    scroll.scrollTop=state.scroll;
    if (!state.open) close(false);
    if (dialog.open) dialog.close();
    activity(false);
    if (state.focus?.isConnected) state.focus.focus({preventScroll:true});
    else if (state.open) replay.focus({preventScroll:true});
  }
  function move(delta) {
    if (index+delta>=steps.length) finish();
    else if (index+delta>=0) show(index+delta);
  }
  dialog.addEventListener('click',event=>{
    const command=event.target.closest('button')?.dataset.guide;
    if (command==='skip') finish();
    if (command==='back') move(-1);
    if (command==='next') move(1);
  });
  dialog.addEventListener('keydown',event=>{
    event.stopPropagation();
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key==='ArrowRight' || event.key==='ArrowLeft') {
      event.preventDefault();
      if (!event.repeat) move(event.key==='ArrowRight'?1:-1);
    }
  });
  dialog.addEventListener('cancel',event=>{event.preventDefault();finish();});
  dialog.addEventListener('close',()=>{if (!dialog.open) finish();});
  return {begin,finish,refresh};
}
