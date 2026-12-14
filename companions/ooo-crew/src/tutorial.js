// Point at the live field guide without dispatching any of its commands.
function mountOooTutorial(options) {
  'use strict';
  const {root, book, page, launcher, preview, read, write, selectTab, canStart, onToggle} = options;
  const seen = 'ooo-crew.tutorial.v1';
  const steps = [
    [null, '.launcher-row', 'Welcome to Ooo', 'Find the field guide', 'Click OOO or press Alt + Shift + O to open the guide. The little button beside OOO pauses or resumes the crew.'],
    ['crew', '.presets', 'The crew', 'Pick a party', 'In The crew, pick a preset to replace your whole lineup. To handpick friends, use the cards just below.'],
    ['crew', '.crew-member', 'The crew', 'Invite a friend', 'Use + to invite a friend or ✓ to send them home. The buttons under their name play tricks once they join.'],
    ['play', '.tool-row', 'Adventures', 'Play on the page', 'Turn on Play mode to tap or drag a friend. Choose Drop snack or Gather here, then click a spot. Esc cancels and restores normal clicks.'],
    ['play', '.scene', 'Adventures', 'Start a scene', 'Select a scene card to play it. If friends are missing, the card tells you who to invite from The crew.'],
    ['style', '.themes', 'Your world', 'Make it yours', 'Pick a cover here. Scroll down to adjust size, pace, motion, speech bubbles and sound. Your choices save automatically.'],
    ['style', '[data-command="snooze"]', 'Your world', 'Keep one site quiet', preview
      ? 'On a website, Snooze hides the crew just there. Open OOO to wake them again. Site snoozing is unavailable in this local preview.'
      : 'Snooze hides the crew on this website only. Open OOO and come back to this button to wake them here.'],
    ['style', preview ? '[data-update-panel]' : '[data-update-check]', 'Your world', 'Check for updates', preview
      ? 'The installed script lets you check for a new version here or switch off daily notices. This offline preview skips those checks.'
      : 'Check for a new version here. Turn off Daily update notices just above this button if you prefer to check manually.'],
    ['journal', '.stamp', 'Postcards', 'Keep your memories', 'Each question mark is a missing stamp. Your postcards stay with you across sites.'],
    ['journal', '.footer', 'Field guide', 'Back to browsing', 'Hide crew works across sites. OOO stays put. Press Esc to close the guide. Replay with Tutorial here or in the Tampermonkey menu.']
  ];
  const replay = root.querySelector('.tutorial');
  const dialog = document.createElement('dialog');
  if (typeof dialog.showModal !== 'function') return null;
  dialog.className = 'tour';
  dialog.setAttribute('aria-labelledby', 'tour-title');
  dialog.setAttribute('aria-describedby', 'tour-copy');
  dialog.innerHTML = `
    <div class="tour-spot" aria-hidden="true"></div>
    <section class="tour-card">
      <div class="tour-text" aria-live="polite" aria-atomic="true">
        <div class="tour-top">
          <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
            <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" stroke-width="1.5"/>
            <path d="m23 6-4 13-10 7 4-13z" fill="currentColor"/><path d="m23 6-4 13-6-6z" fill="#e9a23e"/>
            <circle cx="16" cy="16" r="1.8" fill="var(--paper)"/>
          </svg>
          <span class="tour-chapter"></span><span class="tour-count"></span>
        </div>
        <div class="tour-track" aria-hidden="true"><i></i></div>
        <h2 id="tour-title"></h2><p id="tour-copy"></p>
      </div>
      <div class="tour-actions">
        <button type="button" data-tour="skip">Skip tutorial</button>
        <button type="button" data-tour="back">Back</button>
        <button type="button" data-tour="next" autofocus>Continue →</button>
      </div>
    </section>`;
  root.append(dialog);
  replay.hidden = false;
  const get = selector => dialog.querySelector(selector);
  const card = get('.tour-card'), spot = get('.tour-spot');
  const next = get('[data-tour="next"]'), back = get('[data-tour="back"]');
  let index = 0, previous = null, frame = 0, suspended = false;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  function place() {
    if (!previous) return;
    const w = dialog.clientWidth, h = dialog.clientHeight, edge = 10, gap = 18;
    // On short phones point to the control instead of the entire card.
    const compact = h < 620 && w < 580;
    let selector = steps[index][1];
    if (compact && selector === '.crew-member') selector = '.join';
    if (compact && selector === '.stamp') selector = '#tab-journal';
    const target = root.querySelector(selector);
    if (!target) return finish();
    // Scroll only the book. scrollIntoView can move the host website too.
    const bounds = page.getBoundingClientRect();
    if (page.contains(target)) {
      const r = target.getBoundingClientRect();
      if (r.top < bounds.top + 6 || r.bottom > bounds.bottom - 6)
        page.scrollTop += r.top - bounds.top - 8;
    }
    const r = target.getBoundingClientRect();
    const left = Math.max(2, r.left - 5), right = Math.min(w - 2, r.right + 5);
    const top = Math.max(page.contains(target) ? bounds.top : 2, r.top - 5);
    const bottom = Math.min(page.contains(target) ? bounds.bottom : h - 2, r.bottom + 5);
    const cx = (left + right) / 2, cy = (top + bottom) / 2;
    Object.assign(spot.style, {left:left+'px', top:top+'px', width:(right-left)+'px', height:(bottom-top)+'px'});
    // The guide is anchored to the left. On phones use the room above or below.
    const room = w - right - edge - gap;
    const side = room >= (h < 550 ? 249 : 285);
    const below = h - bottom >= top;
    const height = side ? h - edge*2 : (below ? h-bottom : top) - gap - edge;
    card.style.width = Math.min(362, side ? room : w - edge*2) + 'px';
    card.style.maxHeight = Math.max(72, height) + 'px';
    const cw = card.offsetWidth, ch = card.offsetHeight;
    const x = side ? right+gap : clamp(cx-cw/2, edge, w-cw-edge);
    const y = side ? clamp(cy-ch/2, edge, h-ch-edge) : below ? bottom+gap : top-gap-ch;
    card.style.left = x+'px';
    card.style.top = y+'px';
    spot.dataset.side = side ? 'right' : below ? 'below' : 'above';
    spot.style.setProperty('--tip', (side ? clamp(cy-y,18,ch-18)+y-top : clamp(cx-x,18,cw-18)+x-left)+'px');
  }
  function refresh() {
    if (previous && !suspended && !frame) frame = requestAnimationFrame(() => { frame = 0; place(); });
  }
  const observer = typeof ResizeObserver==='function' ? new ResizeObserver(refresh) : null;
  function setBook(show) {
    book.hidden = !show;
    launcher.setAttribute('aria-expanded', String(show));
  }
  function show(i) {
    index = i;
    const [tab,,chapter,title,copy] = steps[i];
    setBook(!!tab);
    if (tab && page.id !== 'page-'+tab) selectTab(tab);
    get('.tour-chapter').textContent = chapter;
    get('.tour-count').textContent = 'Step '+(i+1)+' of '+steps.length;
    get('.tour-track i').style.width = ((i+1)/steps.length*100)+'%';
    get('#tour-title').textContent = title;
    get('#tour-copy').textContent = copy;
    back.disabled = i === 0;
    next.textContent = i === steps.length-1 ? 'Finish' : 'Continue →';
    get('.tour-text').scrollTop = 0;
    place();
    if (root.activeElement !== back || back.disabled) next.focus({preventScroll:true});
  }
  function unwatch() {
    observer?.disconnect();
    window.removeEventListener('resize', refresh);
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }
  function watch() {
    window.addEventListener('resize', refresh);
    observer?.observe(card);
    observer?.observe(book);
  }
  // A hidden modal would still make the website inert. Release it between visits.
  function suspend() {
    if (!previous || suspended) return;
    suspended = true;
    unwatch();
    if (dialog.open) dialog.close();
  }
  function resume() {
    if (!suspended) return;
    suspended = false;
    if (!canStart()) return finish();
    try { dialog.showModal(); } catch { return finish(); }
    watch();
    place();
  }
  function finish() {
    if (!previous) return;
    const saved = previous;
    previous = null;
    suspended = false;
    unwatch();
    if (page.id !== 'page-'+saved.tab) selectTab(saved.tab);
    setBook(saved.open);
    page.scrollTop = saved.scroll;
    if (dialog.open) dialog.close();
    root.host.removeAttribute('data-touring');
    onToggle(false);
    if (saved.open) {
      const focus = saved.focus?.isConnected ? saved.focus :
        [...book.querySelectorAll('[data-focus]')].find(el => el.dataset.focus === saved.key);
      (focus || replay).focus({preventScroll:true});
    }
  }
  function start() {
    if (previous || !canStart()) return false;
    const focus = root.activeElement;
    const snapshot = {open:!book.hidden, tab:page.getAttribute('aria-labelledby').slice(4),
      scroll:page.scrollTop, focus, key:focus?.dataset.focus};
    try { dialog.showModal(); } catch { return false; }
    previous = snapshot;
    root.host.setAttribute('data-touring','');
    onToggle(true);
    show(0);
    watch();
    write(seen, true);
    return true;
  }
  function advance() { if (index+1 === steps.length) finish(); else show(index+1); }
  function retreat() { if (index) show(index-1); }
  replay.addEventListener('click', start);
  dialog.addEventListener('click', event => {
    const action = event.target.closest('button')?.dataset.tour;
    if (action === 'next') advance();
    if (action === 'back') retreat();
    if (action === 'skip') finish();
  });
  dialog.addEventListener('cancel', event => { event.preventDefault(); finish(); });
  dialog.addEventListener('close', () => { if (!dialog.open && !suspended) finish(); });
  dialog.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      if (!event.repeat) event.key === 'ArrowRight' ? advance() : retreat();
    }
  });
  return {start, refresh, finish, suspend, resume, auto:() => !read(seen,false) && start()};
}
