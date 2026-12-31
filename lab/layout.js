/* 연구실 화면 배치: 탭 하나만 열어 두기 */
'use strict';
(function () {
  const tabs = [...document.querySelectorAll('.tabs button')];
  const open = (id) => { tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === id))); document.querySelectorAll('.pane').forEach((p) => { p.hidden = p.dataset.pane !== id; }); };
  tabs.forEach((b) => b.addEventListener('click', () => open(b.dataset.tab)));
  new MutationObserver(() => { if (!$('exCard').hidden) { open('rec'); $('exCard').scrollIntoView({ block: 'nearest' }); } }).observe($('exCard'), { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(() => { if (!$('pickBox').hidden) open('rec'); }).observe($('pickBox'), { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('click', (e) => { document.querySelectorAll('details.menu[open]').forEach((d) => { if (!d.contains(e.target) || e.target.closest('.pop')) d.open = false; }); });
})();
