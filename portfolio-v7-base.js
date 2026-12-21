(() => {
  'use strict';
  const root = document.documentElement;
  const theme = document.querySelector('[data-theme-button]');
  const preference = window.matchMedia('(prefers-color-scheme: dark)');
  const themeKey = 'dev-portfolio-theme';
  const themeNow = () => root.dataset.theme || (preference.matches ? 'dark' : 'light');
  if (theme) {
    const syncTheme = () => theme.setAttribute('aria-pressed', String(themeNow() === 'dark'));
    theme.addEventListener('click', () => {
      const next = themeNow() === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem(themeKey, next); } catch { /* Still works for this page. */ }
      syncTheme();
    });
    preference.addEventListener('change', syncTheme);
    window.addEventListener('storage', (event) => {
      if (event.key !== themeKey && event.key !== null) return;
      if (event.newValue === 'dark' || event.newValue === 'light') root.dataset.theme = event.newValue;
      else delete root.dataset.theme;
      syncTheme();
    });
    syncTheme();
    theme.hidden = false;
  }

  const menu = document.querySelector('.mobile-menu');
  if (menu) {
    const close = () => { menu.open = false; };
    for (const a of menu.querySelectorAll('a')) a.addEventListener('click', close);
    document.addEventListener('click', (event) => {
      if (menu.open && !menu.contains(event.target)) close();
    });
    document.addEventListener('keydown', (event) => {
      if (menu.open && event.key === 'Escape') {
        close();
        menu.querySelector('summary').focus();
      }
    });
  }

  const tools = document.getElementById('archive-tools');
  const list = document.getElementById('archive-list');
  if (tools && list) {
    const rows = [...list.children];
    const query = document.getElementById('project-q');
    const category = document.getElementById('project-category');
    const sort = document.getElementById('project-sort');
    const status = document.getElementById('archive-status');
    const empty = document.getElementById('archive-empty');
    const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
    const normalized = (value) => value.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const searchIndex = new Map(rows.map((row) => [row, normalized(row.querySelector('.archive-row').textContent + ' ' + row.dataset.search)]));
    const valid = (select, value, otherwise) => [...select.options].some((option) => option.value === value) ? value : otherwise;
    const fromUrl = () => {
      const params = new URLSearchParams(location.search);
      query.value = (params.get('q') || '').slice(0, 120);
      category.value = valid(category, params.get('category'), '');
      sort.value = valid(sort, params.get('sort'), 'selected');
    };
    const toUrl = () => {
      const url = new URL(location.href);
      const state = [['q', query.value.trim()], ['category', category.value], ['sort', sort.value === 'selected' ? '' : sort.value]];
      for (const [key, val] of state) {
        if (val) url.searchParams.set(key, val); else url.searchParams.delete(key);
      }
      if (url.href !== location.href) {
        try { history.replaceState(history.state, '', url); } catch { /* Filtering still works. */ }
      }
    };
    let currentSort = 'selected';
    const refresh = (write) => {
      const tokens = normalized(query.value).split(' ').filter(Boolean);
      let count = 0;
      for (const row of rows) {
        const inCategory = !category.value || row.dataset.categories.split(' ').includes(category.value);
        row.hidden = !inCategory || !tokens.every((token) => searchIndex.get(row).includes(token));
        if (!row.hidden) count += 1;
      }
      if (currentSort !== sort.value) {
        const cmpTitle = (a, b) => collator.compare(a.dataset.title, b.dataset.title);
        const sorted = rows.slice();
        if (sort.value === 'name') sorted.sort(cmpTitle);
        if (sort.value === 'name-reversed') sorted.sort((a,b) => cmpTitle(b,a));
        list.append(...sorted);
        currentSort = sort.value;
      }
      const message = count === rows.length ? `${count} projects` : `${count} of ${rows.length} projects`;
      if (status.textContent !== message) status.textContent = message;
      empty.hidden = count > 0;
      if (write) toUrl();
    };
    let timer;
    query.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => refresh(true), 95);
    });
    for (const select of [category, sort]) select.addEventListener('change', () => refresh(true));
    tools.addEventListener('submit', (event) => { event.preventDefault(); refresh(true); });
    tools.addEventListener('reset', (event) => {
      event.preventDefault();
      query.value = ''; category.value = ''; sort.value = 'selected';
      refresh(true);
      query.focus();
    });
    fromUrl(); refresh(false);
    window.addEventListener('popstate', () => { fromUrl(); refresh(false); });
    tools.hidden = false;

    const oldIds = new Map(rows.map((row) => {
      const href = row.querySelector('.archive-row').getAttribute('href');
      const id = /^work\/([a-z0-9-]+)\.html$/.exec(href);
      return [id ? id[1] : '', href];
    }));
    const handleLegacyLink = () => {
      const old = /^#case\/([a-z0-9-]+)$/i.exec(location.hash);
      if (old && oldIds.has(old[1].toLowerCase())) location.replace(oldIds.get(old[1].toLowerCase()));
    };
    handleLegacyLink(); window.addEventListener('hashchange', handleLegacyLink);
  }

  const copy = document.getElementById('copy-email');
  const copyStatus = document.getElementById('copy-status');
  const email = 'dev25bansal@gmail.com';
  if (copy && copyStatus) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(email);
        copyStatus.textContent = 'Email address copied.';
      } catch {
        copyStatus.textContent = 'Copy this address manually: ' + email;
      }
    });
  }
  const draft = document.getElementById('draft-panel');
  const form = document.getElementById('contact-form');
  if (draft && form) {
    draft.hidden = false;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const f = new FormData(form);
      const subject = `${f.get('topic')} — ${f.get('name')}`.replace(/[\r\n]+/g, ' ').trim();
      const body = f.get('message').trim().replace(/\r?\n/g, '\r\n');
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }
})();
