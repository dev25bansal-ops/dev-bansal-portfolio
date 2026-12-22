(() => {
  'use strict';
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const root = document.documentElement;
  const declineMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motionAllowed = () => !declineMotion.matches && root.dataset.studioMotion !== 'off';
  const hasDialog = typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal === 'function';
  function modal(dialog) {
    if (!hasDialog || !dialog) return null;
    let opener;
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog || event.detail === 0) return;
      const r = dialog.getBoundingClientRect();
      const inside = event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom;
      if (!inside) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (!dialog.open && opener && opener.isConnected && opener.getClientRects().length) opener.focus({ preventScroll: true });
    });
    return (button) => {
      if (dialog.open) return;
      opener = button;
      dialog.showModal();
    };
  }

  const directory = modal($('#site-directory'));
  if (directory) {
    const opener = $('#directory-open');
    opener.hidden = false;
    $('#menu-fallback').hidden = true;
    opener.addEventListener('click', () => directory(opener));
  }
  const avatarDialog = $('#avatar-dialog');
  const avatarModal = modal(avatarDialog);
  if (avatarModal) {
    const button = $('#avatar-open');
    const art = $('#avatar-dialog-photo');
    const wave = $('#avatar-wave');
    const line = $('#avatar-line');
    button.hidden = false;
    $('.avatar-entry').hidden = true;
    function setWave(active) {
      const asset = active ? art.dataset.wave : art.dataset.desk;
      if (art.getAttribute('src') !== asset) art.src = asset;
      art.alt = active ? 'Dev’s illustrated avatar waving' : 'Dev’s illustrated avatar at his desk';
      avatarDialog.dataset.pose = active ? 'wave' : 'desk';
      $('span', wave).textContent = active ? 'Back to desk' : 'Say hi';
      line.textContent = active ? 'Hi! Glad you stopped by.' : 'Desk mode. Ready to build.';
    }
    button.addEventListener('click', () => {
      setWave(false);
      avatarModal(button);
    });
    wave.addEventListener('click', () => setWave(avatarDialog.dataset.pose !== 'wave'));
    const inlineStage = $('#hero-studio');
    if (inlineStage) $('.actions a', avatarDialog).addEventListener('click', () => avatarDialog.close());
  }

  const ribbon = $('.signal-ribbon');
  if (ribbon && 'IntersectionObserver' in window) {
    let seen = false;
    const sync = () => { ribbon.dataset.running = String(seen && !document.hidden); };
    new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; sync(); }).observe(ribbon);
    document.addEventListener('visibilitychange', sync);
  }
  const reel = $('#featured-reel');
  if (reel) {
    const prev = $('[data-reel-prev]');
    const next = $('[data-reel-next]');
    const report = $('#reel-status');
    const slides = [...reel.children];
    const fmt = (i) => String(i).padStart(2, '0');
    const starts = () => {
      const first = slides[0].offsetLeft;
      return slides.map((slide) => slide.offsetLeft - first);
    };
    const lastIndex = (values, predicate) => {
      for (let i = values.length - 1; i >= 0; i -= 1) if (predicate(values[i])) return i;
      return -1;
    };
    let pending = 0;
    function syncReel() {
      pending = 0;
      const left = reel.scrollLeft;
      const last = Math.max(0, reel.scrollWidth - reel.clientWidth);
      const positions = starts();
      const first = lastIndex(positions, (x) => x <= left + 8);
      const end = lastIndex(positions, (x) => x < left + reel.clientWidth - 19);
      const label = `${fmt(first + 1)}${end > first ? '–' + fmt(end + 1) : ''} / ${fmt(slides.length)}`;
      if (report.textContent !== label) report.textContent = label;
      prev.setAttribute('aria-disabled', String(left <= 3));
      next.setAttribute('aria-disabled', String(left >= last - 3));
    }
    function maybeSync() { if (!pending) pending = requestAnimationFrame(syncReel); }
    function advance(direction) {
      const positions = starts();
      const left = reel.scrollLeft;
      const target = direction > 0 ? positions.find((x) => x > left + 6) : positions[lastIndex(positions, (x) => x < left - 6)];
      if (typeof target !== 'number') return;
      reel.scrollTo({ left: target, behavior: motionAllowed() ? 'smooth' : 'instant' });
    }
    prev.addEventListener('click', () => { if (prev.getAttribute('aria-disabled') !== 'true') advance(-1); });
    next.addEventListener('click', () => { if (next.getAttribute('aria-disabled') !== 'true') advance(1); });
    reel.addEventListener('scroll', maybeSync, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(maybeSync).observe(reel);
    else window.addEventListener('resize', maybeSync, { passive: true });
    $('.reel-controls').hidden = false;
    syncReel();
  }

  const archive = $('#archive-list');
  if (archive) {
    const facets = $('#archive-facets');
    const form = $('#archive-tools');
    const category = $('#project-category');
    const chips = $$('[data-filter]', facets);
    const viewButtons = $$('[data-view]', facets);
    const rows = [...archive.children];
    const quick = $('#quick-view');
    const openQuick = modal(quick);
    function selectCategory(value) {
      for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.filter === value));
    }
    function drawView(value, store = true) {
      const view = value === 'list' ? 'list' : 'grid';
      archive.dataset.view = view;
      for (const b of viewButtons) b.setAttribute('aria-pressed', String(b.dataset.view === view));
      for (const row of rows) {
        const shown = row.querySelector(':scope > .viz');
        if (view === 'grid') {
          if (!shown) row.prepend($('.quick-art', row).content.cloneNode(true));
        } else if (shown) shown.remove();
      }
      if (store) {
        const url = new URL(location.href);
        if (view === 'list') url.searchParams.set('view', 'list'); else url.searchParams.delete('view');
        if (url.href !== location.href) try { history.replaceState(history.state, '', url); } catch { /* State still works for this page. */ }
      }
    }
    for (const chip of chips) chip.addEventListener('click', () => {
      category.value = chip.dataset.filter;
      category.dispatchEvent(new Event('change', { bubbles: true }));
    });
    for (const b of viewButtons) b.addEventListener('click', () => drawView(b.dataset.view));
    category.addEventListener('change', () => selectCategory(category.value));
    form.addEventListener('reset', () => selectCategory(category.value));
    function fromUrl() { selectCategory(category.value); drawView(new URLSearchParams(location.search).get('view'), false); }
    window.addEventListener('popstate', fromUrl);
    fromUrl();
    facets.hidden = false;
    if (openQuick) for (const row of rows) {
      const opener = $('.quick-open', row);
      const caseLink = $('.archive-row', row);
      opener.hidden = false;
      opener.addEventListener('click', () => {
        $('[data-quick-kicker]', quick).textContent = row.dataset.kind + ' / ' + row.dataset.year;
        $('#quick-title', quick).textContent = row.dataset.title;
        $('#quick-description', quick).textContent = $('.row-title>span', row).textContent;
        $('[data-q-evidence]', quick).textContent = $('.row-result', row).textContent;
        $('[data-q-scope]', quick).textContent = row.dataset.scope;
        $('[data-q-art]', quick).replaceChildren($('.quick-art', row).content.cloneNode(true));
        const full = document.createElement('a');
        full.className = 'button primary';
        full.href = caseLink.href;
        full.textContent = 'Read the full case study →';
        $('[data-q-links]', quick).replaceChildren(full, $('.quick-links', row).content.cloneNode(true));
        openQuick(opener);
      });
    }
  }

  const figure = $('#figure-dialog');
  const openFigure = modal(figure);
  if (openFigure) {
    const source = $$('.figure-card');
    let picked = 0;
    function showFigure(index, announce = true) {
      picked = (index + source.length) % source.length;
      const card = source[picked];
      const count = `${String(picked + 1).padStart(2, '0')} / ${String(source.length).padStart(2, '0')}`;
      $('[data-figure-count]', figure).textContent = count;
      $('#figure-dialog-title', figure).textContent = card.dataset.figureTitle;
      $('[data-figure-content]', figure).replaceChildren($('.figure-body', card).cloneNode(true));
      $('[data-figure-status]', figure).textContent = announce ? count + ' · ' + card.dataset.figureTitle : '';
      figure.scrollTop = 0;
    }
    for (const button of $$('[data-figure-open]')) {
      button.hidden = false;
      button.addEventListener('click', () => { showFigure(Number(button.dataset.figureOpen), false); openFigure(button); });
    }
    $('[data-figure-prev]', figure).addEventListener('click', () => showFigure(picked - 1));
    $('[data-figure-next]', figure).addEventListener('click', () => showFigure(picked + 1));
    figure.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault(); showFigure(picked + (event.key === 'ArrowRight' ? 1 : -1));
      }
    });
  }

  const inquiry = $('#inquiry-app');
  if (inquiry) {
    const form = $('#inquiry-form');
    const first = $('[data-inquiry-step="1"]', form);
    const second = $('[data-inquiry-step="2"]', form);
    const progress = $('#inquiry-progress');
    const output = $('#draft-result');
    const draft = $('#draft-link');
    const directAddress = draft.getAttribute('href');
    const topics = {
      role: ['Role or internship', 'Share the role, team, and a link to the posting if there is one.'],
      research: ['Research collaboration', 'Include the research question and what you’d like to work on together.'],
      project: ['Technical project', 'Describe the problem, the system, and the outcome you’re aiming for.'],
      other: ['Portfolio inquiry', 'Share whatever context is useful.']
    };
    let step = 1;
    function go(next) {
      step = next;
      const topic = $('[name=intent]:checked', form);
      first.hidden = step !== 1;
      second.hidden = step !== 2;
      for (const el of $$('input,textarea', first)) el.disabled = step !== 1;
      for (const el of $$('input,textarea', second)) el.disabled = step !== 2;
      progress.textContent = step === 1 ? 'STEP 1 / 2 · TOPIC' : 'STEP 2 / 2 · DETAILS';
      if (step === 2 && topic && topics[topic.value]) $('#inquiry-prompt').textContent = topics[topic.value][1];
      (step === 1 ? $('#topic-title') : $('#inquiry-details')).focus();
    }
    for (const element of $$('input,textarea', second)) element.disabled = true;
    $('[data-inquiry-back]', form).addEventListener('click', () => go(1));
    form.addEventListener('input', () => { output.hidden = true; });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (step === 1) { go(2); return; }
      const topic = $('[name=intent]:checked', form);
      if (!topic || !topics[topic.value]) { go(1); return; }
      const fields = new FormData(form);
      const oneLine = (value) => (value || '').trim().replace(/[\r\n]+/g, ' ');
      const name = oneLine(fields.get('name'));
      const team = oneLine(fields.get('team'));
      const text = (fields.get('message') || '').trim().replace(/\r?\n/g, '\r\n');
      if (!name || !text) {
        const empty = form.elements[name ? 'message' : 'name'];
        empty.value = ''; empty.reportValidity(); return;
      }
      const subject = `${topics[topic.value][0]} — ${name}`;
      const body = ['Hi Dev,', '', text, '', name, ...(team ? [team] : [])].join('\r\n');
      draft.href = `${directAddress}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      output.hidden = false;
      window.location.href = draft.href;
    });
    inquiry.hidden = false;
  }

  const ranking = $('#ranking-form');
  if (ranking) {
    const query = $('#ranking-query');
    const list = $('.ranking-records');
    const rows = [...list.children];
    const tokenize = (s) => s.toLowerCase().match(/[a-z0-9]+/g) || [];
    const edges = {cache:['bench'],bench:['cache','vector'],vector:['text','graph'],text:['vector'],graph:['vector']};
    const data = rows.map((row,i) => ({row, i, key:row.dataset.doc, terms:new Set(tokenize($('h3',row).textContent+' '+$('p',row).textContent)), context:new Set(tokenize(row.dataset.concepts))}));
    function score() {
      const words = [...new Set(tokenize(query.value.trim()))];
      const withContext = ranking.elements.ranking.value === 'context';
      const scored = data.map((entry) => {
        const exact = words.filter((word) => entry.terms.has(word)).length;
        const related = withContext ? words.filter((word) => entry.context.has(word) && !entry.terms.has(word)).length : 0;
        return {...entry, exact, related, score:exact*4+related*2, linked:false};
      });
      if (withContext) {
        const matched = new Set(scored.filter((row) => row.score > 0).map((row) => row.key));
        for (const row of scored) if (!row.score && (edges[row.key] || []).some((id) => matched.has(id))) {row.score=1;row.linked=true;}
      }
      scored.sort((a,b) => b.score-a.score || a.i-b.i);
      let count=0;
      for (const {row,score,exact,related,linked} of scored) {
        row.hidden = Boolean(words.length && !score);
        if (!row.hidden) count+=1;
        const reason = $('[data-hit-reason]',row);
        reason.hidden = !words.length || !score;
        reason.textContent = linked ? 'LINKED NOTE' : [exact ? 'EXACT TERM' : '',related ? 'RELATED TERM' : ''].filter(Boolean).join(' · ');
        list.append(row);
      }
      $('#ranking-status').textContent = words.length ? `${count} of ${rows.length} notes` : `${rows.length} sample notes`;
      $('#ranking-empty').hidden = count > 0;
    }
    ranking.addEventListener('submit', (event) => {event.preventDefault();score();});
    ranking.addEventListener('change', score);
    for (const button of $$('[data-query]', ranking)) button.addEventListener('click', () => {query.value=button.dataset.query;score();});
    ranking.hidden=false;
    score();
  }
})();
