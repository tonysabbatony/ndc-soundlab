'use strict';
(() => {
  const ready = fn => document.readyState === 'loading'
    ? document.addEventListener('DOMContentLoaded', fn, {once:true}) : fn();
  ready(() => {
    document.title = 'NDC SoundLab v16.1';
    // The duplicate scope-info button had no working listener after cloneNode.
    document.querySelectorAll('#synthesis .command-live-tools .command-info-btn, #synthesis .command-live-tools [data-moved-scope-info]').forEach(button => button.remove());
    const grid = document.querySelector('#synthesis .analysis-grid');
    if (!grid) return;
    const storageKey = 'ndc-workspace-splits-v1';
    const clamp = value => Math.max(20, Math.min(80, value));
    let layout = {x:50, y:50};
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      for (const axis of ['x','y']) if (typeof saved?.[axis] === 'number' && Number.isFinite(saved[axis])) layout[axis] = clamp(saved[axis]);
    } catch { /* Layout persistence is optional. */ }
    const persist = () => { try { localStorage.setItem(storageKey, JSON.stringify(layout)); } catch {} };
    for (const axis of ['x','y']) {
      const handle = document.createElement('div');
      handle.className = 'ndc-splitter ndc-splitter-' + axis;
      handle.tabIndex = 0;
      handle.setAttribute('role','separator');
      handle.setAttribute('aria-orientation', axis === 'x' ? 'vertical' : 'horizontal');
      handle.setAttribute('aria-label', axis === 'x' ? 'Ширина панелей графиков' : 'Высота панелей графиков');
      handle.setAttribute('aria-valuemin','20');
      handle.setAttribute('aria-valuemax','80');
      handle.title = 'Потяни, чтобы изменить размер · стрелки на клавиатуре · двойной щелчок — поровну';
      const apply = value => {
        layout[axis] = clamp(value);
        grid.style.setProperty('--ndc-analysis-' + axis, layout[axis] + '%');
        handle.setAttribute('aria-valuenow', String(Math.round(layout[axis])));
      };
      apply(layout[axis]);
      handle.addEventListener('dblclick', () => { apply(50); persist(); });
      handle.addEventListener('keydown', event => {
        const negative = axis === 'x' ? 'ArrowLeft' : 'ArrowUp';
        const positive = axis === 'x' ? 'ArrowRight' : 'ArrowDown';
        if (![negative,positive,'Home','End','Enter'].includes(event.key)) return;
        event.preventDefault();
        apply(event.key === 'Home' ? 20 : event.key === 'End' ? 80 : event.key === 'Enter' ? 50 : layout[axis] + (event.key === positive ? 2 : -2));
        persist();
      });
      handle.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        event.preventDefault();
        handle.focus();
        handle.setPointerCapture(event.pointerId);
        document.body.classList.add('ndc-resizing');
        const move = next => {
          if (next.pointerId !== event.pointerId) return;
          const rect = grid.getBoundingClientRect();
          const extent = axis === 'x' ? rect.width : rect.height;
          if (extent > 0) apply(100 * ((axis === 'x' ? next.clientX - rect.left : next.clientY - rect.top) / extent));
        };
        const finish = next => {
          if (next.pointerId !== event.pointerId) return;
          handle.removeEventListener('pointermove',move);
          handle.removeEventListener('pointerup',finish);
          handle.removeEventListener('pointercancel',finish);
          handle.removeEventListener('lostpointercapture',finish);
          document.body.classList.remove('ndc-resizing');
          persist();
        };
        handle.addEventListener('pointermove',move);
        handle.addEventListener('pointerup',finish);
        handle.addEventListener('pointercancel',finish);
        handle.addEventListener('lostpointercapture',finish);
      });
      grid.append(handle);
    }
  });
})();
