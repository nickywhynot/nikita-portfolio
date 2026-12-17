(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const root = document.documentElement;
  const scale = $('.scale');
  const light = $('.light');
  const sheet = $('.project-sheet');
  const monitor = $('#monitor-view');
  const screen = $('.viewport');
  const room = $('.room');
  const prefersStill = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canPan = window.matchMedia('(max-aspect-ratio: 6/5) and (min-height: 530px)');
  const label = (button, text) => {
    button.setAttribute('aria-label', text);
    button.title = text;
  };

  // The room copy is local. The selected language is shareable in the URL.
  const languagePanel = $('.language-switch');
  const languageOptions = [...languagePanel.querySelectorAll('[data-language]')];
  const translationAttributes = { 'data-en-aria': 'aria-label', 'data-en-title': 'title',
    'data-en-alt': 'alt', 'data-en-content': 'content' };
  const translatable = '[data-en],[data-en-aria],[data-en-title],[data-en-alt],[data-en-content],[data-localized-control]';
  const translationRoots = [document, ...[...document.querySelectorAll('template')].map(template => template.content)];
  const translations = translationRoots.flatMap(container => [...container.querySelectorAll(translatable)]).map(element => ({
    element,
    text: element.hasAttribute('data-en') ? [element.textContent, element.getAttribute('data-en')] : null,
    attrs: Object.entries(translationAttributes).filter(([attr]) => element.hasAttribute(attr))
      .map(([source, attr]) => [attr, element.getAttribute(attr), element.getAttribute(source)]),
  }));
  function readLanguage() {
    return new URL(location.href).searchParams.get('lang') === 'en' ? 'en' : 'ru';
  }
  const motionText = {
    ru: { evening: 'Вечерний свет', morning: 'Утренний свет', zoom: 'Рассмотреть комнату', wide: 'Показать всю комнату' },
    en: { evening: 'Evening light', morning: 'Morning light', zoom: 'Zoom into the room', wide: 'Show the full room' },
  };
  let language = readLanguage();
  function syncMotionLabels() {
    const words = motionText[language];
    const lightLabel = root.classList.contains('evening') ? words.morning : words.evening;
    $('.light .label').textContent = lightLabel;
    light.setAttribute('aria-label', lightLabel);
    label(scale, root.classList.contains('enlarged') ? words.wide : words.zoom);
  }
  function applyLanguage(next, updateAddress = false) {
    language = next;
    root.lang = next;
    const en = Number(next === 'en');
    for (const { element, text, attrs } of translations) {
      if (text) element.textContent = text[en];
      for (const [attribute, ru, english] of attrs) element.setAttribute(attribute, en ? english : ru);
      if (element.hasAttribute('data-localized-control')) element.lang = next;
    }
    for (const button of languageOptions) button.setAttribute('aria-pressed', String(button.dataset.language === next));
    syncMotionLabels();
    if (updateAddress) {
      const url = new URL(location.href);
      if (en) url.searchParams.set('lang', 'en');
      else url.searchParams.delete('lang');
      try { history.replaceState(history.state, '', url.href); } catch { /* Local previews. */ }
    }
  }
  for (const button of languageOptions) button.addEventListener('click', () => applyLanguage(button.dataset.language, true));
  window.addEventListener('popstate', () => {
    const next = readLanguage();
    if (next !== language) applyLanguage(next);
  });
  applyLanguage(language);
  languagePanel.hidden = false;

  // Warm floating specks in the window light, in artwork coordinates.
  const dust = $('.dust');
  for (let i = 0; i < 17; i++) {
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    const x = 26 + (i * 193) % 432;
    const y = 52 + x * 0.39 + (i * 91) % 126;
    dot.setAttribute('cx', x);
    dot.setAttribute('cy', y);
    dot.setAttribute('r', 1 + (i % 5) * 0.4);
    dot.style.setProperty('--period', (6 + i % 4) + 's');
    dot.style.setProperty('--delay', (-i * 1.37) + 's');
    dust.append(dot);
  }

  light.addEventListener('click', () => {
    const isNight = root.classList.toggle('evening');
    light.setAttribute('aria-pressed', String(isNight));
    syncMotionLabels();
    $('meta[name="theme-color"]').content = isNight ? '#191127' : '#201a2a';
  });

  function showDetail(button) {
    const source = document.getElementById(button.dataset.sheet);
    if (!source || sheet.open) return;
    $('.detail').replaceChildren(source.content.cloneNode(true));
    sheet.showModal();
    sheet.scrollTop = 0;
    $('.exit').focus({ preventScroll: true });
  }
  document.querySelectorAll('[data-sheet]').forEach((button) => {
    button.addEventListener('click', () => showDetail(button));
  });
  $('.exit').addEventListener('click', () => sheet.close());
  sheet.addEventListener('click', (event) => {
    if (event.target === sheet) sheet.close();
  });

  const centerRoom = () => { screen.scrollLeft = (room.offsetWidth - screen.clientWidth) / 2; };
  function setZoom(zoomed) {
    const wasZoomed = root.classList.contains('enlarged');
    root.classList.toggle('enlarged', zoomed);
    syncMotionLabels();
    if (zoomed) centerRoom();
    else if (wasZoomed) screen.scrollLeft = 0;
  }
  scale.addEventListener('click', () => setZoom(!root.classList.contains('enlarged')));
  canPan.addEventListener('change', () => setZoom(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !sheet.open && !monitor.open && root.classList.contains('enlarged')) {
      setZoom(false);
      scale.focus({ preventScroll: true });
    }
  });


  // Keep the landing artwork and the close-up on a shared camera path.
  // This is a local screenshot, never an embedded remote store.
  const eidosLauncher = $('.eidos-launch');
  const workspaceLauncher = $('.workspace-launch');
  const eidosScreen = $('.eidos-screen');
  const workspaceScreen = $('.workspace-view');
  const monitorTitle = $('#monitor-title');
  const monitorNote = $('.monitor-note-main');
  const monitorInstruction = $('.monitor-note-tail');
  const monitorBack = $('.monitor-close');
  const rig = $('.monitor-rig');
  const bezel = $('.monitor-bezel');
  const monitorScreen = $('.monitor-screen');
  const monitorImage = $('.monitor-screen img');
  const magnify = $('.monitor-magnify');
  const collectionJump = $('.monitor-jump');
  const collectionLabel = $('.monitor-jump span');
  const historyKey = 'portfolioMonitorRoute';
  const legacyKey = 'portfolioEidosMonitor';
  const parentEntryKey = 'portfolioParentEntry';
  const entryLengthKey = 'portfolioEntryLength';
  const eidosRoute = { mode: 'eidos' };
  const deskRoute = { mode: 'workspace' };
  const skipCamera = () => prefersStill.matches || !room.animate;
  let shots = [];
  let wantsMonitor = false;
  let awaitingBack = null;
  let transition = 0;
  let openedAt = null;
  let activeRoute = null;
  let previousFocus = null;
  const workspace = window.setupPortfolioWorkspace(
    (id) => navigateMonitor({ mode: 'workspace', project: id }),
    () => dismissMonitor(),
    (mode) => {
      monitorNote.textContent = mode === 'live' ? 'Демо сайта' : 'Снимок сайта';
      monitorInstruction.textContent = mode === 'live' ? 'Оригинал доступен в новой вкладке' : 'Листайте внутри монитора';
    }
  );

  function collectionOffset() {
    const sourceY = Number(monitorImage.dataset.collectionY);
    const ratio = monitorImage.clientHeight / monitorImage.naturalHeight;
    const max = monitorScreen.scrollHeight - monitorScreen.clientHeight;
    if (!sourceY || !Number.isFinite(ratio)) return 0;
    return Math.max(0, Math.min(max, Math.round(sourceY * ratio) - 6));
  }

  function refreshCollectionJump() {
    if (!monitor.open || monitorImage.hidden) return;
    const stop = collectionOffset();
    const reached = stop > 0 && monitorScreen.scrollTop >= stop - 2;
    const direction = reached ? 'up' : 'down';
    collectionJump.disabled = stop <= 0;
    if (collectionJump.dataset.direction === direction) return;
    collectionJump.dataset.direction = direction;
    collectionLabel.textContent = reached ? 'В начало' : 'К коллекции';
  }

  function setImageZoom(on, reset = false) {
    const centerX = (monitorScreen.scrollLeft + monitorScreen.clientWidth / 2) / Math.max(1, monitorImage.clientWidth);
    const readingY = monitorScreen.scrollTop / Math.max(1, monitorImage.clientHeight);
    monitorScreen.classList.toggle('is-magnified', on);
    magnify.setAttribute('aria-pressed', String(on));
    magnify.querySelector('use').setAttribute('href', on ? '#zoom-out' : '#zoom-in');
    label(magnify, on ? 'Показать снимок целиком по ширине' : 'Увеличить снимок сайта');
    monitorScreen.scrollLeft = on && !reset ? centerX * monitorImage.clientWidth - monitorScreen.clientWidth / 2 : 0;
    monitorScreen.scrollTop = reset ? 0 : readingY * monitorImage.clientHeight;
    refreshCollectionJump();
  }
  magnify.addEventListener('click', () => setImageZoom(!monitorScreen.classList.contains('is-magnified')));
  monitorScreen.addEventListener('scroll', refreshCollectionJump, { passive: true });
  collectionJump.addEventListener('click', () => {
    const top = collectionJump.dataset.direction === 'up' ? 0 : collectionOffset();
    monitorScreen.scrollTo({ left: 0, top, behavior: skipCamera() ? 'auto' : 'smooth' });
  });

  function imageFailed() {
    monitorImage.hidden = true;
    magnify.disabled = true;
    collectionJump.disabled = true;
    $('.monitor-image-error').hidden = false;
  }
  monitorImage.addEventListener('load', refreshCollectionJump);
  monitorImage.addEventListener('error', imageFailed);

  function cameraStart(anchor) {
    const picture = room.getBoundingClientRect();
    const target = bezel.getBoundingClientRect();
    // Exact visual bounds, ignoring the minimum touch area required for small screens.
    const style = getComputedStyle(anchor);
    const relative = (name) => parseFloat(style.getPropertyValue(name)) / 100;
    const source = {
      x: picture.left + picture.width * relative('--monitor-x'),
      y: picture.top + picture.height * relative('--monitor-y'),
      width: picture.width * relative('--monitor-w'),
      height: picture.height * relative('--monitor-h'),
    };
    if (!target.width || !target.height || !source.width || !source.height) return;
    const sx = target.width / source.width;
    const sy = target.height / source.height;
    const cameraX = target.left - picture.left - (source.x - picture.left) * sx;
    const cameraY = target.top - picture.top - (source.y - picture.top) * sy;
    const stageX = source.x - target.left;
    const stageY = source.y - target.top;
    const time = { duration: 780, fill: 'both' };
    const ease = 'cubic-bezier(.27,.75,.19,1)';
    let travel = { ...time, easing: ease };
    const rest = 'translate(0px,0px) scale(1,1)';
    let roomPath = [
      { transformOrigin: '0 0', transform: rest },
      { transformOrigin: '0 0', transform: `translate(${cameraX}px,${cameraY}px) scale(${sx},${sy})` },
    ];
    let rigPath = [
      { transform: `translate(${stageX}px,${stageY}px) scale(${1/sx},${1/sy})` },
      { transform: rest },
    ];
    if (getComputedStyle(monitor).getPropertyValue('--handheld-pane').trim() && Math.abs(Math.log(sx/sy)) > .19) {
      // Zoom the photographed room uniformly, then let only the bezel grow
      // into the handheld aspect ratio. The room must never stretch in flight.
      const k = Math.min(sx, sy);
      const handoff = {
        x: target.left + (target.width - source.width * k) / 2,
        y: target.top + (target.height - source.height * k) / 2,
      };
      const moveX = handoff.x - picture.left - (source.x - picture.left) * k;
      const moveY = handoff.y - picture.top - (source.y - picture.top) * k;
      const roomMove = `translate(${moveX}px,${moveY}px) scale(${k},${k})`;
      travel = time;
      roomPath = [
        { ...roomPath[0], easing: ease },
        { transformOrigin: '0 0', transform: roomMove, offset: .62 },
        { transformOrigin: '0 0', transform: roomMove },
      ];
      rigPath = [
        { ...rigPath[0], easing: ease },
        {
          transform: `translate(${handoff.x - target.left}px,${handoff.y - target.top}px) scale(${k/sx},${k/sy})`,
          offset: .62, easing: 'cubic-bezier(.19,.62,.32,1)',
        },
        { transform: rest },
      ];
    }
    shots = [
      room.animate(roomPath, travel),
      rig.animate(rigPath, travel),
      rig.animate([
        { opacity: 0 }, { opacity: 0, offset: .19 }, { opacity: 1, offset: .82 }, { opacity: 1 },
      ], time),
      $('.monitor-shade').animate([
        { opacity: 0 }, { opacity: 0, offset: .09 }, { opacity: 1, offset: .86 }, { opacity: 1 },
      ], time),
    ];
  }

  function cancelCamera() {
    for (const shot of shots) shot.cancel();
    shots = [];
  }

  function sameRoute(a, b) {
    return a?.mode === b?.mode && a?.project === b?.project;
  }

  function historyRoute() {
    const route = history.state?.[historyKey];
    if (route?.mode === 'workspace') return workspace.has(route.project) ? route : deskRoute;
    if (route?.mode === 'eidos' || history.state?.[legacyKey]) return eidosRoute;
    return null;
  }

  function showMonitor(next, instant = false) {
    if (wantsMonitor && sameRoute(activeRoute, next)) return;
    const prior = activeRoute;
    const opening = !monitor.open;
    wantsMonitor = true;
    activeRoute = next;
    ++transition;
    if (!opening && prior?.mode !== next.mode) cancelCamera();
    else if (!opening) for (const shot of shots) if (shot.playbackRate < 0) shot.reverse();

    const left = next.mode === 'workspace';
    const project = workspace.get(next.project);
    eidosScreen.hidden = left;
    workspaceScreen.hidden = !left;
    monitorTitle.textContent = project ? `Проект: ${project.title}` : left ? 'Рабочий стол с проектами' : 'Витрина Эйдос на рабочем мониторе';
    monitorNote.textContent = left && !project ? 'Рабочий стол' : 'Снимок сайта';
    monitorInstruction.textContent = left && !project ? 'Откройте любой файл' : 'Листайте внутри монитора';

    if (opening) {
      root.classList.add('monitor-open');
      monitor.showModal();
      openedAt = [window.innerWidth, window.innerHeight];
    }
    const toolFocus = left ? workspace.render(next.project) : null;
    if (!left && (opening || prior?.mode !== next.mode)) {
      setImageZoom(false, true);
      if (monitorImage.complete && !monitorImage.naturalWidth) imageFailed();
    }
    if (opening && !instant && !skipCamera()) cameraStart(left ? workspaceLauncher : eidosLauncher);
    (opening ? monitorBack : toolFocus || monitorBack).focus({ preventScroll: true });
  }

  function finishMonitor() {
    const launcher = previousFocus ?? (activeRoute?.mode === 'workspace' ? workspaceLauncher : eidosLauncher);
    monitor.close();
    workspace.detachLive();
    cancelCamera();
    activeRoute = null;
    root.classList.remove('monitor-open');
    launcher.focus({ preventScroll: true });
  }

  function hideMonitor() {
    if (!monitor.open || !wantsMonitor) return;
    wantsMonitor = false;
    const turn = ++transition;
    if (!shots.length || skipCamera()) { finishMonitor(); return; }
    for (const shot of shots) if (shot.playbackRate >= 0) shot.reverse();
    Promise.all(shots.map(shot => shot.finished.catch(() => null))).then(() => {
      if (!wantsMonitor && turn === transition && monitor.open) finishMonitor();
    });
  }

  function navigateMonitor(next, opener = null) {
    if (awaitingBack || (sameRoute(activeRoute, next) && wantsMonitor)) return;
    if (opener) previousFocus = opener;
    try {
      const current = window.navigation?.currentEntry;
      const state = { ...history.state, [historyKey]: next, [parentEntryKey]: current?.key ?? null };
      history.pushState(state, '');
      history.replaceState({ ...state, [entryLengthKey]: history.length }, '');
    } catch { /* Local previews can deny history writes. */ }
    showMonitor(next);
  }

  function applyRoute(next) {
    if (next) showMonitor(next);
    else hideMonitor();
  }

  function normalizeRoute(next) {
    const state = { ...history.state };
    delete state[parentEntryKey];
    delete state[entryLengthKey];
    delete state[legacyKey];
    if (next) state[historyKey] = next;
    else delete state[historyKey];
    try { history.replaceState(state, ''); } catch { /* Local preview. */ }
    applyRoute(next);
  }

  function dismissMonitor(closeAll = false) {
    if (!wantsMonitor || awaitingBack) return;
    const outgoing = activeRoute;
    const parent = outgoing?.project && !closeAll ? deskRoute : null;
    const state = history.state;
    const owned = sameRoute(historyRoute(), outgoing);
    const nav = window.navigation;
    const prior = nav?.entries().find(entry =>
      entry.key === state?.[parentEntryKey] &&
      entry.url === location.href &&
      entry.index < nav.currentEntry.index
    );
    const request = { parent };
    awaitingBack = request;
    if (outgoing?.project) workspace.detachLive();
    // Update the visible screen immediately, independently of any child or
    // top-level history traversal. Esc and both buttons use this same path.
    applyRoute(parent);

    const fallback = () => {
      if (awaitingBack !== request) return;
      awaitingBack = null;
      normalizeRoute(parent);
    };
    if (owned && prior) {
      // Traverse to the exact top-level entry, skipping any pages visited
      // inside the demo iframe's own session history.
      try {
        const traversal = nav.traverseTo(prior.key);
        traversal.committed.catch(() => null);
        traversal.finished.then(fallback, fallback);
      } catch { fallback(); }
    } else if (owned && state?.[entryLengthKey] === history.length) {
      history.back();
      setTimeout(fallback, 315);
    } else {
      fallback();
    }
  }

  eidosLauncher.addEventListener('click', () => navigateMonitor(eidosRoute, eidosLauncher));
  document.querySelectorAll('[data-open-workspace]').forEach((opener) =>
    opener.addEventListener('click', () => navigateMonitor(deskRoute, opener))
  );
  monitorBack.addEventListener('click', () => dismissMonitor(true));
  monitor.addEventListener('cancel', (event) => {
    event.preventDefault();
    dismissMonitor();
  });
  window.addEventListener('popstate', () => {
    const request = awaitingBack;
    awaitingBack = null;
    const next = historyRoute();
    if (request && !sameRoute(next, request.parent)) normalizeRoute(request.parent);
    else applyRoute(next);
  });
  function resetCameraWhenNeeded() {
    if (!monitor.open) return;
    cancelCamera();
    if (!wantsMonitor) finishMonitor();
  }
  prefersStill.addEventListener('change', (event) => {
    if (event.matches) resetCameraWhenNeeded();
  });
  window.addEventListener('resize', () => {
    if (!monitor.open || !openedAt) return;
    refreshCollectionJump();
    if (Math.abs(window.innerWidth - openedAt[0]) > 25 || Math.abs(window.innerHeight - openedAt[1]) > 45) {
      resetCameraWhenNeeded();
    }
  });
  const resumed = historyRoute();
  if (resumed) showMonitor(resumed, true);
})();
