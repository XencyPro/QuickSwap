const api = globalThis.browser ?? globalThis.chrome;
const $ = (selector) => document.querySelector(selector);
let sites = [];

function safeUrl(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}

function domainName(value) {
  try { return new URL(value).hostname.replace(/^www\./i, ''); }
  catch { return value || ''; }
}

function isLocalNetworkHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  const localSuffixes = ['.localhost', '.local', '.localdomain', '.lan', '.home', '.home.arpa', '.internal', '.intranet', '.test'];
  if (host === 'localhost' || localSuffixes.some((suffix) => host.endsWith(suffix))) return true;
  if (host === '::1' || host.startsWith('fc') || host.startsWith('fd') || /^fe[89ab]/.test(host)) return true;
  if (!host.includes('.') && !host.includes(':')) return true;
  const parts = host.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  return parts[0] === 10 || parts[0] === 127 || parts[0] === 0 ||
    (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
    (parts[0] === 192 && parts[1] === 168) ||
    (parts[0] === 169 && parts[1] === 254) ||
    (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) ||
    (parts[0] === 198 && (parts[1] === 18 || parts[1] === 19));
}

function faviconCandidates(site) {
  const candidates = [];
  try { if (isLocalNetworkHost(new URL(site.url).hostname)) return candidates; } catch { return candidates; }
  if (typeof site.icon === 'string' && /^data:image\//i.test(site.icon)) candidates.push(site.icon);
  else if (typeof site.icon === 'string' && /^https?:\/\//i.test(site.icon)) {
    try { if (!isLocalNetworkHost(new URL(site.icon).hostname)) candidates.push(site.icon); } catch { /* Ignore invalid icons. */ }
  }
  try { candidates.push(new URL('/favicon.ico', site.url).href); } catch {}
  return [...new Set(candidates)];
}

async function loadSites() {
  const stored = await api.storage.local.get('xencyData');
  const raw = stored.xencyData && typeof stored.xencyData === 'object' ? stored.xencyData : {};
  const preferences = raw.preferences && typeof raw.preferences === 'object' ? raw.preferences : {};
  sites = Array.isArray(raw.shortcuts)
    ? raw.shortcuts.filter((site) => site && safeUrl(site.url))
      .map((site) => { const { groupId, ...savedSite } = site; return { ...savedSite, name: domainName(site.url) }; })
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    : [];
  render();
  const legacyGroups = Object.hasOwn(raw, 'groups') || (Array.isArray(raw.shortcuts) && raw.shortcuts.some((site) => site && typeof site === 'object' && Object.hasOwn(site, 'groupId')));
  if (legacyGroups) await api.storage.local.set({ xencyData: { shortcuts: sites, preferences } });
}

function render() {
  const list = $('#siteList');
  const query = $('#search').value.trim().toLowerCase();
  const filtered = sites.filter((site) => domainName(site.url).toLowerCase().includes(query));
  $('#count').textContent = String(sites.length);
  list.replaceChildren();

  if (!filtered.length) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = sites.length ? 'No sites match your search.' : 'No saved websites yet. Save this page or right-click a link.';
    list.append(empty);
    return;
  }

  for (const site of filtered) {
    const row = document.createElement('div');
    row.className = 'site-row';
    const open = document.createElement('button');
    open.className = 'site-open';
    open.type = 'button';
    open.title = `Open ${domainName(site.url)}`;
    const icon = document.createElement('span');
    icon.className = 'favicon';
    const domain = domainName(site.url);
    icon.textContent = domain.trim().charAt(0).toUpperCase() || '↗';
    const candidates = faviconCandidates(site);
    if (candidates.length) {
      const img = document.createElement('img');
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      let candidate = 0;
      const loadNext = () => { if (candidate < candidates.length) img.src = candidates[candidate++]; else img.remove(); };
      img.onload = () => { icon.replaceChildren(img); };
      img.onerror = loadNext;
      loadNext();
    }
    const copy = document.createElement('span');
    copy.className = 'site-copy';
    const name = document.createElement('strong');
    name.textContent = domain;
    copy.append(name);
    const mark = document.createElement('span');
    mark.className = 'open-mark';
    mark.textContent = '↗';
    open.append(icon, copy, mark);
    open.addEventListener('click', () => {
      api.runtime.sendMessage({ type: 'quickswap:launch', url: site.url });
      window.close();
    });
    const remove = document.createElement('button');
    remove.className = 'remove';
    remove.type = 'button';
    remove.textContent = '×';
    remove.title = `Remove ${domainName(site.url)}`;
    remove.setAttribute('aria-label', `Remove ${domainName(site.url)}`);
    remove.addEventListener('click', () => deleteSite(site.id));
    row.append(open, remove);
    list.append(row);
  }
}

async function deleteSite(id) {
  const stored = await api.storage.local.get('xencyData');
  const raw = stored.xencyData || {};
  const shortcuts = Array.isArray(raw.shortcuts)
    ? raw.shortcuts.filter((site) => site.id !== id).map((site) => { const { groupId, ...savedSite } = site; return savedSite; })
    : [];
  const preferences = raw.preferences && typeof raw.preferences === 'object' ? raw.preferences : {};
  await api.storage.local.set({ xencyData: { shortcuts, preferences } });
  sites = shortcuts;
  render();
  $('#status').textContent = 'Website removed.';
}

$('#search').addEventListener('input', render);
$('#settings').addEventListener('click', () => api.runtime.openOptionsPage());
$('#saveCurrent').addEventListener('click', async () => {
  $('#status').textContent = 'Saving current page…';
  try {
    const result = await api.runtime.sendMessage({ type: 'quickswap:save-current' });
    const messages = {
      duplicate: 'This website is already saved.',
      limit: 'Saved-site limit reached. Change it in Settings.',
      unsupported: 'This browser page cannot be saved.'
    };
    $('#status').textContent = result?.ok ? 'Current page saved.' : (result?.reason === 'duplicate' && result.refreshed ? 'Already saved; favicon refreshed.' : (messages[result?.reason] || 'Could not save this page.'));
    await loadSites();
  } catch { $('#status').textContent = 'Could not save this page.'; }
});

api.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.xencyData) loadSites();
});

loadSites();
