// Switch views without rebuilding the articles, players or their expanded details.
(() => {
  const articles = [...document.querySelectorAll('article.project')];
  const groups = [...document.querySelectorAll('#collection section')];
  const directory = document.querySelector('.directory-links');
  const select = document.querySelector('.choose-project select');
  const choices = [...document.querySelectorAll('[data-choice]')];
  const clean = document.querySelector('#standalone');
  const reader = document.querySelector('#collection');
  const turn = document.createElement('div');
  turn.id = 'turn-page';
  const prev = document.createElement('a'), next = document.createElement('a');
  turn.append(prev, next);
  reader.append(turn);
  const isReader = () => root.dataset.layout === 'focus';
  const label = item => english() ? item.dataset.nameEn : item.dataset.name;
  const topic = item => english() ? item.dataset.topicEn : item.dataset.topic;
  const target = () => document.getElementById(location.hash.slice(1));
  const fromHash = () => articles.find(item => item === target()) ||
      groups.find(group => group === target())?.querySelector('.project');
  let selected = fromHash() || articles[0];

  // Archive and video editions share the same articles as the other layouts.
  const papers = articles.filter(a => groups[0].contains(a));
  const findPaper = document.getElementById('find-paper');
  const period = document.getElementById('period');
  const noResults = document.getElementById('no-results');
  const reel = document.getElementById('reel');
  const reelGrid = reel.querySelector('.reel-grid');
  // Keep the education section outside the paper/project collection in every edition.
  const inHybrid = () => root.dataset.layout === 'hybrid-plus';
  const background = document.getElementById('background');
  const sectionLinks = [...document.querySelectorAll('#about nav a[href^="#"]')];
  const zhText = new Map(textNodes);
  function arrangeEducation() {
    const first = inHybrid();
    const [research, , internships, education] = sectionLinks;
    if (first && reader.previousElementSibling !== background) {
      reader.before(background);
      research.before(education);
    } else if (!first && reader.nextElementSibling !== background) {
      reader.after(background);
      internships.after(education);
    }
    for (const link of sectionLinks) {
      link.textContent = first ? document.querySelector(link.hash + ' h2').textContent :
        local(zhText.get(link), link.dataset.en);
    }
  }
  const inArchive = () => root.dataset.layout === 'archive';
  const inDemos = () => root.dataset.layout === 'demos';
  const yearKey = a => a.dataset.year === 'review' ? Infinity : Number(a.dataset.year);
  const archives = [...papers].sort((a,b) => yearKey(b) - yearKey(a));
  const normalize = s => s.toLowerCase().replace(/[\s‐‑–-]+/g,'');
  const searchIndex = new Map(papers.map(article => {
    const record = article.querySelector('.record');
    const texts = [record.textContent, article.dataset.tags, article.dataset.topic, article.dataset.topicEn, article.dataset.year];
    textNodes.forEach(([el, chinese]) => {
      if (record.contains(el)) texts.push(chinese, el.dataset.en);
    });
    return [article, normalize(texts.join(' '))];
  }));
  // Moving these existing nodes keeps the modal bindings and the observer intact.
  const previews = articles.flatMap(item => {
    const video = item.querySelector('.preview');
    if (!video) return [];
    const frame = document.createElement('figure');
    const note = document.createElement('figcaption');
    const jump = document.createElement('a');
    jump.href = '#' + item.id;
    const scene = document.createElement('span');
    note.append(jump,scene);
    frame.append(note);
    reelGrid.append(frame);
    return [{item,video,frame,jump,scene}];
  });
  function arrangePreviews() {
    const show = inDemos();
    reel.hidden = !show;
    for (const {item,video,frame,jump,scene} of previews) {
      jump.textContent = label(item) + ' ↓';
      scene.textContent = english() ? video.dataset.sceneEn : video.dataset.scene;
      const owner = show ? frame : item;
      if (video.parentNode !== owner) owner.prepend(video);
    }
  }
  function filterPapers() {
    if (!inArchive()) return;
    const query = findPaper.value.toLowerCase().trim().split(/\s+/).map(normalize);
    let lastYear = '';
    for (const paper of archives) {
      const year = paper.dataset.year;
      paper.hidden = (period.value && year !== period.value) ||
        !query.every(word => searchIndex.get(paper).includes(word));
      paper.classList.toggle('same-year', !paper.hidden && year === lastYear);
      if (!paper.hidden) lastYear = year;
    }
    noResults.hidden = !!lastYear;
  }
  function clearSearch() {
    period.value = findPaper.value = '';
    filterPapers();
  }
  function arrangePapers() {
    const archive = inArchive();
    const sorted = archive ? archives : papers;
    const current = groups[0].querySelectorAll('.project');
    if (sorted.some((paper,i) => current[i] !== paper)) {
      groups[0].append(...sorted);
    }
    findPaper.placeholder = local('搜索论文、作者或关键词', 'Title, author or keyword');
    noResults.hidden = true;
    if (archive) filterPapers();
  }
  findPaper.addEventListener('input', filterPapers);
  period.addEventListener('change', filterPapers);
  noResults.querySelector('button').addEventListener('click', () => {
    clearSearch();
    findPaper.focus();
  });
  function revealTarget() {
    const item = target();
    if (inArchive() && papers.includes(item) && item.hidden) {
      clearSearch();
      item.scrollIntoView();
    }
  }

  function makeIndex() {
    directory.replaceChildren();
    select.replaceChildren();
    for (const group of groups) {
      const title = document.createElement('h2');
      title.textContent = group.querySelector('h2').textContent;
      directory.append(title);
      const options = document.createElement('optgroup');
      options.label = title.textContent;
      select.append(options);
      for (const article of articles.filter(a => group.contains(a))) {
        const a = document.createElement('a');
        a.href = '#' + article.id;
        const name = document.createElement('b');
        const subject = document.createElement('span');
        name.textContent = label(article);
        subject.textContent = topic(article);
        a.append(name, subject);
        directory.append(a);
        options.append(new Option(label(article) + ' · ' + topic(article), article.id));
      }
    }
  }
  function syncLinks() {
    const url = new URL(location.href);
    url.searchParams.set('layout', root.dataset.layout);
    url.searchParams.delete('compare');
    if (isReader() && selected !== articles[0] && !url.hash) url.hash = selected.id;
    clean.href = url.href;
    choices.forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.choice === root.dataset.layout));
      btn.setAttribute('aria-label', btn.textContent.trim());
    });
  }
  function updateLayout() {
    const active = isReader();
    for (const item of articles) item.hidden = active && item !== selected;
    for (const group of groups) group.hidden = active && !group.contains(selected);
    arrangeEducation();
    arrangePreviews();
    arrangePapers();
    if (active) {
      if (motion.parentNode !== turn) turn.insertBefore(motion, next);
      motion.hidden = !selected.querySelector('video');
      select.value = selected.id;
      directory.querySelectorAll('a').forEach(link => {
        if (link.hash === '#' + selected.id) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
      const n = articles.indexOf(selected);
      prev.href = '#' + articles[(n + articles.length - 1) % articles.length].id;
      next.href = '#' + articles[(n + 1) % articles.length].id;
      prev.textContent = local('← 上一项', '← Previous');
      next.textContent = local('下一项 →', 'Next →');
    } else {
      const home = (inDemos() ? reel : groups[0]).querySelector('.section-head');
      if (motion.parentNode !== home) home.append(motion);
      motion.hidden = false;
    }
    syncLinks();
  }
  function showProject(item, push) {
    selected = item;
    if (push && location.hash !== '#' + item.id) {
      const url = new URL(location.href);
      url.hash = item.id;
      try { history.pushState(null, '', url); } catch { location.hash = item.id; }
    }
    updateLayout();
    if (reader.getBoundingClientRect().top < document.querySelector('#layout-bar').offsetHeight ||
        matchMedia('(max-width:720px)').matches) reader.scrollIntoView({block:'start'});
  }
  document.addEventListener('click', event => {
    if (!isReader() || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const dest = document.getElementById(link.hash.slice(1));
    const item = articles.find(a => a === dest) || groups.find(g => g === dest)?.querySelector('.project');
    if (!item) return;
    event.preventDefault();
    showProject(item, true);
    if (dest !== item) reader.scrollIntoView({block:'start'});
  });
  select.addEventListener('change', () => showProject(document.getElementById(select.value), true));
  window.addEventListener('hashchange', () => {
    revealTarget();
    if (isReader() && fromHash()) {
      showProject(fromHash(), false);
    } else if (isReader() && !location.hash) {
      selected = articles[0];
      updateLayout();
    } else syncLinks();
  });
  locale.addEventListener('click', () => { makeIndex(); updateLayout(); });

  // Keep a reader comparing two layouts on the same paper or education section.
  choices.forEach(button => button.addEventListener('click', () => {
    if (root.dataset.layout === button.dataset.choice) return;
    const reelBounds = reel.getBoundingClientRect();
    const onReel = inDemos() && reelBounds.bottom > 150 && reelBounds.top < innerHeight / 2;
    const atTop = window.scrollY < 72 || onReel;
    const bounds = background.getBoundingClientRect();
    const onEducation = !atTop && (inHybrid()
      ? bounds.bottom > document.getElementById('layout-bar').offsetHeight + 30 && bounds.top < innerHeight * .4
      : bounds.top <= innerHeight * .55);
    if (!isReader() && !atTop && !onEducation) {
      const onScreen = [...reader.querySelectorAll('.project')].filter(article => {
        const bounds = article.getBoundingClientRect();
        return !article.hidden && bounds.bottom > 125 && bounds.top < innerHeight;
      });
      selected = onScreen.find(a => a.querySelector('details[open]')) ||
        onScreen.find(a => a === selected) || onScreen[0] || selected;
    }
    root.dataset.layout = button.dataset.choice;
    const url = new URL(location.href);
    url.searchParams.set('layout', root.dataset.layout);
    url.hash = onEducation ? 'background' : !atTop || (isReader() && selected !== articles[0]) ? selected.id : '';
    try { history.replaceState(null, '', url); } catch { /* local files */ }
    updateLayout();
    if (inArchive() && !atTop && !onEducation && selected.hidden) clearSearch();
    if (atTop) window.scrollTo(0,0);
    else if (onEducation) background.scrollIntoView();
    else (isReader() ? reader : selected).scrollIntoView({block:'start'});
  }));
  makeIndex();
  updateLayout();
})();
