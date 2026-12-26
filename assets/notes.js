/* 格物志 · 子页共享行为：阅读进度 + 房间之间的键盘导航 */
(() => {
  const root = document.documentElement;

  const readProgress = () => {
    const maxScroll = Math.max(1, root.scrollHeight - window.innerHeight);
    root.style.setProperty('--page-progress', Math.min(1, window.scrollY / maxScroll).toFixed(4));
  };
  window.addEventListener('scroll', readProgress, { passive: true });
  window.addEventListener('resize', readProgress);
  readProgress();

  // A long equation should be scrollable with the keyboard only when needed.
  if ('ResizeObserver' in window) {
    const fit = new ResizeObserver(entries => {
      for (const { target } of entries) {
        if (target.scrollWidth > target.clientWidth + 1) {
          target.tabIndex = 0;
          target.setAttribute('role', 'group');
          target.setAttribute('aria-label', '公式，左右键横向滚动');
        } else {
          target.removeAttribute('tabindex');
          target.removeAttribute('role');
          target.removeAttribute('aria-label');
        }
      }
    });
    document.querySelectorAll('.formula').forEach(el => fit.observe(el));
  }

  // ← / → 在相邻房间之间移动，保留浏览器和输入法的组合键。
  const prev = document.querySelector('.room.prev');
  const next = document.querySelector('.room.next');
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.repeat || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || e.isComposing || e.keyCode === 229) return;
    if (e.target.isContentEditable || e.target.closest('input, textarea, select, [role="textbox"], [role="slider"]') || !getSelection()?.isCollapsed) return;
    if (e.target.closest('.formula')) return;
    if (e.key === 'ArrowLeft' && prev) location.href = prev.getAttribute('href');
    if (e.key === 'ArrowRight' && next) location.href = next.getAttribute('href');
  });
})();
