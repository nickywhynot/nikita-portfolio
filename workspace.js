(() => {
  'use strict';
  const ns = 'http://www.w3.org/2000/svg';
  const idPattern = /^[a-z0-9][a-z0-9-]*$/;
  const liveOrigin = 'https://nickywhynot.github.io';
  const livePath = /^\/[A-Za-z0-9][A-Za-z0-9._-]{0,98}\/$/;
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

  window.setupPortfolioWorkspace = function setupPortfolioWorkspace(openProject, dismissProject, modeChanged) {
    const $ = (selector) => document.querySelector(selector);
    const deskChrome = $('.workspace-desktop-chrome');
    const desk = $('.workspace-surface');
    const browserChrome = $('.workspace-browser-chrome');
    const browser = $('.workspace-browser');
    const previous = $('.workspace-previous');
    const files = $('.workspace-files');
    const folder = $('.workspace-files-scroll');
    const search = $('.workspace-search input');
    const filters = $('.workspace-filters');
    const inquiry = $('.workspace-inquiry');
    const count = $('.workspace-count');
    const empty = $('.workspace-empty');
    const zoom = $('.workspace-magnify');
    const preview = $('.workspace-preview');
    const shots = $('.workspace-shots');
    const unavailable = $('.workspace-unavailable');
    const live = $('.workspace-live');
    const loading = $('.workspace-loading');
    const demoButton = $('.workspace-mode-demo');
    const shotButton = $('.workspace-mode-shot');
    const modeHelp = $('.workspace-mode-help');
    const address = $('.workspace-tab small');
    const title = $('.workspace-tab b');
    const outbound = $('.workspace-out');
    const buttons = new Map();
    const plurals = new Intl.PluralRules('ru');
    const word = { one:'проект', few:'проекта', many:'проектов' };
    const normalize = (value) => String(value ?? '').normalize('NFKC').toLocaleLowerCase('ru').replace(/ё/g, 'е');
    let selectedCategory = '';
    let active = null;
    let desktopScroll = 0;
    let mode = '';
    let readySnapshot = null;
    let frame = null;
    let wait = 0;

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

    const categoryOrder = ['Отели', 'Путешествия', 'Бани и спа', 'Рестораны', 'Медицина', 'Красота', 'Мероприятия', 'Дом и мебель', 'Авто', 'Образование', 'Спорт', 'Сервисы'];
    const totals = new Map();
    for (const { category } of projects.values()) {
      if (category) totals.set(category, (totals.get(category) ?? 0) + 1);
    }
    const filterButtons = new Map();
    function addFilter(category, label, total) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'workspace-filter';
      button.setAttribute('aria-pressed', String(!category));
      const badge = document.createElement('small');
      badge.textContent = total;
      badge.setAttribute('aria-hidden', 'true');
      button.append(label, badge);
      button.addEventListener('click', () => {
        if (selectedCategory === category) return;
        filterButtons.get(selectedCategory).setAttribute('aria-pressed', 'false');
        selectedCategory = category;
        button.setAttribute('aria-pressed', 'true');
        filterFiles();
        folder.scrollTop = 0;
      });
      filterButtons.set(category, button);
      filters.append(button);
    }
    addFilter('', 'Все', projects.size);
    for (const category of new Set([...categoryOrder, ...totals.keys()])) {
      if (totals.has(category)) addFilter(category, category, totals.get(category));
    }

    function filterFiles() {
      const query = normalize(search.value).trim().split(/\s+/).filter(Boolean);
      let shown = 0;
      for (const [id,file] of buttons) {
        const item = projects.get(id);
        const haystack = normalize([item.title,item.category,item.summary].join(' '));
        const matched = (!selectedCategory || selectedCategory === item.category) && query.every(term => haystack.includes(term));
        file.hidden = !matched;
        if (matched) shown++;
      }
      count.textContent = `${shown} ${word[plurals.select(shown)] ?? 'проекта'}`;
      empty.textContent = projects.size ? 'Ничего не нашлось. Измените запрос или выберите «Все».' : 'Список проектов не загрузился. Обновите страницу.';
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

    function canPlay(item) {
      // Only a published repository root in the verified catalog can be framed.
      return item && item.live !== false &&
        item.url.origin === liveOrigin &&
        livePath.test(item.url.pathname) &&
        !item.url.search && !item.url.hash &&
        !/^\/nikita-portfolio\/$/i.test(item.url.pathname);
    }

    function detachLive() {
      clearTimeout(wait);
      if (frame) frame.remove();
      frame = null;
      loading.hidden = true;
    }

    function mountLive(item) {
      detachLive();
      loading.hidden = false;
      const element = document.createElement('iframe');
      element.title = `Интерактивное демо проекта «${item.title}»`;
      // These demos share an origin with the portfolio: never grant same-origin
      // along with scripts. No forms, popups, downloads, or parent navigation.
      element.setAttribute('sandbox', 'allow-scripts');
      element.setAttribute('allow', "camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'; clipboard-read 'none'; clipboard-write 'none'; fullscreen 'none'");
      element.referrerPolicy = 'no-referrer';
      element.addEventListener('load', () => {
        if (frame !== element) return;
        clearTimeout(wait);
        loading.hidden = true;
      }, { once: true });
      // A load event is not proof that a cross-origin document accepted framing.
      // Keep the screenshot and the external link available in both cases.
      element.src = item.url.href;
      frame = element;
      live.append(frame);
      wait = setTimeout(() => { loading.hidden = true; }, 5400);
    }

    function buildSnapshot(item) {
      if (readySnapshot === item.id) return;
      readySnapshot = item.id;
      const fragment = document.createDocumentFragment();
      for (const [i, shot] of item.shots.entries()) {
        const figure = document.createElement('figure');
        const image = document.createElement('img');
        image.width = shot.width;
        image.height = shot.height;
        image.alt = shot.alt || `Снимок сайта «${item.title}»`;
        image.decoding = 'async';
        image.loading = i === 0 ? 'eager' : 'lazy';
        image.draggable = false;
        image.addEventListener('error', () => {
          if (!figure.isConnected) return;
          figure.hidden = true;
          if (!shots.querySelector('figure:not([hidden])')) {
            unavailable.hidden = false;
            zoom.disabled = true;
            shots.hidden = true;
          }
        });
        image.src = shot.src + '?v=workspace-1';
        figure.append(image);
        fragment.append(figure);
      }
      shots.replaceChildren(fragment);
      unavailable.hidden = item.shots.length > 0;
      zoom.disabled = shots.hidden = !item.shots.length;
      setMagnified(false, true);
    }

    function selectMode(next, item = projects.get(active)) {
      if (!item) return;
      const playable = canPlay(item);
      const target = next === 'live' && playable ? 'live' : 'snapshot';
      if (mode === target && (target !== 'live' || frame)) return;
      mode = target;
      const showingDemo = mode === 'live';
      live.hidden = !showingDemo;
      preview.hidden = zoom.hidden = showingDemo;
      demoButton.disabled = !playable;
      demoButton.setAttribute('aria-pressed', String(showingDemo));
      shotButton.setAttribute('aria-pressed', String(!showingDemo));
      modeHelp.textContent = !playable
        ? (typeof item.liveReason === 'string' ? item.liveReason : 'Демо доступно в новой вкладке')
        : (showingDemo ? 'Если не открылось, выберите «Снимок»' : 'Листайте снимок внутри экрана');
      if (showingDemo) mountLive(item);
      else {
        detachLive();
        buildSnapshot(item);
      }
      modeChanged?.(mode);
    }
    demoButton.addEventListener('click', () => selectMode('live'));
    shotButton.addEventListener('click', () => selectMode('snapshot'));

    function render(id) {
      const item = projects.get(id);
      const prior = active;
      if (item && !active) desktopScroll = folder.scrollTop;
      desk.hidden = deskChrome.hidden = Boolean(item);
      browser.hidden = browserChrome.hidden = !item;
      active = item?.id ?? null;
      detachLive();
      mode = '';
      readySnapshot = null;
      shots.replaceChildren();
      if (!item) {
        folder.scrollTop = desktopScroll;
        const returned = buttons.get(prior);
        return returned && !returned.hidden ? returned : search;
      }

      title.textContent = item.title;
      address.textContent = item.url.hostname + item.url.pathname;
      outbound.href = item.url.href;
      const contact = new URL('https://t.me/nickywhynot');
      contact.searchParams.set('text', `Привет, Ник! Понравился проект «${item.title}» в портфолио. Хочу обсудить похожий сайт.`);
      inquiry.href = contact.href;
      inquiry.setAttribute('aria-label', `Обсудить сайт по примеру «${item.title}» в Telegram`);
      preview.setAttribute('aria-label', `Снимки проекта «${item.title}», доступны для прокрутки`);
      selectMode('live', item);
      return previous;
    }

    return { render, detachLive, has: (id) => projects.has(id), get: (id) => projects.get(id) };
  };
})();
