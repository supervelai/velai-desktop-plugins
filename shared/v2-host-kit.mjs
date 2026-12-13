/**
 * Shared V2 Host Theme & Compact Surface Kit (Single Source of Truth).
 *
 * Rendered deterministically into each standalone single-file plugin `ui/index.html`
 * by `scripts/lib/ui-kit.mjs` during `npm run build`, and verified by `npm run check`.
 * Plugins run under a strict standalone CSP with zero external `<script src>` or `<link href>`.
 */

const fmtVars = vars => Object.entries(vars).map(([k, v]) => `${k}: ${v};`).join(' ');

const compactSels = sels => sels.flatMap(s => [`html[data-surface="chat"] ${s}`, `html[data-surface="assistant"] ${s}`]).join(', ');

export function renderV2Css(cfg) {
  const lines = [];
  const accentVar = cfg.accentVar || '--accent';
  const darkVars = cfg.dark || {};
  const lightVars = cfg.light || {};
  const hostDarkVars = cfg.hostDark || {};
  const hostLightVars = cfg.hostLight || {};

  if (!cfg.omitStatic && Object.keys(darkVars).length) {
    lines.push(`    :root[data-theme="dark"], html[data-theme="dark"] { color-scheme: dark; ${fmtVars(darkVars)} }`);
  }
  if (!cfg.omitStatic && Object.keys(lightVars).length) {
    lines.push(`    :root[data-theme="light"], html[data-theme="light"] { color-scheme: light; ${fmtVars(lightVars)} }`);
  }
  if (Object.keys(hostDarkVars).length) {
    lines.push(
      `    :root[data-theme="dark"]:not([data-theme-override="1"]):not([data-host-tone="light"]), html[data-theme="dark"]:not([data-theme-override="1"]):not([data-host-tone="light"]), :root[data-host-tone="dark"]:not([data-theme-override="1"]), html[data-host-tone="dark"]:not([data-theme-override="1"]) { color-scheme: dark; ${fmtVars(hostDarkVars)} }`,
    );
  }
  if (Object.keys(hostLightVars).length) {
    lines.push(
      `    :root[data-theme="light"]:not([data-theme-override="1"]):not([data-host-tone="dark"]), html[data-theme="light"]:not([data-theme-override="1"]):not([data-host-tone="dark"]), :root[data-host-tone="light"]:not([data-theme-override="1"]), html[data-host-tone="light"]:not([data-theme-override="1"]) { color-scheme: light; ${fmtVars(hostLightVars)} }`,
    );
  }
  if (Array.isArray(cfg.extraLight) && cfg.extraLight.length) {
    for (const [sel, decl] of cfg.extraLight) lines.push(`    ${sel} { ${decl} }`);
  }

  const c = cfg.compact;
  if (c) {
    const oneCol = [
      ...(c.shell || []).filter(([, decl]) => decl === 'grid-template-columns: 1fr !important;').map(([s]) => s),
      ...(c.col1 || []),
    ];
    const otherShell = (c.shell || []).filter(([, decl]) => decl !== 'grid-template-columns: 1fr !important;');
    lines.push(
      `    :is(button, input, select, textarea, .v2-surface-tab):focus-visible { outline: 2px solid var(--v2-host-accent, var(${accentVar})); outline-offset: 1px; }`,
      `    html[data-surface="chat"], html[data-surface="assistant"], html[data-surface="chat"] body, html[data-surface="assistant"] body { overflow-x: hidden; }`,
      `    ${compactSels(['.sidebar'])} { display: none !important; }`,
      ...otherShell.map(([sel, decl]) => `    ${compactSels([sel])} { ${decl} }`),
      ...(oneCol.length ? [`    ${compactSels(oneCol)} { grid-template-columns: 1fr !important; }`] : []),
      ...(c.col2?.length ? [`    ${compactSels(c.col2)} { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 8px; }`] : []),
      ...(c.colAuto?.length ? [`    ${compactSels(c.colAuto)} { grid-column: auto !important; }`] : []),
      `    ${compactSels([':is(section, article, main, .card, .panel, .view)'])} { min-width: 0; }`,
      `    ${compactSels([':is(svg, canvas, pre)'])} { max-width: 100%; }`,
      ...(c.pad || []).map(([sel, decl]) => `    ${compactSels([sel])} { ${decl} }`),
    );
    if (c.nav) {
      lines.push(
        `    .v2-surface-nav { display: none; }`,
        `    ${compactSels(['.v2-surface-nav'])} { display: flex; align-items: center; gap: 6px; padding: 7px 10px; overflow-x: auto; scrollbar-width: none; flex-shrink: 0; background: var(--bg-elev); border-bottom: 1px solid var(--border); position: sticky; top: 0; z-index: 30; }`,
        `    ${compactSels(['.v2-surface-nav::-webkit-scrollbar'])} { display: none; }`,
        `    .v2-surface-tab { appearance: none; border: 1px solid var(--border); background: transparent; color: var(--fg-muted); border-radius: 999px; padding: 4px 10px; font-size: 12px; line-height: 1.35; font-weight: 500; white-space: nowrap; flex-shrink: 0; cursor: pointer; transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease; }`,
        `    .v2-surface-tab:hover { color: var(--fg); border-color: var(--v2-host-accent, var(${accentVar})); }`,
        `    .v2-surface-tab.active { color: var(--v2-host-accent, var(${accentVar})); border-color: var(--v2-host-accent, var(${accentVar})); background: color-mix(in srgb, var(--v2-host-accent, var(${accentVar})) 14%, transparent); font-weight: 600; }`,
      );
    }
  }
  return lines.join('\n');
}

export function renderV2Js(cfg) {
  const opts = JSON.stringify({
    btnMode: cfg.btnMode || 'emoji',
    sidebar: Boolean(cfg.sidebar),
    mainSel: cfg.mainSel || '.main',
    initMq: Boolean(cfg.initMq),
    toggleTheme: Boolean(cfg.toggleTheme),
  });

  const navBlock = cfg.sidebar
    ? `
  const sb = document.querySelector('.sidebar'), hm = document.querySelector(cfg.mainSel) || document.querySelector('.main, .main-area, .main-col, .workspace');
  const sbBtns = sb ? Array.from(sb.querySelectorAll('button[data-view]')) : [];
  if (sb && hm && sbBtns.length > 0 && !hm.querySelector('.v2-surface-nav')) {
    const nav = document.createElement('nav');
    nav.className = 'v2-surface-nav';
    nav.setAttribute('aria-label', '视图切换');
    const pairs = sbBtns.map(src => {
      const clone = src.cloneNode(true);
      clone.querySelectorAll('svg, .nav-badge, .pill, .mono').forEach(el => el.remove());
      const nl = clone.querySelector('.nav-left');
      const label = nl ? Array.from(nl.children).map(el => (el.textContent || '').trim()).filter(Boolean).join(' ') : (clone.textContent || '').replace(/\\s+/g, ' ').trim();
      const tab = document.createElement('button');
      tab.type = 'button'; tab.className = 'v2-surface-tab';
      tab.dataset.surfaceView = src.dataset.view || '';
      tab.textContent = label || src.dataset.view || '视图';
      tab.addEventListener('click', () => { try { src.click(); } catch {} });
      nav.appendChild(tab);
      return [src, tab];
    });
    const syncNav = () => pairs.forEach(([src, tab]) => {
      const act = src.classList.contains('active');
      tab.classList.toggle('active', act);
      if (act) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
    });
    syncNav(); hm.prepend(nav);
    try { new MutationObserver(syncNav).observe(sb, { subtree: true, attributes: true, attributeFilter: ['class'] }); } catch {}
  }`
    : '';

  return `(cfg => {
  const root = document.documentElement, VALID_THEMES = new Set(['light', 'dark']), VALID_SURFACES = new Set(['workspace', 'chat', 'assistant']);
  const HOST_TOKEN_VAR = { bg: '--host-bg', surface: '--host-surface', fg: '--host-fg', muted: '--host-muted', border: '--host-border', primary: '--host-primary' };
  const norm = v => (v === 'light' || v === 'dark' ? v : null);
  if (cfg.initMq && !norm(root.getAttribute('data-theme'))) {
    try { root.setAttribute('data-theme', window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } catch {}
  }
  let hostTheme = norm(root.getAttribute('data-theme'));
  const readHostVar = n => ((root.style.getPropertyValue(n) || (typeof getComputedStyle === 'function' ? getComputedStyle(root).getPropertyValue(n) : '')) || '').trim();
  const effectiveTheme = () => (root.getAttribute('data-theme-override') !== '1' && norm(root.getAttribute('data-host-tone'))) || norm(root.getAttribute('data-theme')) || 'dark';
  function parseCssLuminance(raw) {
    if (typeof raw !== 'string') return null;
    const s = raw.trim().toLowerCase(); let r, g, b;
    const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
    if (hex) {
      const h = hex[1];
      [r, g, b] = h.length === 3 ? [0, 1, 2].map(i => parseInt(h[i] + h[i], 16)) : [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
    } else if (/^rgba?\\(/.test(s)) {
      const m = s.match(/^rgba?\\(\\s*([\\d.]+)[,\\s]+([\\d.]+)[,\\s]+([\\d.]+)/); if (!m) return null;
      [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
    } else {
      const m = s.match(/^hsla?\\(\\s*([\\d.]+)(?:deg)?[,\\s]+([\\d.]+)%[,\\s]+([\\d.]+)%/); if (!m) return null;
      const H = ((Number(m[1]) % 360) + 360) % 360, S = Math.min(100, Math.max(0, Number(m[2]))) / 100, L = Math.min(100, Math.max(0, Number(m[3]))) / 100;
      const c = (1 - Math.abs(2 * L - 1)) * S, x = c * (1 - Math.abs(((H / 60) % 2) - 1)), k = L - c / 2;
      const [r1, g1, b1] = H < 60 ? [c, x, 0] : H < 120 ? [x, c, 0] : H < 180 ? [0, c, x] : H < 240 ? [0, x, c] : H < 300 ? [x, 0, c] : [c, 0, x];
      [r, g, b] = [(r1 + k) * 255, (g1 + k) * 255, (b1 + k) * 255];
    }
    if (![r, g, b].every(Number.isFinite)) return null;
    const lin = v => { const c = Math.min(1, Math.max(0, v / 255)); return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  }
  function syncThemeButton(theme) {
    const btn = document.getElementById('btn-theme'); if (!btn || !VALID_THEMES.has(theme)) return;
    btn.setAttribute('aria-pressed', String(theme === 'dark')); btn.dataset.activeTheme = theme;
    btn.title = theme === 'dark' ? '当前深色主题，点击切换浅色' : '当前浅色主题，点击切换深色';
    if (cfg.btnMode === 'short') btn.textContent = theme === 'light' ? '☾ 深色' : '☀ 浅色';
    else if (cfg.btnMode === 'toggle') btn.textContent = theme === 'light' ? '🌙 切换深色' : '☀️ 切换浅色';
    else if (cfg.btnMode === 'emoji') btn.textContent = (theme === 'light' ? '🌙 ' : '☀️ ') + ((btn.textContent || '').trim().replace(/^(?:☀️|☀|🌙|☾|◐)\\s*/, '') || '外观');
    else btn.textContent = theme === 'dark' ? '☀ 切换浅色' : '☾ 切换深色';
  }
  function syncHostTone() {
    if (root.getAttribute('data-theme-override') === '1') { root.removeAttribute('data-host-tone'); root.style.removeProperty('--host-primary-fg'); return syncThemeButton(effectiveTheme()); }
    const bgLum = parseCssLuminance(readHostVar('--host-bg')) ?? parseCssLuminance(readHostVar('--host-surface'));
    if (bgLum !== null) root.setAttribute('data-host-tone', bgLum > 0.45 ? 'light' : 'dark'); else root.removeAttribute('data-host-tone');
    const priLum = parseCssLuminance(readHostVar('--host-primary'));
    if (priLum !== null) root.style.setProperty('--host-primary-fg', priLum > 0.22 ? '#0b0e14' : '#ffffff'); else root.style.removeProperty('--host-primary-fg');
    syncThemeButton(effectiveTheme());
  }
  function applyHostTheme(raw) {
    const data = raw && typeof raw === 'object' ? (raw.theme || raw.surface || raw.tokens ? raw : (raw.payload && typeof raw.payload === 'object' ? raw.payload : raw)) : null;
    if (!data || typeof data !== 'object') return;
    const nextTheme = norm(data.theme);
    if (nextTheme) { hostTheme = nextTheme; root.removeAttribute('data-theme-override'); root.setAttribute('data-theme', nextTheme); }
    if (typeof data.surface === 'string' && VALID_SURFACES.has(data.surface)) root.setAttribute('data-surface', data.surface);
    if (data.tokens && typeof data.tokens === 'object') {
      for (const [k, v] of Object.entries(data.tokens)) {
        const cssVar = typeof v === 'string' && k ? (HOST_TOKEN_VAR[k] || (k.startsWith('--host-') ? k : null)) : null;
        if (cssVar) { try { root.style.setProperty(cssVar, v); } catch {} }
      }
    }
    syncHostTone();
  }
  syncHostTone();
  document.getElementById('btn-theme')?.addEventListener('click', () => {
    const next = cfg.toggleTheme ? (effectiveTheme() === 'dark' ? 'light' : 'dark') : norm(root.getAttribute('data-theme'));
    if (!next) return;
    if (cfg.toggleTheme) root.setAttribute('data-theme', next);
    const hostLum = parseCssLuminance(readHostVar('--host-bg')) ?? parseCssLuminance(readHostVar('--host-surface'));
    const effHost = hostLum !== null ? (hostLum > 0.45 ? 'light' : 'dark') : hostTheme;
    if (effHost && next !== effHost) root.setAttribute('data-theme-override', '1'); else root.removeAttribute('data-theme-override');
    syncHostTone();
  });
  try { window.addEventListener('host.theme.changed', ev => { try { applyHostTheme(ev && typeof ev === 'object' && 'detail' in ev ? ev.detail : ev); } catch {} }); } catch {}
  try { globalThis.nmasPlugin?.subscribe?.('host.theme.changed', p => { try { applyHostTheme(p); } catch {} })?.catch?.(() => {}); } catch {}${navBlock}
})(${opts});`;
}
