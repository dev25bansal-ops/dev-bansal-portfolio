try {
  if (localStorage.getItem('dev-studio-motion') === 'paused') document.documentElement.dataset.studioMotion = 'off';
  const saved = localStorage.getItem('dev-portfolio-theme');
  if (saved === 'dark' || saved === 'light') document.documentElement.dataset.theme = saved;
} catch { /* Storage can be unavailable; the default theme and motion still apply. */ }
