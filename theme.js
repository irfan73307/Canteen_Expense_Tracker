(function(){
  const THEME_KEY = 'app.theme';
  const DARK_KEY = 'app.dark';
  const THEMES = ['blue','green','minimal','fun'];

  function applyTheme(theme, dark) {
    const b = document.body;
    // Remove previous theme classes
    THEMES.forEach(t => b.classList.remove('theme-' + t));
    if (THEMES.includes(theme)) b.classList.add('theme-' + theme);
    b.classList.toggle('dark', !!dark);
  }

  function readPrefs() {
    const theme = localStorage.getItem(THEME_KEY) || 'blue';
    const dark = localStorage.getItem(DARK_KEY) === '1';
    return { theme, dark };
  }

  function writePrefs(theme, dark) {
    if (theme) localStorage.setItem(THEME_KEY, theme);
    localStorage.setItem(DARK_KEY, dark ? '1' : '0');
  }

  function initToggle(buttonId) {
    const btn = document.getElementById(buttonId);
    if (!btn) return;
    const prefs = readPrefs();
    applyTheme(prefs.theme, prefs.dark);
    if (prefs.dark) { btn.setAttribute('aria-pressed','true'); btn.dataset.on = '1'; }
    btn.addEventListener('click', () => {
      const now = document.body.classList.toggle('dark');
      btn.setAttribute('aria-pressed', now ? 'true' : 'false');
      btn.dataset.on = now ? '1' : '0';
      const { theme } = readPrefs();
      writePrefs(theme, now);
    });
  }

  function initThemeChips(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const prefs = readPrefs();
    el.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'theme-chips';
    const title = document.createElement('div');
    title.className = 'theme-chips-title';
    title.textContent = 'Theme:';
    wrap.appendChild(title);
    THEMES.forEach(t => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'theme-chip' + (prefs.theme === t ? ' active' : '');
      chip.dataset.theme = t;
      chip.textContent = t.charAt(0).toUpperCase() + t.slice(1);
      chip.addEventListener('click', () => {
        const { dark } = readPrefs();
        writePrefs(t, dark);
        applyTheme(t, dark);
        // update chip active state
        el.querySelectorAll('.theme-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
      });
      wrap.appendChild(chip);
    });
    el.appendChild(wrap);
  }

  // Expose minimal API
  window.AppTheme = { applyTheme, initToggle, initThemeChips, readPrefs, writePrefs };
})();
