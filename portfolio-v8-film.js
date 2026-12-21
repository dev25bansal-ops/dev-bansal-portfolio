(() => {
  'use strict';
  const root = document.documentElement;
  const story = document.getElementById('story');
  const sceneMotion = document.getElementById('scene-motion');
  const header = document.querySelector('.site-header');
  if (!story || !sceneMotion || !header) return;
  const board = story.querySelector('.film-pinboard');
  const hero = document.querySelector('.hero-film');
  const about = document.querySelector('.about-film');
  const toggle = story.querySelector('[data-film-toggle]');
  const controlSet = story.querySelector('.film-controls');
  const shots = [...story.querySelectorAll('[data-film-shot]')];
  const buttons = [...story.querySelectorAll('[data-film-jump]')];
  const transcript = story.querySelector('.film-transcript');
  const caseLinks = [...transcript.querySelectorAll('[data-film-case]')];
  const activeCase = story.querySelector('[data-active-case]');
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  // Short/zoomed viewports read the ordinary article, not a clipped sticky stage.
  const fit = matchMedia('(min-height: 530px) and (min-width: 318px)');
  const supported = CSS.supports('position', 'sticky') && CSS.supports('clip-path', 'circle(47% at 50% 50%)');
  const centers = [.11, .50, .865];
  const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const smooth = (v) => {const x = clamp(v); return x * x * (3 - 2 * x);};
  const span = (v, a, b) => clamp((v - a) / (b - a));
  const put = (node, key, value) => {
    if (node.style.getPropertyValue(key) !== value) node.style.setProperty(key, value);
  };
  const toggleLabel = toggle.querySelector('[data-film-motion]');
  let headerHeight = 64, active = -1, frame = 0, mode = false;
  let lastProgress = -1;
  toggle.hidden = false;

  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(render);
  }
  function measure() {
    headerHeight = Math.round(header.getBoundingClientRect().height);
    put(story, '--film-top', `${headerHeight}px`);
    put(root, '--film-header', `${headerHeight}px`);
    lastProgress = -1;
    schedule();
  }
  function showChapter(chapter) {
    if (active === chapter) return;
    active = chapter;
    story.dataset.filmActive = String(chapter);
    activeCase.setAttribute('href', caseLinks[chapter].getAttribute('href'));
    activeCase.setAttribute('aria-label', `Open case: ${caseLinks[chapter].textContent.trim()}`);
    buttons.forEach((btn, index) => {
      if (index === chapter) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    });
  }
  function sync(keepPlace) {
    const on = root.dataset.studioMotion === 'on';
    const cinematic = on && fit.matches && supported;
    const rect = keepPlace && cinematic !== mode ? story.getBoundingClientRect() : null;
    const wasReading = rect && rect.top <= headerHeight + 6 && rect.bottom > headerHeight + 75;
    toggleLabel.textContent = on ? 'Motion on' : 'Motion off';
    toggle.setAttribute('aria-pressed', String(on));
    if (mode !== cinematic) {
      const focusedInControls = controlSet.contains(document.activeElement);
      const focusedInTranscript = transcript.contains(document.activeElement);
      mode = cinematic;
      story.dataset.film = mode ? 'motion' : 'static';
      controlSet.hidden = !mode;
      caseLinks.forEach((link) => { if (mode) link.tabIndex = -1; else link.removeAttribute('tabindex'); });
      if (!mode) {
        delete story.dataset.filmActive;
        delete root.dataset.filmBand;
      }
      if ((focusedInControls && !mode) || (focusedInTranscript && mode)) toggle.focus({preventScroll:true});
      if (wasReading) {
        const y = window.scrollY + story.getBoundingClientRect().top - headerHeight;
        window.scrollTo({top: Math.max(0, y), behavior: 'instant'});
      }
    }
    if (mode) about.setAttribute('data-film-underline', '');
    else {
      about.removeAttribute('data-film-underline');
      hero.removeAttribute('data-film-hero-motion');
      put(about,'--film-underline','1');
    }
    active = -1;
    measure();
  }
  function render() {
    frame = 0;
    if (!mode) return;
    const rect = story.getBoundingClientRect();
    const viewport = window.innerHeight;
    const boardHeight = board.offsetHeight;
    const heroRect = hero.getBoundingClientRect();
    const top = about.getBoundingClientRect().top;
    const track = Math.max(1, story.offsetHeight - boardHeight);
    const p = Math.round(clamp((headerHeight - rect.top) / track) * 10000) / 10000;
    const pinned = rect.top <= headerHeight + 1 && rect.bottom >= headerHeight + boardHeight * .74;
    const chapter = p >= .715 ? 2 : p >= .354 ? 1 : 0;
    if (pinned && chapter === 1) root.dataset.filmBand = 'light';
    else if (root.dataset.filmBand) delete root.dataset.filmBand;
    if (p !== lastProgress) {
      lastProgress = p;
      put(story, '--film-progress', String(p));
      put(story, '--film-r1', (179 * smooth(span(p, .225, .432))).toFixed(2) + '%');
      put(story, '--film-r2', (179 * smooth(span(p, .60, .803))).toFixed(2) + '%');
      showChapter(chapter);
      shots.forEach((shot, index) => {
        const x = clamp((p - centers[index]) / .25, -1, 1);
        put(shot, '--film-shift', `${(-25*x).toFixed(1)}px`);
        put(shot, '--film-scale', (1 - .063 * x).toFixed(3));
        put(shot, '--film-art-shift', `${(25*x).toFixed(1)}px`);
        put(shot, '--film-tilt', `${(10*x).toFixed(1)}deg`);
        put(shot, '--film-shift-mobile', `${(-5*x).toFixed(1)}px`);
        put(shot, '--film-art-shift-mobile', `${(6*x).toFixed(1)}px`);
        put(shot, '--film-tilt-mobile', `${(2*x).toFixed(1)}deg`);
      });
    }
    if (heroRect.bottom > headerHeight) {
      hero.setAttribute('data-film-hero-motion','');
      put(hero, '--film-hero-shift', `${(30*clamp((headerHeight-heroRect.top)/heroRect.height)).toFixed(1)}px`);
    }
    put(about, '--film-underline', (.14 + .86 * smooth(span(top, viewport*.92, viewport*.35))).toFixed(3));
  }
  function moveTo(index) {
    const top = story.getBoundingClientRect().top + window.scrollY - headerHeight;
    const track = Math.max(1, story.offsetHeight - board.offsetHeight);
    window.scrollTo({top: top + centers[index] * track, behavior: motionQuery.matches ? 'instant' : 'smooth'});
  }
  buttons.forEach((button,index) => {
    button.addEventListener('click', () => moveTo(index));
    button.addEventListener('keydown', (event) => {
      const next = {ArrowLeft: Math.max(0, index-1), ArrowRight: Math.min(buttons.length-1,index+1), Home:0, End:buttons.length-1}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      buttons[next].focus({preventScroll:true});
      moveTo(next);
    });
  });
  toggle.addEventListener('click', () => sceneMotion.click());
  new MutationObserver(() => sync(true)).observe(root, {attributes: true, attributeFilter:['data-studio-motion']});
  fit.addEventListener('change', () => sync(true));
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', measure, {passive:true});
  addEventListener('pageshow', measure);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && frame) {cancelAnimationFrame(frame);frame=0;}
    else schedule();
  });
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(header);
  sync(false);
})();
