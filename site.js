'use strict';

// All descriptions, videos and external links are in index.html.
const locale = document.querySelector('.locale');
const motion = document.querySelector('#motion');
const viewer = document.querySelector('#viewer');
const stage = viewer.querySelector('.media-stage');
const mediaName = viewer.querySelector('#media-title');
const mediaNote = viewer.querySelector('.media-note');
const textNodes = [...document.querySelectorAll('[data-en]')].map(node => [node, node.textContent]);
const labels = [...document.querySelectorAll('[data-label]')].map(node => [node, node.getAttribute('aria-label')]);
const photo = document.querySelector('.portrait img');
const images = [...document.querySelectorAll('img[data-alt]')].map(img => [img, img.alt]);
const thumbs = [...document.querySelectorAll('.preview video')];
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let playing = !reduced.matches && !navigator.connection?.saveData;
const visible = new Set();
const english = () => document.documentElement.lang === 'en';
const local = (zh, en) => english() ? en : zh;

function motionText() {
  motion.textContent = playing ? local('暂停预览', 'Pause previews') : local('播放预览', 'Play previews');
}
function language(useEnglish) {
  document.documentElement.lang = useEnglish ? 'en' : 'zh-CN';
  document.title = local('韩羿鑫 · Yixin Han', 'Yixin Han · 韩羿鑫');
  textNodes.forEach(([node, zh]) => node.textContent = useEnglish ? node.dataset.en : zh);
  labels.forEach(([node, zh]) => node.setAttribute('aria-label', useEnglish ? node.dataset.label : zh));
  images.forEach(([img, zh]) => img.alt = useEnglish ? img.dataset.alt : zh);
  locale.textContent = useEnglish ? '中文' : 'English';
  locale.lang = useEnglish ? 'zh-CN' : 'en';
  motionText();
}
locale.hidden = motion.hidden = false;
language(new URL(location.href).searchParams.get('lang') === 'en');
locale.addEventListener('click', () => {
  language(!english());
  const url = new URL(location.href);
  if (english()) url.searchParams.set('lang', 'en');
  else url.searchParams.delete('lang');
  try { history.replaceState(null, '', url); } catch { /* local file navigation */ }
});

// Load only small, silent crops in the list. Pause other media during playback.
function updatePreviews() {
  for (const video of thumbs) {
    if (!playing || !visible.has(video) || document.hidden || viewer.open) {
      video.pause();
      continue;
    }
    if (!video.hasAttribute('src')) video.src = video.dataset.src;
    video.muted = true;
    if (video.paused && !video.error) video.play().catch(() => {});
  }
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const item of entries) {
      if (item.intersectionRatio >= .35) visible.add(item.target);
      else visible.delete(item.target);
    }
    updatePreviews();
  }, {threshold: [0, .35]});
  thumbs.forEach(video => observer.observe(video));
} else {
  thumbs.forEach(video => visible.add(video));
  updatePreviews();
}
motion.addEventListener('click', () => {
  playing = !playing;
  motionText();
  updatePreviews();
});
document.addEventListener('visibilitychange', updatePreviews);
reduced.addEventListener?.('change', () => {
  playing = !reduced.matches && !navigator.connection?.saveData;
  updatePreviews();
  motionText();
});

function openViewer(event) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
      typeof viewer.showModal !== 'function') return;
  event.preventDefault();
  const a = event.currentTarget;
  const isPhoto = a.hasAttribute('data-photo');
  const element = document.createElement(isPhoto ? 'img' : 'video');
  if (isPhoto) {
    element.alt = photo.alt;
    mediaName.textContent = local('IROS 2025，杭州', 'IROS 2025, Hangzhou');
    mediaNote.textContent = local('2025 年 10 月，我在杭州的 IROS 年会上作了 FASTNav 的口头报告并展示海报。',
      'In October 2025, I presented FASTNav in a talk and a poster at IROS in Hangzhou.');
  } else {
    const article = a.dataset.project ? document.getElementById(a.dataset.project) : a.closest('article');
    const title = article.querySelector('h3').textContent.split(':')[0];
    const type = a.classList.contains('preview') ? local('演示', 'Demo') : a.textContent;
    mediaName.textContent = title + ' · ' + type;
    mediaNote.textContent = english() ? a.dataset.captionEn : a.dataset.caption;
    element.controls = true;
    element.playsInline = true;
    element.setAttribute('aria-label', mediaName.textContent);
    element.addEventListener('error', () => {
      if (element.isConnected) {
        const fallback = document.createElement('a');
        fallback.textContent = local('在新窗口打开视频', 'Open video separately');
        fallback.href = a.href;
        fallback.target = '_blank';
        fallback.rel = 'noopener';
        mediaNote.replaceChildren(fallback);
      }
    });
  }
  element.src = a.href;
  stage.replaceChildren(element);
  viewer.showModal();
  updatePreviews();
  if (!isPhoto) element.play().catch(() => {});
}
document.querySelectorAll('[data-clip], [data-photo]').forEach(a => a.addEventListener('click', openViewer));
viewer.querySelector('.close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => {
  if (event.target !== viewer) return;
  const r = viewer.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) viewer.close();
});
viewer.addEventListener('close', () => {
  const clip = stage.querySelector('video');
  if (clip) {
    clip.pause();
    clip.removeAttribute('src');
    clip.load();
  }
  stage.replaceChildren();
  updatePreviews();
});
