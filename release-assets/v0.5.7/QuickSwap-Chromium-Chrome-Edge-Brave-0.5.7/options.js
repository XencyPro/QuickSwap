const api = globalThis.browser ?? globalThis.chrome;
const $ = (selector) => document.querySelector(selector);
const uid = () => crypto.randomUUID();
const DEFAULT_PREFERENCES = {
  doubleSpaceMs: 350,
  wheelSites: 10,
  maxSites: 0,
  theme: 'dark',
  openMode: 'new-tab',
  wheelSize: 460,
  glassOpacity: 40,
  glassBlur: 26,
  iconSize: 58
};
let data;
let bookmarkItems = [];
const selectedBookmarkIds = new Set();
let shortcutTarget = { name: 'Chromium browser', url: 'chrome://extensions/shortcuts', kind: 'chromium' };

async function detectShortcutTarget() {
  const agent = navigator.userAgent || '';
  if (/\bFirefox\//i.test(agent)) return { name: 'Firefox', url: 'about:addons', kind: 'firefox' };
  if (/\bEdg\//i.test(agent)) return { name: 'Microsoft Edge', url: 'edge://extensions/shortcuts', kind: 'chromium' };
  if (/\bVivaldi\//i.test(agent)) return { name: 'Vivaldi', url: 'vivaldi://extensions/shortcuts', kind: 'chromium' };
  if (/\bOPR\//i.test(agent)) return { name: 'Opera', url: 'opera://extensions/shortcuts', kind: 'chromium' };
  if (navigator.brave) {
    if (typeof navigator.brave.isBrave !== 'function') return { name: 'Brave', url: 'brave://extensions/shortcuts', kind: 'chromium' };
    try { if (await navigator.brave.isBrave()) return { name: 'Brave', url: 'brave://extensions/shortcuts', kind: 'chromium' }; }
    catch { /* Fall through to Chromium detection when the Brave signal is unavailable. */ }
  }
  if (/\bChrome\//i.test(agent) && !/\bEdg\//i.test(agent)) return { name: 'Google Chrome', url: 'chrome://extensions/shortcuts', kind: 'chromium' };
  if (/\bSafari\//i.test(agent) && !/\bChrome\//i.test(agent)) return { name: 'Safari', url: '', kind: 'safari' };
  return { name: 'Chromium-based browser', url: 'chrome://extensions/shortcuts', kind: 'chromium' };
}

function safeHttpUrl(value) {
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

function clamp(value, minimum, maximum, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number !== 0 ? Math.max(minimum, Math.min(maximum, number)) : fallback;
}

function normalize(input = {}) {
  const shortcuts = Array.isArray(input.shortcuts) ? input.shortcuts
    .filter((site) => site && typeof site.id === 'string' && safeHttpUrl(site.url))
    .map((site, index) => {
      const { groupId, ...savedSite } = site;
      const url = safeHttpUrl(site.url);
      return { ...savedSite, url, name: domainName(url), order: Number.isFinite(site.order) ? site.order : index };
    }) : [];
  const incoming = input.preferences && typeof input.preferences === 'object' ? input.preferences : {};
  const preferences = {
    doubleSpaceMs: clamp(incoming.doubleSpaceMs, 150, 1000, DEFAULT_PREFERENCES.doubleSpaceMs),
    wheelSites: [4, 6, 8, 10, 12, 16].includes(Number(incoming.wheelSites)) ? Number(incoming.wheelSites) : DEFAULT_PREFERENCES.wheelSites,
    maxSites: [0, 25, 50, 100].includes(Number(incoming.maxSites)) ? Number(incoming.maxSites) : DEFAULT_PREFERENCES.maxSites,
    theme: incoming.theme === 'light' ? 'light' : 'dark',
    openMode: ['new-tab', 'current-tab', 'background-tab'].includes(incoming.openMode) ? incoming.openMode : DEFAULT_PREFERENCES.openMode,
    wheelSize: clamp(incoming.wheelSize, 340, 600, DEFAULT_PREFERENCES.wheelSize),
    glassOpacity: clamp(incoming.glassOpacity, 20, 70, DEFAULT_PREFERENCES.glassOpacity),
    glassBlur: clamp(incoming.glassBlur, 4, 32, DEFAULT_PREFERENCES.glassBlur),
    iconSize: clamp(incoming.iconSize, 42, 72, DEFAULT_PREFERENCES.iconSize)
  };
  return { shortcuts, preferences };
}

async function save() { await api.storage.local.set({ xencyData: data }); }

async function init() {
  shortcutTarget = await detectShortcutTarget();
  $('#registeredBrowserLabel').textContent = `Registered in ${shortcutTarget.name}`;
  $('#shortcutBrowserHint').textContent = shortcutTarget.kind === 'safari'
    ? 'Safari manages extension shortcuts in Safari Settings.'
    : shortcutTarget.kind === 'firefox'
      ? 'The button opens Firefox’s extension shortcut settings.'
      : `The button shows the ${shortcutTarget.name} shortcut-settings address to copy into the address bar.`;
  if (!api.permissions?.request) {
    $('#loadBookmarks').disabled = true;
    $('#bookmarkHelp').textContent = `${shortcutTarget.name} cannot request bookmark access from this extension. Export bookmarks as an HTML file, then use “Import bookmarks HTML” to choose sites.`;
  } else if (!api.bookmarks?.getTree) {
    $('#bookmarkHelp').textContent = 'Click “Load browser bookmarks” to request access. If this browser does not expose its bookmarks API, export bookmarks as HTML and import only the sites you choose.';
  }
  const stored = await api.storage.local.get('xencyData');
  const oldData = stored.xencyData || {};
  const needsMigration = Object.hasOwn(oldData, 'groups') || (Array.isArray(oldData.shortcuts) && oldData.shortcuts.some((site) => site && typeof site === 'object' && Object.hasOwn(site, 'groupId')));
  data = normalize(oldData);
  render();
  if (needsMigration) await save();
  await refreshShortcutStatus();
}

function render() {
  const p = data.preferences;
  $('#doubleSpaceMs').value = String(p.doubleSpaceMs);
  $('#doubleSpaceValue').value = `${p.doubleSpaceMs} ms`;
  $('#wheelSites').value = String(p.wheelSites);
  $('#maxSites').value = String(p.maxSites);
  $('#theme').value = p.theme;
  $('#openMode').value = p.openMode;
  $('#wheelSize').value = String(p.wheelSize);
  $('#glassOpacity').value = String(p.glassOpacity);
  $('#glassBlur').value = String(p.glassBlur);
  $('#iconSize').value = String(p.iconSize);
  updateRangeLabels();
  $('#savedCount').textContent = String(data.shortcuts.length);

  const list = $('#shortcuts');
  list.replaceChildren();
  const ordered = [...data.shortcuts].sort((a, b) => a.order - b.order);
  $('#count').textContent = `(${ordered.length})`;
  ordered.forEach((site, index) => {
    const row = document.createElement('div');
    row.className = 'shortcut-row';
    const order = document.createElement('span');
    order.className = 'order';
    order.textContent = String(index + 1).padStart(2, '0');
    const copy = document.createElement('span');
    copy.className = 'copy';
    const icon = document.createElement('span');
    icon.className = 'saved-site-icon';
    const domain = domainName(site.url);
    icon.textContent = domain.trim().charAt(0).toUpperCase() || '↗';
    const candidates = faviconCandidates(site);
    if (candidates.length) {
      const img = document.createElement('img');
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      let candidate = 0;
      const loadNext = () => { if (candidate < candidates.length) img.src = candidates[candidate++]; else img.remove(); };
      img.onload = () => icon.replaceChildren(img);
      img.onerror = loadNext;
      loadNext();
    }
    const strong = document.createElement('strong');
    strong.textContent = domain;
    copy.append(strong);
    const up = iconButton('up', 'Move up', () => reorder(site.id, -1), index === 0);
    const down = iconButton('down', 'Move down', () => reorder(site.id, 1), index === ordered.length - 1);
    const refresh = button('Refresh icon', 'Try the website’s current /favicon.ico', () => refreshFavicon(site));
    const edit = button('Edit', 'Edit website', () => editSite(site));
    const remove = button('Delete', 'Delete website', () => deleteSite(site));
    remove.classList.add('danger');
    const actions = document.createElement('span');
    actions.className = 'row-actions';
    actions.append(up, down, refresh, edit, remove);
    row.append(order, icon, copy, actions);
    list.append(row);
  });
}

function updateRangeLabels() {
  $('#doubleSpaceValue').value = `${$('#doubleSpaceMs').value} ms`;
  $('#wheelSizeValue').value = `${$('#wheelSize').value} px`;
  $('#glassOpacityValue').value = `${$('#glassOpacity').value}%`;
  $('#glassBlurValue').value = `${$('#glassBlur').value} px`;
  $('#iconSizeValue').value = `${$('#iconSize').value} px`;
}

function button(text, title, action, disabled = false) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'small';
  element.textContent = text;
  element.title = title;
  element.disabled = disabled;
  element.onclick = action;
  return element;
}

function iconButton(direction, title, action, disabled = false) {
  const element = button('', title, action, disabled);
  element.classList.add('icon-button');
  element.setAttribute('aria-label', title);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', direction === 'up' ? 'M12 19V5m-6 6 6-6 6 6' : 'M12 5v14m6-6-6 6-6-6');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '2');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.append(path);
  element.append(svg);
  return element;
}

async function refreshShortcutStatus() {
  try {
    const commands = await api.commands.getAll();
    const command = commands.find((item) => item.name === 'open-launcher-space');
    const shortcut = command?.shortcut || '';
    $('#currentShortcut').textContent = shortcut || 'Not assigned';
    $('#shortcutBadge').textContent = shortcut ? 'Active' : 'Needs setup';
    $('#shortcutBadge').classList.toggle('is-active', Boolean(shortcut));
    $('#shortcutStatus').textContent = shortcut
      ? `${shortcutTarget.name} has registered this shortcut. If it stops working, a browser or system shortcut may take priority.`
      : shortcutTarget.kind === 'safari'
        ? 'No shortcut is registered. Use Safari Settings > Extensions to choose an available shortcut, then return and verify it here.'
        : `No shortcut is registered in ${shortcutTarget.name}. Set a free combination on its shortcut page, then return and verify it here.`;
  } catch {
    $('#currentShortcut').textContent = 'Unavailable';
    $('#shortcutBadge').textContent = 'Check browser';
    $('#shortcutStatus').textContent = `Could not read ${shortcutTarget.name}'s shortcut assignment. Open its shortcut settings to check it.`;
  }
}

async function openShortcutSettings() {
  $('#shortcutFallback').hidden = true;
  $('#shortcutAddressRow').hidden = false;
  if (shortcutTarget.kind === 'safari') {
    $('#shortcutFallbackText').textContent = 'Safari extensions cannot open this settings page automatically. In Safari 26 or newer, open Safari > Settings > Extensions > QuickSwap, then change its keyboard shortcut. Earlier Safari versions may not offer editable extension shortcuts.';
    $('#shortcutAddressRow').hidden = true;
    $('#shortcutFallback').hidden = false;
    $('#shortcutBrowserHint').textContent = 'Follow the Safari settings steps shown below.';
    return;
  }
  if (shortcutTarget.kind === 'firefox' && typeof api.commands?.openShortcutSettings === 'function') {
    try {
      await api.commands.openShortcutSettings();
      $('#shortcutBrowserHint').textContent = 'Opened Firefox’s Manage Extension Shortcuts page.';
      return;
    } catch { /* Use the browser's Add-ons page as a fallback. */ }
  }
  $('#shortcutUrl').value = shortcutTarget.url;
  $('#shortcutFallbackText').textContent = `${shortcutTarget.name} does not allow extensions to open its internal settings page directly. Copy this address, paste it into the same browser's address bar, and press Enter:`;
  $('#shortcutFallback').hidden = false;
  $('#shortcutBrowserHint').textContent = `Copy the ${shortcutTarget.name} address shown below into its address bar.`;
}

$('#manageShortcuts').addEventListener('click', openShortcutSettings);
$('#manageShortcutsTop').addEventListener('click', openShortcutSettings);
$('#copyShortcutUrl').addEventListener('click', async () => {
  const field = $('#shortcutUrl');
  try {
    await navigator.clipboard.writeText(field.value);
    $('#copyShortcutUrl').textContent = 'Copied';
  } catch {
    field.focus();
    field.select();
    $('#copyShortcutUrl').textContent = 'Select and copy';
  }
  setTimeout(() => { $('#copyShortcutUrl').textContent = 'Copy address'; }, 1800);
});

$('#checkShortcut').addEventListener('click', refreshShortcutStatus);
window.addEventListener('focus', refreshShortcutStatus);

for (const selector of ['#doubleSpaceMs', '#wheelSize', '#glassOpacity', '#glassBlur', '#iconSize']) {
  $(selector).addEventListener('input', updateRangeLabels);
}

$('#saveSettings').addEventListener('click', async () => {
  data.preferences = {
    ...data.preferences,
    doubleSpaceMs: Number($('#doubleSpaceMs').value),
    wheelSites: Number($('#wheelSites').value),
    maxSites: Number($('#maxSites').value),
    theme: $('#theme').value,
    openMode: $('#openMode').value,
    wheelSize: Number($('#wheelSize').value),
    glassOpacity: Number($('#glassOpacity').value),
    glassBlur: Number($('#glassBlur').value),
    iconSize: Number($('#iconSize').value)
  };
  await save();
  render();
  $('#settingsStatus').textContent = 'Settings saved.';
  setTimeout(() => { $('#settingsStatus').textContent = ''; }, 2200);
});

$('#resetSettings').addEventListener('click', async () => {
  if (!confirm('Reset wheel settings to their defaults? Your saved websites will stay.')) return;
  data.preferences = { ...DEFAULT_PREFERENCES };
  await save();
  render();
  $('#settingsStatus').textContent = 'Settings reset to default. Saved websites kept.';
  setTimeout(() => { $('#settingsStatus').textContent = ''; }, 2600);
});

$('#exportBackup').addEventListener('click', () => {
  const backup = {
    format: 'QuickSwapBackup',
    formatVersion: 1,
    createdAt: new Date().toISOString(),
    data: { shortcuts: data.shortcuts, preferences: data.preferences }
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = `QuickSwap-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  $('#backupStatus').textContent = `Backup downloaded (${data.shortcuts.length} websites).`;
});

$('#chooseBackup').addEventListener('click', () => $('#backupFile').click());
$('#backupFile').addEventListener('change', async (event) => {
  const [file] = event.target.files || [];
  if (!file) return;
  $('#backupStatus').textContent = 'Reading backup…';
  try {
    const backup = JSON.parse(await file.text());
    if (backup?.format !== 'QuickSwapBackup' || backup.formatVersion !== 1 || !backup.data || !Array.isArray(backup.data.shortcuts)) {
      throw new Error('This file is not a supported QuickSwap backup.');
    }
    const restored = normalize(backup.data);
    if (!confirm(`Replace your current saved websites and wheel settings with ${restored.shortcuts.length} website(s) from this backup?`)) {
      $('#backupStatus').textContent = 'Restore cancelled.';
      return;
    }
    data = restored;
    await save();
    render();
    $('#backupStatus').textContent = `Restored ${data.shortcuts.length} website(s) and settings.`;
  } catch (error) {
    $('#backupStatus').textContent = error instanceof SyntaxError ? 'Could not read this JSON backup file.' : error.message;
  } finally { event.target.value = ''; }
});

function flattenBookmarks(nodes, folders = []) {
  const results = [];
  for (const node of nodes || []) {
    if (node.url) {
      const url = safeHttpUrl(node.url);
      if (url) results.push({ id: String(node.id), title: node.title || domainName(url), url, folder: folders.join(' / ') });
      continue;
    }
    if (Array.isArray(node.children)) {
      const nextFolders = node.title ? [...folders, node.title] : folders;
      results.push(...flattenBookmarks(node.children, nextFolders));
    }
  }
  return results;
}

function visibleBookmarks() {
  const query = $('#bookmarkSearch').value.trim().toLowerCase();
  return bookmarkItems.filter((bookmark) => `${domainName(bookmark.url)} ${bookmark.title} ${bookmark.folder}`.toLowerCase().includes(query));
}

function renderBookmarks() {
  const visible = visibleBookmarks();
  const shown = visible.slice(0, 500);
  const list = $('#bookmarkList');
  list.replaceChildren();
  if (!shown.length) {
    const empty = document.createElement('p');
    empty.className = 'bookmark-empty';
    empty.textContent = bookmarkItems.length ? 'No bookmarks match this filter.' : 'No web bookmarks were found.';
    list.append(empty);
  }
  for (const bookmark of shown) {
    const label = document.createElement('label');
    label.className = 'bookmark-item';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = selectedBookmarkIds.has(bookmark.id);
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) selectedBookmarkIds.add(bookmark.id);
      else selectedBookmarkIds.delete(bookmark.id);
      updateBookmarkCount(visible.length);
    });
    const text = document.createElement('span');
    text.className = 'bookmark-copy';
    const domain = document.createElement('strong');
    domain.textContent = domainName(bookmark.url);
    const details = document.createElement('small');
    details.textContent = [bookmark.folder, bookmark.title].filter(Boolean).join(' · ');
    text.append(domain, details);
    label.append(checkbox, text);
    list.append(label);
  }
  $('#toggleVisibleBookmarks').textContent = shown.length && shown.every((bookmark) => selectedBookmarkIds.has(bookmark.id)) ? 'Clear shown' : 'Select shown';
  updateBookmarkCount(visible.length);
}

function updateBookmarkCount(visibleCount = visibleBookmarks().length) {
  const shownCount = Math.min(visibleCount, 500);
  const capText = visibleCount > shownCount ? ` · showing ${shownCount}` : '';
  $('#bookmarkCount').textContent = `${selectedBookmarkIds.size} selected · ${visibleCount} match${visibleCount === 1 ? '' : 'es'}${capText}`;
  $('#importSelectedBookmarks').disabled = selectedBookmarkIds.size === 0;
}

$('#loadBookmarks').addEventListener('click', async () => {
  $('#bookmarkStatus').textContent = 'Waiting for bookmark permission…';
  try {
    const granted = await api.permissions.request({ permissions: ['bookmarks'] });
    if (!granted) {
      $('#bookmarkStatus').textContent = 'Bookmark access was not granted. Nothing was imported.';
      return;
    }
    if (!api.bookmarks?.getTree) throw new Error('This browser did not expose its bookmarks API after permission was granted.');
    const tree = await api.bookmarks.getTree();
    bookmarkItems = flattenBookmarks(tree);
    selectedBookmarkIds.clear();
    $('#bookmarkPicker').hidden = false;
    $('#bookmarkSearch').value = '';
    renderBookmarks();
    $('#bookmarkStatus').textContent = `Loaded ${bookmarkItems.length} web bookmark(s). Select only what you want to import.`;
  } catch (error) {
    $('#bookmarkStatus').textContent = `${error?.message || 'Could not read browser bookmarks.'} Use “Import bookmarks HTML” as a fallback.`;
  }
});

$('#importBookmarksFile').addEventListener('click', () => $('#bookmarkHtmlFile').click());
$('#bookmarkHtmlFile').addEventListener('change', async (event) => {
  const [file] = event.target.files || [];
  if (!file) return;
  $('#bookmarkStatus').textContent = 'Reading exported bookmarks…';
  try {
    const documentCopy = new DOMParser().parseFromString(await file.text(), 'text/html');
    bookmarkItems = [...documentCopy.querySelectorAll('a[href]')]
      .map((anchor, index) => {
        const url = safeHttpUrl(anchor.getAttribute('href'));
        return url ? { id: `html-${index}`, title: anchor.textContent.trim() || domainName(url), url, folder: '' } : null;
      })
      .filter(Boolean);
    selectedBookmarkIds.clear();
    $('#bookmarkPicker').hidden = false;
    $('#bookmarkSearch').value = '';
    renderBookmarks();
    $('#bookmarkStatus').textContent = `Read ${bookmarkItems.length} web bookmark(s). Select only the sites you want.`;
  } catch {
    $('#bookmarkStatus').textContent = 'Could not read that bookmarks HTML file.';
  } finally {
    event.target.value = '';
  }
});

$('#bookmarkSearch').addEventListener('input', renderBookmarks);
$('#toggleVisibleBookmarks').addEventListener('click', () => {
  const shown = visibleBookmarks().slice(0, 500);
  const allSelected = shown.length && shown.every((bookmark) => selectedBookmarkIds.has(bookmark.id));
  for (const bookmark of shown) {
    if (allSelected) selectedBookmarkIds.delete(bookmark.id);
    else selectedBookmarkIds.add(bookmark.id);
  }
  renderBookmarks();
});

$('#importSelectedBookmarks').addEventListener('click', async () => {
  const chosen = bookmarkItems.filter((bookmark) => selectedBookmarkIds.has(bookmark.id));
  if (!chosen.length) return;
  const existingUrls = new Set(data.shortcuts.map((site) => safeHttpUrl(site.url)));
  let imported = 0;
  let duplicates = 0;
  let overLimit = 0;
  for (const bookmark of chosen) {
    if (existingUrls.has(bookmark.url)) { duplicates += 1; continue; }
    const limit = data.preferences.maxSites;
    if (limit > 0 && data.shortcuts.length >= limit) { overLimit += 1; continue; }
    data.shortcuts.push({
      id: uid(), name: domainName(bookmark.url), url: bookmark.url, icon: '',
      order: data.shortcuts.reduce((max, site) => Math.max(max, Number(site.order) || 0), -1) + 1
    });
    existingUrls.add(bookmark.url);
    imported += 1;
  }
  await save();
  render();
  selectedBookmarkIds.clear();
  renderBookmarks();
  const notes = [`Imported ${imported}`];
  if (duplicates) notes.push(`skipped ${duplicates} duplicate(s)`);
  if (overLimit) notes.push(`${overLimit} skipped because the saved-site limit was reached`);
  $('#bookmarkImportStatus').textContent = `${notes.join('; ')}.`;
});

$('#shortcutForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const rawUrl = $('#url').value.trim();
  const icon = $('#icon').value.trim();
  let url;
  try { url = new URL(rawUrl); if (!['http:', 'https:'].includes(url.protocol)) throw new Error(); }
  catch { $('#status').textContent = 'Enter a valid http or https URL.'; return; }
  const id = $('#shortcutId').value;
  const existing = data.shortcuts.find((site) => site.id === id);
  const limit = data.preferences.maxSites;
  if (!existing && limit > 0 && data.shortcuts.length >= limit) {
    $('#status').textContent = `Saved-site limit reached (${limit}). Delete one or increase the limit in Wheel settings.`;
    return;
  }
  const item = {
    id: id || uid(), name: domainName(url.href), url: url.href, icon: icon || '',
    order: existing?.order ?? (Math.max(-1, ...data.shortcuts.map((site) => site.order)) + 1)
  };
  if (existing) Object.assign(existing, item); else data.shortcuts.push(item);
  await save();
  resetForm();
  render();
  $('#status').textContent = 'Saved locally.';
  setTimeout(() => { $('#status').textContent = ''; }, 2200);
});

function editSite(site) {
  $('#shortcutId').value = site.id;
  $('#url').value = site.url;
  $('#icon').value = site.icon || '';
  $('#save').textContent = 'Save changes';
  $('#cancel').hidden = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetForm() {
  $('#shortcutForm').reset();
  $('#shortcutId').value = '';
  $('#save').textContent = 'Add website';
  $('#cancel').hidden = true;
}
$('#cancel').onclick = resetForm;

async function deleteSite(site) {
  if (!confirm(`Delete “${domainName(site.url)}”?`)) return;
  data.shortcuts = data.shortcuts.filter((item) => item.id !== site.id);
  await save();
  render();
}

async function refreshFavicon(site) {
  try {
    const iconUrl = new URL('/favicon.ico', site.url);
    iconUrl.searchParams.set('quickswap-refresh', String(Date.now()));
    site.icon = iconUrl.href;
    await save();
    render();
    $('#status').textContent = `Trying a fresh favicon for ${domainName(site.url)}.`;
    setTimeout(() => { $('#status').textContent = ''; }, 2600);
  } catch {
    $('#status').textContent = 'Could not create a favicon URL for this site.';
  }
}

async function reorder(id, delta) {
  const rows = [...data.shortcuts].sort((a, b) => a.order - b.order);
  const index = rows.findIndex((site) => site.id === id);
  const target = index + delta;
  if (target < 0 || target >= rows.length) return;
  [rows[index].order, rows[target].order] = [rows[target].order, rows[index].order];
  await save();
  render();
}

api.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.xencyData) {
    data = normalize(changes.xencyData.newValue || {});
    render();
  }
});

init();
