// Beat FM's interface walkthrough. The district campaign lives in tour.js.
// Only the deck's presentation changes here. Never click a highlighted control.
function mountBeatTutorial({root,ui,deck,pages,open,close,activeTab,selectTab,preview,start,activity}) {
  const get = selector => ui.querySelector(selector);
  const doc = ui.ownerDocument;
  const dialog = doc.createElement('dialog');
  if (typeof dialog.showModal !== 'function') return null;
  const steps = [
    [null,'.bt-dial','Beat FM','Find the cassette',
      'This cassette opens Beat FM, even when your skater is hidden. Press Continue to see where everything lives.'],
    ['session','.bt-tabs','Beat FM','Switch tabs',
      'Use Crew, Tricks, Radio and Setup to get around. This guide opens each tab for you and leaves your settings alone.'],
    ['session','.bt-roster','Crew','Pick your lead',
      'Click a portrait to choose your skater. The check mark shows who’s on the page. Scroll inside Crew for more controls.'],
    ['session','.bt-partner','Crew','Choose a partner',
      'Pick a duet partner, rotate through the crew or skate solo. Run signature just above plays your lead’s routine.'],
    ['session','[data-field="mode"]','Crew','Choose how to skate',
      'Pick a mode here. For keyboard control, use Steer now just below these options.'],
    ['session','.bt-challenges','Crew','Find a challenge',
      'Start a local rival match or crew relay here. The District tour controls just below let you start, resume or leave a route.'],
    ['session','.bt-hop','Crew','Move between tabs',preview
      ? 'In Tampermonkey, this sends your skater to another open tab running Beat. The offline preview stays on this page.'
      : 'Send your skater to another open tab running Beat. To bring them back, choose “Beat: controls / bring here” in Tampermonkey.'],
    ['tricks','.bt-lines summary','Tricks','Browse the trick list',
      'Open a group to see its routines. Pick a routine to play it, or scroll down to Individual tricks for a single move.'],
    ['station','.bt-playbar','Radio','Cue up a track',
      'Pick a track in the library and press Play radio. Use the arrows to skip tracks. Playback order, DJ arrangement and volume are below.'],
    ['setup','#bt-page-setup .bt-switches','Setup','Control page clicks',
      'Use Show skater to hide or bring back your rider. Turn off Clickable skater to let clicks pass through to the page.'],
    ['setup','.bt-faders','Setup','Adjust the ride',
      'Change speed, sprite size and ground clearance here. Scroll down for visual effects and motion, or up for paint color.'],
    ['setup','.bt-tutorial','Beat FM','Replay anytime',preview
      ? 'To replay the guide, open the cassette and choose Tutorial. Finish returns you to where you started.'
      : 'Open the cassette and choose Tutorial to replay this guide, or select “Beat: guided tutorial” in Tampermonkey.']
  ];
  const replay = get('.bt-tutorial');
  replay.hidden = false;
  replay.addEventListener('click',start);
  dialog.className='bt-walk';
  dialog.setAttribute('aria-labelledby','bt-walk-title');
  dialog.setAttribute('aria-describedby','bt-walk-copy');
  dialog.innerHTML=`
    <div class="bt-spot" aria-hidden="true"></div>
    <section class="bt-note">
      <div class="bt-note-head">
        <span class="bt-tape" aria-hidden="true"><i></i><b></b><i></i></span>
        <span class="bt-section"></span><span class="bt-count"></span>
      </div>
      <div class="bt-progress" aria-hidden="true">${'<i></i>'.repeat(steps.length)}</div>
      <div class="bt-copy" aria-live="polite" aria-atomic="true">
        <h2 id="bt-walk-title"></h2><p id="bt-walk-copy"></p>
      </div>
      <div class="bt-navigation">
        <button type="button" data-guide="skip">Skip tutorial</button>
        <button type="button" data-guide="back">Back</button>
        <button type="button" data-guide="next" autofocus>Continue →</button>
      </div>
    </section>`;
  ui.append(dialog);
  const spot=get('.bt-spot'), note=get('.bt-note');
  const back=get('[data-guide="back"]'), next=get('[data-guide="next"]');
  const meter=[...ui.querySelectorAll('.bt-progress i')];
  let saved=null, index=0, frame=0;
  const clamp=(n,low,high)=>Math.max(low,Math.min(n,high));

  function place() {
    if (!saved) return;
    const width=dialog.clientWidth, height=dialog.clientHeight, gap=17, edge=10;
    const bounds=pages.getBoundingClientRect();
    const compact=height<610 || width<690;
    let target=get(steps[index][1]);
    if (!target) { finish(); return; }
    // Keep the active portrait visible even if the full roster cannot fit.
    if (target.matches('.bt-roster') && (compact || bounds.height<target.offsetHeight+12))
      target=get('.bt-roster input:checked + .bt-card') || get('.bt-card');
    if (target.matches('.bt-faders') && compact) target=get('[data-field="scale"]');
    const inside=pages.contains(target);
    if (inside) {
      const r=target.getBoundingClientRect();
      if (r.top<bounds.top+6 || r.bottom>bounds.bottom-6 || (height<550 && width<565))
        pages.scrollTop+=r.top-bounds.top-9;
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
      const button=get('#bt-tab-'+tab);
      if (activeTab()!==button) selectTab(button,false);
    }
    get('.bt-section').textContent=section;
    get('.bt-count').textContent='Step '+(i+1)+' of '+steps.length;
    meter.forEach((bar,k)=>bar.classList.toggle('lit',k<=i));
    get('#bt-walk-title').textContent=title;
    get('#bt-walk-copy').textContent=copy;
    get('.bt-copy').scrollTop=0;
    back.disabled=i===0;
    next.textContent=i===steps.length-1?'Finish':'Continue →';
    place();
    if (!saved) return;
    if (root.activeElement!==back || back.disabled) next.focus({preventScroll:true});
  }
  function begin() {
    if (saved) return false;
    const state={open:!deck.hidden,tab:activeTab(),scroll:pages.scrollTop,focus:root.activeElement};
    try { dialog.showModal(); } catch { return false; }
    saved=state;
    ui.dataset.guiding='true';
    activity(true);
    show(0);
    window.addEventListener('resize',refresh);
    for (const n of [note,deck,pages]) observer?.observe(n);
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
    pages.scrollTop=state.scroll;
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
