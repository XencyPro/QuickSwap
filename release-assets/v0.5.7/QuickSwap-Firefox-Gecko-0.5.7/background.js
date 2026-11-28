const api = globalThis.browser ?? globalThis.chrome;
const PAGE_MENU = 'quickswap-save-page';
const LINK_MENU = 'quickswap-save-link';

function registerMenus() {
  const menus = api.contextMenus ?? api.menus;
  if (!menus) return;
  Promise.resolve(menus.removeAll()).then(() => {
    menus.create({ id: PAGE_MENU, title: 'Save this page to QuickSwap', contexts: ['page'] });
    menus.create({ id: LINK_MENU, title: 'Save link to QuickSwap', contexts: ['link'] });
  }).catch(() => {});
}
api.runtime.onInstalled.addListener(registerMenus);
api.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') api.runtime.openOptionsPage();
});

async function openWheelOnActiveTab() {
  const [tab] = await api.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.id) return;
  try { await api.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] }); }
  catch { /* Browser-internal pages and extension stores do not allow injection. */ }
}

api.commands.onCommand.addListener(async (command) => {
  if (command === 'open-launcher-space') await openWheelOnActiveTab();
});

function safeHttpUrl(value) {
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) ? url.href : null; }
  catch { return null; }
}

function cleanData(raw = {}) {
  const preferences = raw.preferences && typeof raw.preferences === 'object' ? raw.preferences : {};
  const shortcuts = Array.isArray(raw.shortcuts) ? raw.shortcuts
    .filter((item) => item && safeHttpUrl(item.url))
    .map((item, index) => {
      const { groupId, ...site } = item;
      const url = safeHttpUrl(item.url);
      return { ...site, name: hostName(url), url, icon: typeof item.icon === 'string' ? item.icon : '', order: Number.isFinite(item.order) ? item.order : index };
    }) : [];
  return { shortcuts, preferences };
}

function hostName(url) { return new URL(url).hostname.replace(/^www\./i, ''); }

async function launchSavedSite(url) {
  const stored = await api.storage.local.get('xencyData');
  const mode = stored.xencyData?.preferences?.openMode || 'new-tab';
  if (mode === 'current-tab') {
    const [tab] = await api.tabs.query({ active: true, lastFocusedWindow: true });
    if (tab?.id) { await api.tabs.update(tab.id, { url }); return; }
  }
  await api.tabs.create({ url, active: mode !== 'background-tab' });
}

async function addSite(urlValue, title, icon = '') {
  const url = safeHttpUrl(urlValue);
  if (!url) return { ok: false, reason: 'unsupported' };
  const stored = await api.storage.local.get('xencyData');
  const data = cleanData(stored.xencyData || {});
  const duplicate = data.shortcuts.find((item) => safeHttpUrl(item.url) === url);
  if (duplicate) {
    const siteIcon = typeof icon === 'string' ? icon : '';
    const refreshed = Boolean(siteIcon && duplicate.icon !== siteIcon);
    if (refreshed) duplicate.icon = siteIcon;
    if (refreshed) await api.storage.local.set({ xencyData: data });
    return { ok: false, reason: 'duplicate', refreshed };
  }
  const maxSites = Number(data.preferences.maxSites) || 0;
  if (maxSites > 0 && data.shortcuts.length >= maxSites) return { ok: false, reason: 'limit' };
  const name = hostName(url);
  const order = data.shortcuts.reduce((max, item) => Math.max(max, Number(item.order) || 0), -1) + 1;
  data.shortcuts.push({ id: crypto.randomUUID(), name: name.slice(0, 48), url, icon: typeof icon === 'string' ? icon : '', order });
  await api.storage.local.set({ xencyData: data });
  return { ok: true };
}

api.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.xencyData) return;
  const data = changes.xencyData.newValue || {};
  const maxSites = Number(data.preferences?.maxSites) || 0;
  const count = Array.isArray(data.shortcuts) ? data.shortcuts.length : 0;
  const full = maxSites > 0 && count >= maxSites;
  api.action?.setBadgeText?.({ text: full ? 'MAX' : '' });
  if (full) api.action?.setBadgeBackgroundColor?.({ color: '#c94b53' });
});

api.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'quickswap:launch') {
    const url = safeHttpUrl(message.url);
    if (url) launchSavedSite(url);
    return;
  }
  if (message?.type === 'quickswap:save-current') {
    api.tabs.query({ active: true, lastFocusedWindow: true }).then(([tab]) =>
      addSite(tab?.url, tab?.title, tab?.favIconUrl).then(sendResponse)
    ).catch(() => sendResponse({ ok: false, reason: 'unsupported' }));
    return true;
  }
});

const menus = api.contextMenus ?? api.menus;
menus?.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === PAGE_MENU) {
    await addSite(info.pageUrl || tab?.url, tab?.title, tab?.favIconUrl);
  } else if (info.menuItemId === LINK_MENU) {
    await addSite(info.linkUrl, info.linkText, '');
  }
});

api.runtime.onInstalled.addListener(async () => {
  const stored = await api.storage.local.get('xencyData');
  const raw = stored.xencyData || {};
  const cleaned = cleanData(raw);
  await api.storage.local.set({ xencyData: cleaned });
});
