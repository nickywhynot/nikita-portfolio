(() => {
  'use strict';
  const ns = 'http://www.w3.org/2000/svg';
  const idPattern = /^[a-z0-9][a-z0-9-]*$/;
  const imagePattern = /^projects\/[a-z0-9][a-z0-9_.-]*\.(webp|png|jpe?g)$/i;
  const details = Array.isArray(window.PORTFOLIO_PROJECTS) ? window.PORTFOLIO_PROJECTS : [];
  const projects = new Map();

  for (const raw of details) {
    if (!raw || typeof raw.id !== 'string' || !idPattern.test(raw.id) || !raw.title || projects.has(raw.id)) continue;
    let url;
    try {
      url = new URL(raw.url);
      if (url.protocol !== 'https:' || url.username || url.password) continue;
    } catch { continue; }
    const shots = (Array.isArray(raw.shots) ? raw.shots : []).filter(shot =>
      shot && imagePattern.test(shot.src) &&
      Number.isFinite(shot.width) && shot.width > 0 &&
      Number.isFinite(shot.height) && shot.height > 0
    );
    projects.set(raw.id, { ...raw, url, shots });
  }

  window.setupPortfolioWorkspace = function setupPortfolioWorkspace(openProject, dismissProject) {
    const $ = (selector) => document.querySelector(selector);
    const deskChrome = $('.workspace-desktop-chrome');
    const desk = $('.workspace-surface');
    const browserChrome = $('.workspace-browser-chrome');
    const browser = $('.workspace-browser');
    const previous = $('.workspace-previous');
    const files = $('.workspace-files');
    const folder = $('.workspace-files-scroll');
    const search = $('.workspace-search input');
    const count = $('.workspace-count');
    const empty = $('.workspace-empty');
    const zoom = $('.workspace-magnify');
    const preview = $('.workspace-preview');
    const shots = $('.workspace-shots');
    const unavailable = $('.workspace-unavailable');
    const address = $('.workspace-tab small');
    const title = $('.workspace-tab b');
    const outbound = $('.workspace-out');
    const buttons = new Map();
    const plurals = new Intl.PluralRules('ru');
    const word = { one:'проект', few:'проекта', many:'проектов' };
    const normalize = (value) => String(value ?? '').normalize('NFKC').toLocaleLowerCase('ru').replace(/ё/g, 'е');
    let active = null;
    let desktopScroll = 0;

    function vector(id) {
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('aria-hidden', 'true');
      const use = document.createElementNS(ns,'use');
      use.setAttribute('href', id);
      svg.append(use);
      return svg;
    }
    const allFiles = document.createDocumentFragment();
    for (const item of projects.values()) {
      const file = document.createElement('button');
      file.type = 'button';
      file.className = 'workspace-file';
      file.dataset.project = item.id;
      file.dataset.tone = String(buttons.size % 5);
      if (item.summary) file.title = item.summary;
      const name = document.createElement('span');
      name.className = 'workspace-filename';
      name.textContent = item.title;
      file.append(vector('#workspace-file-icon'), name);
      if (item.category) {
        const category = document.createElement('small');
        category.className = 'workspace-filetype';
        category.textContent = item.category;
        file.append(category);
      }
      file.addEventListener('click', () => openProject(item.id));
      allFiles.append(file);
      buttons.set(item.id, file);
    }
    files.append(allFiles);

    function filterFiles() {
      const query = normalize(search.value).trim().split(/\s+/).filter(Boolean);
      let shown = 0;
      for (const [id,file] of buttons) {
        const item = projects.get(id);
        const haystack = normalize([item.title,item.category,item.summary].join(' '));
        const matched = query.every(term => haystack.includes(term));
        file.hidden = !matched;
        if (matched) shown++;
      }
      count.textContent = `${shown} ${word[plurals.select(shown)] ?? 'проекта'}`;
      empty.textContent = projects.size ? 'Ничего не нашлось. Попробуйте другое название или сферу.' : 'Список проектов не загрузился. Обновите страницу.';
      empty.hidden = shown > 0;
    }
    search.addEventListener('input', () => { filterFiles(); folder.scrollTop=0; });
    filterFiles();
    previous.addEventListener('click', dismissProject);

    function setMagnified(on, reset = false) {
      const oldWidth = Math.max(1, shots.clientWidth);
      const oldHeight = Math.max(1, shots.clientHeight);
      const ratioX = (preview.scrollLeft + preview.clientWidth / 2) / oldWidth;
      const ratioY = preview.scrollTop / oldHeight;
      preview.classList.toggle('is-magnified', on);
      const text = on ? 'Показать снимок по ширине' : 'Увеличить снимок проекта';
      zoom.setAttribute('aria-pressed', String(on));
      zoom.setAttribute('aria-label', text);
      zoom.title = text;
      zoom.querySelector('use').setAttribute('href', on ? '#zoom-out' : '#zoom-in');
      preview.scrollLeft = on && !reset ? ratioX * shots.clientWidth - preview.clientWidth / 2 : 0;
      preview.scrollTop = reset ? 0 : ratioY * shots.clientHeight;
    }
    zoom.addEventListener('click', () => setMagnified(!preview.classList.contains('is-magnified')));

    function render(id) {
      const item = projects.get(id);
      const prior = active;
      if (item && !active) desktopScroll = folder.scrollTop;
      desk.hidden = deskChrome.hidden = Boolean(item);
      browser.hidden = browserChrome.hidden = !item;
      active = item?.id ?? null;
      if (!item) {
        folder.scrollTop = desktopScroll;
        const returned = buttons.get(prior);
        return returned && !returned.hidden ? returned : search;
      }

      title.textContent = item.title;
      address.textContent = item.url.hostname + item.url.pathname;
      outbound.href = item.url.href;
      preview.setAttribute('aria-label', `Снимки проекта «${item.title}», доступны для прокрутки`);
      const fragment = document.createDocumentFragment();
      for (const [i, shot] of item.shots.entries()) {
        const frame = document.createElement('figure');
        const image = document.createElement('img');
        image.width = shot.width;
        image.height = shot.height;
        image.alt = shot.alt || `Снимок сайта «${item.title}»`;
        image.decoding = 'async';
        image.loading = i === 0 ? 'eager' : 'lazy';
        image.draggable = false;
        image.addEventListener('error', () => {
          if (!frame.isConnected) return;
          frame.hidden = true;
          if (!shots.querySelector('figure:not([hidden])')) {
            unavailable.hidden = false;
            zoom.disabled = true;
            shots.hidden = true;
          }
        });
        image.src = shot.src + '?v=workspace-1';
        frame.append(image);
        fragment.append(frame);
      }
      shots.replaceChildren(fragment);
      unavailable.hidden = item.shots.length > 0;
      zoom.disabled = shots.hidden = !item.shots.length;
      setMagnified(false, true);
      return previous;
    }

    return { render, has: (id) => projects.has(id), get: (id) => projects.get(id) };
  };
})();
