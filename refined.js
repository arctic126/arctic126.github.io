'use strict';
// Enhancements for the profile and notebook editions. Layout switching does not reload the page.
(() => {
  const inEdition = () => root.dataset.layout.endsWith('-plus');
  const copy = document.getElementById('copy-address');
  const status = document.getElementById('copy-result');
  const email = document.querySelector('.polish-contact a[href^="mailto:"]').href.slice(7);
  const original = viewer.querySelector('.open-original');
  const navLinks = document.querySelectorAll('#about nav a[href^="#"]');
  const sidebar = document.getElementById('about');
  const toolbar = document.getElementById('layout-bar');
  let hideStatus, scheduled = false;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(email);
      ok = true;
    } catch {
      // Browsers can disallow the async Clipboard API for local files.
      const input = document.createElement('textarea');
      input.value = email;
      input.readOnly = true;
      input.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.append(input);
      input.select();
      try { ok = document.execCommand('copy'); } catch {}
      input.remove();
      copy.focus({preventScroll:true});
    }
    status.textContent = ok ? local('邮箱已复制','Email copied') : local('请手动复制邮箱','Select the address to copy');
    clearTimeout(hideStatus);
    hideStatus = setTimeout(() => {status.textContent = ''}, 2000);
  });

  for (const link of document.querySelectorAll('.figure-link')) {
    link.addEventListener('click', event => {
      if ((!inEdition() && !link.querySelector('.device-diagram')) || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey ||
          typeof viewer.showModal !== 'function') return;
      event.preventDefault();
      const img = new Image();
      img.src = link.href;
      img.alt = link.querySelector('img').alt;
      mediaName.textContent = img.alt;
      mediaNote.textContent = '';
      original.href = link.href;
      original.hidden = false;
      const diagram = link.querySelector('.device-diagram');
      stage.replaceChildren(diagram ? diagram.cloneNode(true) : img);
      viewer.showModal();
      updatePreviews();
    });
  }
  viewer.addEventListener('close', () => {original.hidden = true;});

  function updateControls() {
    scheduled = false;
    motion.toggleAttribute('data-paused',!playing);
    copy.title = copy.getAttribute('aria-label');
    let current = root.dataset.layout === 'hybrid-plus' ? '#background' : '';
    const hybrid = root.dataset.layout === 'hybrid-plus';
    const desktop = window.innerWidth >= 981;
    const marker = toolbar.offsetHeight + 45;
    sidebar.classList.toggle('can-stick', hybrid && desktop && sidebar.offsetHeight + marker <= innerHeight);
    if (hybrid || (root.dataset.layout === 'profile-plus' && desktop)) {
      const end = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 8;
      // Use rendered section order, including the short education block at the top of H.
      for (const link of sidebar.querySelectorAll('nav a[href^="#"]')) {
        const section = document.querySelector(link.hash);
        if (end || section.getBoundingClientRect().top <= (hybrid ? marker : innerHeight * .35))
          current = link.hash;
      }
      // Near the footer the last two anchors may reach the same scroll position.
      if (end && location.hash === '#projects' &&
          document.querySelector('#projects').getBoundingClientRect().top >= marker - 48) current = '#projects';
    }
    for (const link of navLinks) {
      if (current === link.hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  function queueUpdate() {
    if (!scheduled) requestAnimationFrame(updateControls);
    scheduled = true;
  }
  window.addEventListener('scroll',queueUpdate,{passive:true});
  window.addEventListener('hashchange',queueUpdate);
  window.addEventListener('resize',queueUpdate);
  reduced.addEventListener?.('change',queueUpdate);
  for (const button of document.querySelectorAll('.locale,#motion,[data-choice]'))
    button.addEventListener('click',queueUpdate);
  document.addEventListener('toggle',queueUpdate,true);
  if ('ResizeObserver' in window) new ResizeObserver(queueUpdate).observe(sidebar);
  updateControls();
})();
