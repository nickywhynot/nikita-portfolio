(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const root = document.documentElement;
  const motion = $('.motion');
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

  function setMotion(paused) {
    root.classList.toggle('paused', paused);
    root.classList.toggle('opted-in', !paused && prefersStill.matches);
    label(motion, paused ? 'Включить анимации' : 'Приостановить анимации');
  }
  setMotion(prefersStill.matches);
  motion.addEventListener('click', () => setMotion(!root.classList.contains('paused')));
  prefersStill.addEventListener('change', (event) => setMotion(event.matches));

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
    const lightLabel = isNight ? 'Утренний свет' : 'Вечерний свет';
    $('.light .label').textContent = lightLabel;
    light.setAttribute('aria-label', lightLabel);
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
    label(scale, zoomed ? 'Показать всю комнату' : 'Рассмотреть комнату');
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
  const launcher = $('.screen-launch');
  const monitorBack = $('.monitor-return');
  const rig = $('.monitor-rig');
  const bezel = $('.monitor-bezel');
  const monitorScreen = $('.monitor-screen');
  const monitorImage = $('.monitor-screen img');
  const magnify = $('.monitor-magnify');
  const collectionJump = $('.monitor-jump');
  const collectionLabel = $('.monitor-jump span');
  const historyKey = 'portfolioEidosMonitor';
  const skipCamera = () => prefersStill.matches || root.classList.contains('paused') || !room.animate;
  let shots = [];
  let wantsMonitor = false;
  let awaitingBack = false;
  let transition = 0;
  let openedAt = null;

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

  function cameraStart() {
    const picture = room.getBoundingClientRect();
    const target = bezel.getBoundingClientRect();
    // Exact visual bounds, ignoring the minimum touch area required for small screens.
    const source = {
      x: picture.left + picture.width * .2226,
      y: picture.top + picture.height * .336,
      width: picture.width * .1665,
      height: picture.height * .1837,
    };
    if (!target.width || !target.height || !source.width || !source.height) return;
    const sx = target.width / source.width;
    const sy = target.height / source.height;
    const cameraX = target.left - picture.left - (source.x - picture.left) * sx;
    const cameraY = target.top - picture.top - (source.y - picture.top) * sy;
    const stageX = source.x - target.left;
    const stageY = source.y - target.top;
    const time = { duration: 780, fill: 'both' };
    const travel = { ...time, easing: 'cubic-bezier(.27,.75,.19,1)' };
    shots = [
      room.animate([
        { transformOrigin: '0 0', transform: 'translate(0px,0px) scale(1,1)' },
        { transformOrigin: '0 0', transform: `translate(${cameraX}px,${cameraY}px) scale(${sx},${sy})` },
      ], travel),
      rig.animate([
        { transform: `translate(${stageX}px,${stageY}px) scale(${1/sx},${1/sy})` },
        { transform: 'translate(0px,0px) scale(1,1)' },
      ], travel),
      rig.animate([
        { opacity: 0 }, { opacity: 0, offset: .19 }, { opacity: 1, offset: .82 }, { opacity: 1 },
      ], time),
      $('.monitor-shade').animate([
        { opacity: 0 }, { opacity: 0, offset: .09 }, { opacity: 1, offset: .86 }, { opacity: 1 },
      ], time),
      $('.monitor-top').animate([
        { opacity: 0 }, { opacity: 0, offset: .47 }, { opacity: 1, offset: .82 }, { opacity: 1 },
      ], time),
    ];
  }

  function cancelCamera() {
    for (const shot of shots) shot.cancel();
    shots = [];
  }

  function showMonitor(instant = false) {
    if (wantsMonitor) return;
    wantsMonitor = true;
    ++transition;
    if (monitor.open) {
      for (const shot of shots) if (shot.playbackRate < 0) shot.reverse();
      return;
    }
    root.classList.add('monitor-open');
    monitor.showModal();
    openedAt = [window.innerWidth, window.innerHeight];
    setImageZoom(false, true);
    if (monitorImage.complete && !monitorImage.naturalWidth) imageFailed();
    if (!instant && !skipCamera()) cameraStart();
    monitorBack.focus({ preventScroll: true });
  }

  function finishMonitor() {
    monitor.close();
    cancelCamera();
    root.classList.remove('monitor-open');
    awaitingBack = false;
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

  function dismissMonitor() {
    if (!wantsMonitor || awaitingBack) return;
    if (history.state?.[historyKey]) {
      awaitingBack = true;
      history.back();
    } else {
      hideMonitor();
    }
  }

  launcher.addEventListener('click', () => {
    if (!monitor.open) {
      try { history.pushState({ ...history.state, [historyKey]: true }, ''); } catch { /* Local previews may deny history writes. */ }
      showMonitor();
    }
  });
  monitorBack.addEventListener('click', dismissMonitor);
  monitor.addEventListener('cancel', (event) => {
    event.preventDefault();
    dismissMonitor();
  });
  window.addEventListener('popstate', () => {
    awaitingBack = false;
    if (history.state?.[historyKey]) showMonitor();
    else hideMonitor();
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
  if (history.state?.[historyKey]) showMonitor(true);
})();
