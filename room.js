(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const root = document.documentElement;
  const motion = $('.motion');
  const scale = $('.scale');
  const light = $('.light');
  const kitten = $('.kitten');
  const sheet = $('dialog');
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
    $('.light .label').textContent = isNight ? 'Утренний свет' : 'Вечерний свет';
    $('meta[name="theme-color"]').content = isNight ? '#191127' : '#201a2a';
  });

  let meowTimeout;
  let purr = 0;
  const phrases = ['Мур!', 'Мяу!', 'Мр-р-р…'];
  kitten.addEventListener('click', () => {
    $('.purr').textContent = phrases[purr++ % phrases.length];
    kitten.classList.add('says');
    clearTimeout(meowTimeout);
    meowTimeout = setTimeout(() => kitten.classList.remove('says'), 1650);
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
    $('.hint span').textContent = zoomed ? 'Листай в стороны' : 'Нажимай на предметы';
    if (zoomed) centerRoom();
    else if (wasZoomed) screen.scrollLeft = 0;
  }
  scale.addEventListener('click', () => setZoom(!root.classList.contains('enlarged')));
  canPan.addEventListener('change', () => setZoom(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !sheet.open && root.classList.contains('enlarged')) {
      setZoom(false);
      scale.focus({ preventScroll: true });
    }
  });
})();
