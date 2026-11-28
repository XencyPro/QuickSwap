(() => {
  const HOST_ID = 'quickswap-wheel-host';
  if (document.getElementById(HOST_ID)) return;

  const api = globalThis.browser ?? globalThis.chrome;
  const host = document.createElement('div');
  host.id = HOST_ID;
  const shadow = host.attachShadow({ mode: 'closed' });
  shadow.innerHTML = `
    <style>
      :host{all:initial;display:block;position:fixed;inset:0;z-index:2147483647;pointer-events:none}
      *{box-sizing:border-box}
      .wheel{--wheel-text:#f7f7f7;--wheel-border:rgba(255,255,255,.24);--wheel-glass:radial-gradient(circle at 32% 22%,rgba(73,91,81,calc(var(--glass-opacity,.4) + .24)),rgba(22,32,30,calc(var(--glass-opacity,.4) + .18)) 58%,rgba(13,20,20,calc(var(--glass-opacity,.4) + .12)));pointer-events:auto;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(var(--wheel-size,460px),88vw,88vh);aspect-ratio:1;border-radius:50%;overflow:hidden;background:var(--wheel-glass);border:1px solid var(--wheel-border);box-shadow:0 18px 55px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.22),inset 0 0 52px rgba(255,255,255,.06);backdrop-filter:blur(var(--glass-blur,26px)) saturate(170%);-webkit-backdrop-filter:blur(var(--glass-blur,26px)) saturate(170%);animation:appear .14s ease-out}
      .wheel:before{content:"";position:absolute;inset:7%;border:1px solid rgba(255,255,255,.12);border-radius:50%;pointer-events:none}
      .wheel[data-theme="light"]{--wheel-text:#1d2a2d;--wheel-border:rgba(255,255,255,.72);--wheel-glass:radial-gradient(circle at 32% 20%,rgba(245,251,252,var(--glass-opacity,.4)),rgba(192,214,220,calc(var(--glass-opacity,.4)*.75)) 58%,rgba(148,180,188,calc(var(--glass-opacity,.4)*.6)));box-shadow:0 24px 68px rgba(26,48,54,.25),inset 0 1px 0 rgba(255,255,255,.84),inset 0 0 56px rgba(54,91,101,.12)}
      .wheel[data-theme="light"]:before{border-color:rgba(70,101,110,.2)}
      .ring{position:absolute;inset:0;pointer-events:none}
      .site{position:absolute;left:var(--x);top:var(--y);transform:translate(-50%,-50%);width:var(--icon-size,58px);height:var(--icon-size,58px);border-radius:50%;padding:0;display:grid;place-items:center;border:2px solid transparent;background:rgba(255,255,255,.13);cursor:pointer;pointer-events:auto;transition:transform .12s,border-color .12s,box-shadow .12s,background .12s;overflow:hidden;box-shadow:0 4px 15px rgba(0,0,0,.12)}
      .site:hover{transform:translate(-50%,-50%) scale(1.08)}.site.selected{border-color:#c4ff44;background:rgba(196,255,68,.16);box-shadow:0 0 0 5px rgba(196,255,68,.13),0 0 26px rgba(196,255,68,.28);transform:translate(-50%,-50%) scale(1.12)}
      .wheel[data-theme="light"] .site{background:rgba(235,244,246,.34);box-shadow:0 5px 18px rgba(55,75,78,.17),inset 0 1px 0 rgba(255,255,255,.72)}.wheel[data-theme="light"] .site.selected{border-color:#79a92d;background:rgba(255,255,255,.46);box-shadow:0 0 0 5px rgba(121,169,45,.13),0 0 24px rgba(64,100,40,.25)}
      .favicon{width:100%;height:100%;display:grid;place-items:center;border-radius:50%;overflow:hidden;color:#26353a;background:linear-gradient(145deg,rgba(255,255,255,.96),rgba(232,239,241,.9));border:1px solid rgba(37,57,63,.17);box-shadow:inset 0 1px 2px rgba(255,255,255,.9);font:700 21px/1 ui-sans-serif,system-ui,sans-serif}.favicon img{width:100%;height:100%;padding:8px;object-fit:contain;border-radius:50%}.center{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(280px,72%);text-align:center;pointer-events:none}.name{display:inline-block;max-width:100%;padding:.36em .72em;border:1px solid rgba(255,255,255,.3);border-radius:999px;background:rgba(9,15,17,.88);color:#fff;font:600 clamp(16px,3.8vw,24px)/1.2 ui-sans-serif,system-ui,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-shadow:none;box-shadow:0 5px 20px rgba(0,0,0,.2),inset 0 1px 0 rgba(255,255,255,.16);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}.wheel[data-theme="light"] .name{border-color:rgba(255,255,255,.8);background:rgba(250,253,254,.92);color:#1d2a2d;box-shadow:0 5px 20px rgba(26,48,54,.16),inset 0 1px 0 #fff}.name[hidden]{display:none}
      @keyframes appear{from{opacity:0;transform:translate(-50%,-50%) scale(.96)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}@media(prefers-reduced-motion:reduce){.wheel,.site{animation:none;transition:none}}
    </style>
    <section class="wheel" role="dialog" aria-modal="false" aria-label="Saved website wheel"><div class="ring" role="listbox" aria-label="Saved websites"></div><div class="center"><span class="name" hidden></span></div></section>`;
  document.documentElement.append(host);

  const $ = (selector) => shadow.querySelector(selector);
  let sites = [];
  let selected = 0;
  let lastSpaceAt = 0;
  let pendingSpaceTimer = null;
  let wheelDelta = 0;
  let lastWheelStepAt = 0;
  let typeAhead = '';
  let typeAheadTimer = null;
  let preferences = { doubleSpaceMs: 350, wheelSites: 10, maxSites: 0, theme: 'dark', wheelSize: 460, glassOpacity: 40, glassBlur: 26, iconSize: 58 };

  function cleanup() {
    if (pendingSpaceTimer !== null) clearTimeout(pendingSpaceTimer);
    if (typeAheadTimer !== null) clearTimeout(typeAheadTimer);
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('wheel', onWheel, true);
    window.removeEventListener('pointerdown', onOutsidePointer, true);
    host.remove();
  }
  function safeUrl(value) {
    try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) ? url.href : null; }
    catch { return null; }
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
  function isLocalNetworkUrl(value) {
    try { return isLocalNetworkHost(new URL(value).hostname); } catch { return false; }
  }
  function faviconCandidates(item) {
    const candidates = [];
    if (isLocalNetworkUrl(item.url)) return candidates;
    if (typeof item.icon === 'string' && /^data:image\//i.test(item.icon)) candidates.push(item.icon);
    else if (typeof item.icon === 'string' && /^https?:\/\//i.test(item.icon) && !isLocalNetworkUrl(item.icon)) candidates.push(item.icon);
    try { candidates.push(new URL('/favicon.ico', item.url).href); } catch {}
    return [...new Set(candidates)];
  }
  function launch(item) {
    const url = item && safeUrl(item.url);
    if (url) api.runtime.sendMessage({ type: 'quickswap:launch', url });
    cleanup();
  }
  function cancelPendingSpace() {
    if (pendingSpaceTimer !== null) clearTimeout(pendingSpaceTimer);
    pendingSpaceTimer = null;
    lastSpaceAt = 0;
  }
  function clearTypeAhead() {
    typeAhead = '';
    if (typeAheadTimer !== null) clearTimeout(typeAheadTimer);
    typeAheadTimer = null;
  }
  function selectByTypeAhead(query) {
    const normalized = query.toLowerCase();
    const matches = sites.map((site, index) => ({ site, index, host: domainName(site.url).toLowerCase() }))
      .filter((entry) => entry.host.includes(normalized));
    matches.sort((a, b) => Number(!a.host.startsWith(normalized)) - Number(!b.host.startsWith(normalized)) || a.index - b.index);
    if (!matches.length) return false;
    selected = matches[0].index;
    render();
    return true;
  }
  function handleTypeAhead(event) {
    if (event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return false;
    if (event.key === 'Backspace') {
      if (!typeAhead) return false;
      event.preventDefault(); event.stopPropagation();
      typeAhead = typeAhead.slice(0, -1);
      if (typeAhead) selectByTypeAhead(typeAhead);
      if (typeAheadTimer !== null) clearTimeout(typeAheadTimer);
      typeAheadTimer = setTimeout(clearTypeAhead, 900);
      return true;
    }
    if (event.key.length !== 1 || event.key === ' ') return false;
    event.preventDefault(); event.stopPropagation();
    const next = `${typeAhead}${event.key}`.slice(-64);
    if (!selectByTypeAhead(next)) selectByTypeAhead(event.key);
    typeAhead = next;
    if (!sites.some((site) => domainName(site.url).toLowerCase().includes(typeAhead))) typeAhead = event.key;
    if (typeAheadTimer !== null) clearTimeout(typeAheadTimer);
    typeAheadTimer = setTimeout(clearTypeAhead, 900);
    return true;
  }
  function render() {
    const wheel = $('.wheel');
    wheel.dataset.theme = preferences.theme === 'light' ? 'light' : 'dark';
    wheel.style.setProperty('--wheel-size', `${preferences.wheelSize}px`);
    wheel.style.setProperty('--glass-opacity', String(preferences.glassOpacity / 100));
    wheel.style.setProperty('--glass-blur', `${preferences.glassBlur}px`);
    wheel.style.setProperty('--icon-size', `${preferences.iconSize}px`);
    const ring = $('.ring'); ring.replaceChildren();
    const name = $('.name');
    if (!sites.length) { name.hidden = true; return; }
    const current = sites[selected]; name.hidden = false; name.textContent = domainName(current.url);
    const pageSize = Math.max(4, Math.min(16, Number(preferences.wheelSites) || 10));
    const pageStart = Math.floor(selected / pageSize) * pageSize;
    const page = sites.slice(pageStart, pageStart + pageSize);
    page.forEach((item, pageIndex) => {
      const angle = (-90 + (360 / page.length) * pageIndex) * Math.PI / 180;
      const index = pageStart + pageIndex;
      const button = document.createElement('button');
      button.type = 'button'; button.className = `site${index === selected ? ' selected' : ''}`;
      button.style.setProperty('--x', `${50 + Math.cos(angle) * 36}%`);
      button.style.setProperty('--y', `${50 + Math.sin(angle) * 36}%`);
      const label = domainName(item.url);
      button.setAttribute('role','option'); button.setAttribute('aria-selected',String(index===selected)); button.setAttribute('aria-label',label); button.title=label;
      button.dataset.index = String(index);
      const icon = document.createElement('span'); icon.className='favicon'; icon.textContent=label.trim().charAt(0).toUpperCase()||'↗';
      const candidates = faviconCandidates(item);
      if (candidates.length) {
        const img = document.createElement('img'); img.alt=''; img.referrerPolicy='no-referrer'; let candidate=0;
        const loadNext=()=>{ if(candidate<candidates.length) img.src=candidates[candidate++]; else img.remove(); };
        img.onload=()=>{icon.replaceChildren(img)}; img.onerror=loadNext; loadNext();
      }
      button.append(icon); button.addEventListener('click',()=>{cancelPendingSpace();clearTypeAhead();selected=index;updateSelection()}); button.addEventListener('dblclick',()=>launch(item)); ring.append(button);
    });
  }
  function updateSelection() {
    $('.name').textContent = sites[selected] ? domainName(sites[selected].url) : '';
    shadow.querySelectorAll('.site').forEach((button) => {
      const isSelected = Number(button.dataset.index) === selected;
      button.classList.toggle('selected', isSelected);
      button.setAttribute('aria-selected', String(isSelected));
    });
  }
  function cycle(direction = 1) { if (!sites.length) return; selected=(selected+direction+sites.length)%sites.length; render(); }
  function onKeyDown(event) {
    if (!document.getElementById(HOST_ID)) return;
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); cleanup(); return; }
    if (event.code !== 'Space') {
      if (handleTypeAhead(event)) return;
      const pageSize = Math.max(4, Math.min(16, Number(preferences.wheelSites) || 10));
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') cycle(1);
      else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') cycle(-1);
      else if (event.key === 'Home') { selected = 0; render(); }
      else if (event.key === 'End') { selected = Math.max(0, sites.length - 1); render(); }
      else if (event.key === 'PageDown') { selected = Math.min(Math.max(0, sites.length - 1), selected + pageSize); render(); }
      else if (event.key === 'PageUp') { selected = Math.max(0, selected - pageSize); render(); }
      else return;
      event.preventDefault(); event.stopPropagation();
      cancelPendingSpace();
      clearTypeAhead();
      return;
    }
    if (event.repeat) return;
    event.preventDefault(); event.stopPropagation();
    clearTypeAhead();
    const now=performance.now();
    if (pendingSpaceTimer !== null && now-lastSpaceAt<=preferences.doubleSpaceMs) {
      cancelPendingSpace();
      if (sites.length) launch(sites[selected]);
      return;
    }
    if (pendingSpaceTimer !== null) { clearTimeout(pendingSpaceTimer); pendingSpaceTimer=null; cycle(); }
    lastSpaceAt=now;
    pendingSpaceTimer=setTimeout(()=>{pendingSpaceTimer=null;lastSpaceAt=0;cycle()},preferences.doubleSpaceMs);
  }
  function onWheel(event) {
    if (!document.getElementById(HOST_ID)) return;
    event.preventDefault();
    event.stopPropagation();
    cancelPendingSpace();
    clearTypeAhead();
    if (!event.deltaY) return;

    const direction = Math.sign(event.deltaY);
    if (wheelDelta && Math.sign(wheelDelta) !== direction) wheelDelta = 0;
    const now = performance.now();
    if (lastWheelStepAt && now - lastWheelStepAt < 320) return;

    wheelDelta += event.deltaY;
    if (Math.abs(wheelDelta) < 28) return;
    wheelDelta = 0;
    lastWheelStepAt = now;
    cycle(direction);
  }
  function onOutsidePointer(event) { if(!event.composedPath().includes(host)) cleanup(); }
  window.addEventListener('keydown',onKeyDown,true);
  window.addEventListener('wheel',onWheel,{capture:true,passive:false});
  window.addEventListener('pointerdown',onOutsidePointer,true);
  api.storage.local.get('xencyData').then((result)=>{
    const saved=result.xencyData||{};
    const prefs=saved.preferences&&typeof saved.preferences==='object'?saved.preferences:{};
    preferences={doubleSpaceMs:Math.max(150,Math.min(1000,Number(prefs.doubleSpaceMs)||350)),wheelSites:Math.max(4,Math.min(16,Number(prefs.wheelSites)||10)),maxSites:Number(prefs.maxSites)||0,theme:prefs.theme==='light'?'light':'dark',wheelSize:Math.max(340,Math.min(600,Number(prefs.wheelSize)||460)),glassOpacity:Math.max(20,Math.min(70,Number(prefs.glassOpacity)||40)),glassBlur:Math.max(4,Math.min(32,Number(prefs.glassBlur)||26)),iconSize:Math.max(42,Math.min(72,Number(prefs.iconSize)||58))};
    sites=Array.isArray(saved.shortcuts)?saved.shortcuts.filter((item)=>item&&safeUrl(item.url)).sort((a,b)=>(a.order??0)-(b.order??0)):[];
    render();
  }).catch(render);
})();
